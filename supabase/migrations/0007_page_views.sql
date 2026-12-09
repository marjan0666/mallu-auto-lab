-- Visitor analytics: one row per storefront page view.
-- visitor_id is a random ID kept in the visitor's browser (localStorage);
-- no IP address, name or email is stored.

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  path text not null,
  visitor_id text not null,
  referrer text,
  created_at timestamptz not null default now()
);

create index if not exists page_views_created_at_idx on public.page_views (created_at);
create index if not exists page_views_visitor_id_idx on public.page_views (visitor_id);

-- RLS on with no policies: browsers can't read or write this table directly.
-- Views are inserted by /api/track with the service-role client, and the
-- admin dashboard reads them through the functions below.
alter table public.page_views enable row level security;

-- Day boundaries use India time so "today" matches the store's day.

create or replace function public.get_visitor_summary()
returns table(
  visitors_today bigint,
  views_today bigint,
  visitors_7d bigint,
  visitors_30d bigint,
  views_30d bigint,
  visitors_all_time bigint,
  views_all_time bigint
)
language sql
security definer set search_path = public
as $$
  with bounds as (
    select (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata') as today_start
  )
  select
    count(distinct visitor_id) filter (where created_at >= b.today_start),
    count(*) filter (where created_at >= b.today_start),
    count(distinct visitor_id) filter (where created_at >= b.today_start - interval '6 days'),
    count(distinct visitor_id) filter (where created_at >= b.today_start - interval '29 days'),
    count(*) filter (where created_at >= b.today_start - interval '29 days'),
    count(distinct visitor_id),
    count(*)
  from public.page_views cross join bounds b;
$$;

create or replace function public.get_daily_visitors(days integer default 30)
returns table(day date, visitors bigint, views bigint)
language sql
security definer set search_path = public
as $$
  select
    d::date as day,
    count(distinct pv.visitor_id) as visitors,
    count(pv.id) as views
  from generate_series(
    (now() at time zone 'Asia/Kolkata')::date - (days - 1),
    (now() at time zone 'Asia/Kolkata')::date,
    interval '1 day'
  ) as d
  left join public.page_views pv
    on (pv.created_at at time zone 'Asia/Kolkata')::date = d::date
  group by d
  order by d;
$$;

create or replace function public.get_top_pages(days integer default 30, limit_count integer default 10)
returns table(path text, views bigint, visitors bigint)
language sql
security definer set search_path = public
as $$
  select path, count(*) as views, count(distinct visitor_id) as visitors
  from public.page_views
  where created_at >= now() - (days || ' days')::interval
  group by path
  order by views desc
  limit limit_count;
$$;

revoke execute on function public.get_visitor_summary() from public, anon, authenticated;
revoke execute on function public.get_daily_visitors(integer) from public, anon, authenticated;
revoke execute on function public.get_top_pages(integer, integer) from public, anon, authenticated;
