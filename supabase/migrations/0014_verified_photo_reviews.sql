-- Verified product reviews. Existing text reviews remain unchanged.
alter table public.product_reviews add column if not exists verified_purchase boolean not null default false;
alter table public.product_reviews add column if not exists photo_path text;
create table if not exists public.review_purchase_claims (
  order_item_id uuid primary key references public.order_items(id) on delete cascade,
  review_id uuid not null unique references public.product_reviews(id) on delete cascade
);
alter table public.review_purchase_claims enable row level security;
revoke all on public.review_purchase_claims from anon, authenticated;
grant select, insert, delete on public.review_purchase_claims to service_role;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', false, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create or replace function public.insert_verified_review(
  review_id uuid, item_id uuid, product uuid, reviewer text, stars integer, message text, photo text
) returns void language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from public.order_items i join public.orders o on o.id = i.order_id
    where i.id = item_id and i.product_id = product and o.status = 'delivered') then
    raise exception 'Delivered purchase not found';
  end if;
  insert into public.product_reviews(id, product_id, name, rating, comment, is_approved, verified_purchase, photo_path)
  values (review_id, product, reviewer, stars, message, false, true, photo);
  insert into public.review_purchase_claims(order_item_id, review_id) values (item_id, review_id);
end;
$$;
revoke all on function public.insert_verified_review(uuid,uuid,uuid,text,integer,text,text) from public, anon, authenticated;
grant execute on function public.insert_verified_review(uuid,uuid,uuid,text,integer,text,text) to service_role;
