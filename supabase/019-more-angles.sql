-- Gives the first twelve sample products three or four more photos each, from public/products/more/ (docs/PHOTOS.md).
-- Run it after 018-five-products.sql, once the website with those files is online.
-- A product whose photo was changed, or that already has more photos, is left alone.

update public.products p
set more_photos = array(select '/products/more/' || n.file || '-' || i || '.jpg' from generate_series(2, n.photos) i)
from (values
  ('wireless-earbuds-pro', 4), ('usb-c-fast-charger-30w', 5), ('laptop-sleeve-15-6', 4), ('over-ear-headphones', 4),
  ('bluetooth-party-speaker', 4), ('mechanical-keyboard', 4), ('wireless-mouse', 4), ('laptop-stand', 4),
  ('usb-hub-7-port', 4), ('smartwatch', 4), ('usb-c-cable', 4), ('power-bank', 4)
) as n(file, photos)
where p.image_path = '/products/' || n.file || '.jpg' and p.shop_id is null and p.more_photos = '{}';
