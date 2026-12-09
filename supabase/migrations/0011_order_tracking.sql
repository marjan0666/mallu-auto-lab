-- Shipping details the admin fills in on each order; customers see them in My Orders.

alter table public.orders
  add column if not exists expected_delivery_date date,
  add column if not exists courier_name text
    check (courier_name is null or char_length(courier_name) <= 60),
  add column if not exists tracking_id text
    check (tracking_id is null or char_length(tracking_id) <= 100),
  add column if not exists tracking_url text
    check (tracking_url is null or (char_length(tracking_url) <= 500 and tracking_url ~* '^https?://'));
