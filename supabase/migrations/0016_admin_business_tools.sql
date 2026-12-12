begin;
create table if not exists public.admin_product_costs (
 product_id uuid primary key references public.products(id) on delete cascade,
 supplier_name text not null default '', supplier_contact text not null default '', supplier_reference text not null default '',
 unit_cost numeric(12,2) check (unit_cost >= 0), shipping_cost numeric(12,2) check (shipping_cost >= 0), updated_at timestamptz not null default now()
);
create table if not exists public.admin_daily_expenses (
 day date primary key, ad_spend numeric(12,2) not null default 0 check (ad_spend >= 0), other_expenses numeric(12,2) not null default 0 check (other_expenses >= 0)
);
create table if not exists public.store_funnel_events (
 id bigint generated always as identity primary key, visitor_id text not null, event text not null check (event in ('cart','checkout','purchase')), created_at timestamptz not null default now()
);
create index if not exists store_funnel_events_created_at_idx on public.store_funnel_events(created_at);
alter table public.admin_product_costs enable row level security;
alter table public.admin_daily_expenses enable row level security;
alter table public.store_funnel_events enable row level security;
revoke all on public.admin_product_costs, public.admin_daily_expenses, public.store_funnel_events from anon, authenticated;
grant select, insert, update, delete on public.admin_product_costs, public.admin_daily_expenses, public.store_funnel_events to service_role;
grant usage, select on sequence public.store_funnel_events_id_seq to service_role;
create or replace function public.get_store_funnel_stats() returns table(visitors bigint, cart bigint, checkout bigint, purchase bigint) language sql stable set search_path=public as $$
select (select count(distinct visitor_id) from public.page_views where created_at >= now()-interval '30 days'), count(distinct visitor_id) filter(where event='cart'), count(distinct visitor_id) filter(where event='checkout'), count(distinct visitor_id) filter(where event='purchase') from public.store_funnel_events where created_at >= now()-interval '30 days';
$$;
revoke execute on function public.get_store_funnel_stats() from public, anon, authenticated;
grant execute on function public.get_store_funnel_stats() to service_role;
commit;
