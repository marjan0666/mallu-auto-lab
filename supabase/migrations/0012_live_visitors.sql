-- Live visitors: one row per browser, refreshed every ~30 seconds while a
-- storefront tab is open. "Live" = seen in the last 75 seconds.

create table if not exists public.live_visitors (
  visitor_id text primary key,
  path text not null,
  last_seen timestamptz not null default now()
);

create index if not exists live_visitors_last_seen_idx on public.live_visitors (last_seen);

-- RLS on with no policies: only the server (service role) reads/writes it.
alter table public.live_visitors enable row level security;

create or replace function public.get_live_visitors(window_seconds integer default 75)
returns table(path text, visitors bigint)
language sql
security definer set search_path = public
as $$
  select path, count(*) as visitors
  from public.live_visitors
  where last_seen >= now() - make_interval(secs => window_seconds)
  group by path
  order by visitors desc, path;
$$;

revoke execute on function public.get_live_visitors(integer) from public, anon, authenticated;
