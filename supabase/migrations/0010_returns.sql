-- Returns: store-wide switch + window, per-product switch, delivery date,
-- and customer return requests.

-- 1. Store-wide settings (admin → Store settings)
insert into public.site_content (key, value) values
  ('returns_enabled', 'true'::jsonb),
  ('return_window_days', '5'::jsonb)
on conflict (key) do nothing;

-- 2. Per-product switch (admin → Products)
alter table public.products
  add column if not exists returns_enabled boolean not null default true;

-- 3. Delivery date: set automatically when an order becomes 'delivered'.
--    The return window counts from this moment.
alter table public.orders
  add column if not exists delivered_at timestamptz;

update public.orders
  set delivered_at = updated_at
  where status = 'delivered' and delivered_at is null;

create or replace function public.set_delivered_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'delivered' and (old.status is distinct from 'delivered') then
    new.delivered_at := now();
  elsif new.status <> 'delivered' then
    new.delivered_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists set_delivered_at on public.orders;
create trigger set_delivered_at before update of status on public.orders
  for each row execute procedure public.set_delivered_at();

-- 4. Return requests: one per order item.
create table if not exists public.return_requests (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references public.orders (id) on delete cascade,
  order_item_id uuid not null unique references public.order_items (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 100),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'requested'
    check (status in ('requested', 'approved', 'rejected', 'completed')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists return_requests_order_id_idx on public.return_requests (order_id);
create index if not exists return_requests_status_idx on public.return_requests (status, created_at desc);

drop trigger if exists set_updated_at on public.return_requests;
create trigger set_updated_at before update on public.return_requests
  for each row execute procedure public.set_updated_at();

-- Customers read their requests through the server (service-role client,
-- ownership checked in code); new requests are created by /api/returns.
-- Admins manage them directly from the admin pages.
alter table public.return_requests enable row level security;

drop policy if exists "return_requests_admin_all" on public.return_requests;
create policy "return_requests_admin_all" on public.return_requests
  for all using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  ) with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  );
