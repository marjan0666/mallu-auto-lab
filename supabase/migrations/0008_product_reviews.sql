-- Customer reviews for each product.
-- New reviews start unapproved; an admin approves them in /admin/reviews
-- before they appear on the product page.

create table if not exists public.product_reviews (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid not null references public.products (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  rating integer not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists product_reviews_product_id_idx
  on public.product_reviews (product_id, is_approved, created_at desc);

alter table public.product_reviews enable row level security;

-- Anyone can read approved reviews.
drop policy if exists "product_reviews_public_read" on public.product_reviews;
create policy "product_reviews_public_read" on public.product_reviews
  for select using (is_approved = true);

-- Admins can read, approve and delete everything.
drop policy if exists "product_reviews_admin_all" on public.product_reviews;
create policy "product_reviews_admin_all" on public.product_reviews
  for all using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  ) with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  );

-- No public insert policy: new reviews are saved by /api/reviews with the
-- service-role client, which validates the input and forces is_approved = false.
