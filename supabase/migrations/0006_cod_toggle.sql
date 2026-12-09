-- Admin switch for Cash on Delivery.
-- Stored in site_content (public read, admin write via existing RLS policies).
-- value is a JSON boolean: true = COD offered at checkout, false = online payment only.

insert into public.site_content (key, value) values
  ('cod_enabled', 'true'::jsonb)
on conflict (key) do nothing;
