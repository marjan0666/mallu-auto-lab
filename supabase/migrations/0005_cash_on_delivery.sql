-- Cash on Delivery support.
-- COD orders are created with status 'confirmed' (placed, cash not yet collected)
-- and payment_method 'cod'. Online orders keep using Razorpay.

alter table public.orders
  add column if not exists payment_method text not null default 'razorpay'
  check (payment_method in ('razorpay', 'cod'));

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders
  add constraint orders_status_check
  check (status in ('pending', 'confirmed', 'paid', 'failed', 'shipped', 'delivered', 'cancelled', 'refunded'));
