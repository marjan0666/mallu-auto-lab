-- Per-product Cash on Delivery switch.
-- true (default) = this product can be paid by COD.
-- Checkout offers COD only when the store-wide switch (site_content.cod_enabled)
-- is on AND every product in the cart has cod_enabled = true.

alter table public.products
  add column if not exists cod_enabled boolean not null default true;
