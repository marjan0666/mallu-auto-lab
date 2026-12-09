-- Revenue that includes Cash on Delivery.
--
-- A "placed" order counts toward revenue:
--   online (razorpay): paid, shipped, delivered
--   COD:               confirmed, shipped, delivered
-- Not counted: pending (unpaid), failed, cancelled, refunded.
-- "COD collected" = COD orders marked delivered (cash in hand).
-- Days follow India time.

create or replace function public.get_daily_revenue_breakdown(days integer default 30)
returns table(
  day date,
  online_revenue numeric,
  cod_revenue numeric,
  cod_collected numeric,
  online_orders bigint,
  cod_orders bigint
)
language sql
security definer set search_path = public
as $$
  with placed as (
    select
      (created_at at time zone 'Asia/Kolkata')::date as day,
      payment_method,
      status,
      total
    from public.orders
    where created_at >= ((now() at time zone 'Asia/Kolkata')::date - (days - 1)) at time zone 'Asia/Kolkata'
      and (
        (payment_method = 'razorpay' and status in ('paid', 'shipped', 'delivered'))
        or (payment_method = 'cod' and status in ('confirmed', 'shipped', 'delivered'))
      )
  )
  select
    d::date as day,
    coalesce(sum(p.total) filter (where p.payment_method = 'razorpay'), 0) as online_revenue,
    coalesce(sum(p.total) filter (where p.payment_method = 'cod'), 0) as cod_revenue,
    coalesce(sum(p.total) filter (where p.payment_method = 'cod' and p.status = 'delivered'), 0) as cod_collected,
    count(p.total) filter (where p.payment_method = 'razorpay') as online_orders,
    count(p.total) filter (where p.payment_method = 'cod') as cod_orders
  from generate_series(
    (now() at time zone 'Asia/Kolkata')::date - (days - 1),
    (now() at time zone 'Asia/Kolkata')::date,
    interval '1 day'
  ) as d
  left join placed p on p.day = d::date
  group by d
  order by d;
$$;

revoke execute on function public.get_daily_revenue_breakdown(integer) from public, anon, authenticated;

-- Top products: count COD and shipped/delivered orders too (was 'paid' only).
create or replace function public.get_top_products(limit_count integer default 5)
returns table(product_id uuid, title text, quantity_sold bigint, revenue numeric)
language sql
security definer set search_path = public
as $$
  select
    oi.product_id,
    oi.title,
    sum(oi.quantity) as quantity_sold,
    sum(oi.quantity * oi.unit_price) as revenue
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  where oi.product_id is not null
    and (
      (o.payment_method = 'razorpay' and o.status in ('paid', 'shipped', 'delivered'))
      or (o.payment_method = 'cod' and o.status in ('confirmed', 'shipped', 'delivered'))
    )
  group by oi.product_id, oi.title
  order by quantity_sold desc
  limit limit_count;
$$;

revoke execute on function public.get_top_products(integer) from public, anon, authenticated;
