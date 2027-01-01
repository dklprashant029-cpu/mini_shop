-- Lets a product have up to four more photos, besides the main one
--
-- How to use: run this once, after 014-send-order.sql.
-- Products keep their photo. Everything happens together: if any line fails, nothing is changed.

begin;

alter table public.products add column more_photos text[] not null default '{}';

-- Only uploaded files: for a seller, in their shop's own folder, like the main photo
-- (seller_products_are_tidy in 009-seller-products.sql). Never a picture from another website
alter table public.products add constraint more_photos_are_ours check (
  cardinality(more_photos) <= 4
  and array_position(more_photos, null) is null
  and array_position(more_photos, '') is null
  and array_to_string(more_photos, '|') ~ (
    '^((^|\|)' || coalesce(shop_id::text || '/', '') || '[0-9]+-[a-z0-9]+\.jpg)*$')
);

grant insert (more_photos), update (more_photos) on public.products to authenticated;

commit;
