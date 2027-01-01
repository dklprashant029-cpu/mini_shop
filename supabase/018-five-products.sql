-- Adds five sample products (dummy data), each with four or five photos of the same item from public/products/ (docs/PHOTOS.md).
-- Run it once, only after the website with those files is online. Running it again adds nothing twice.

begin;

-- The shop's own products may also use photos that come with the website. Sellers still only use files they uploaded
alter table public.products drop constraint more_photos_are_ours;
alter table public.products add constraint more_photos_are_ours check (
  cardinality(more_photos) <= 4
  and array_position(more_photos, null) is null
  and array_position(more_photos, '') is null
  and array_to_string(more_photos, '|') ~ (
    '^((^|\|)(' || coalesce(shop_id::text || '/[0-9]+-[a-z0-9]+\.jpg', '[0-9]+-[a-z0-9]+\.jpg|/products/more/[a-z0-9-]+\.jpg') || '))*$')
);

insert into public.products (name, description, price_paisa, stock, image_path, image_alt, more_photos, category, works_with, specs)
select n.name, n.description, n.price_paisa, n.stock, '/products/' || n.file || '.jpg', n.words,
  array(select '/products/more/' || n.file || '-' || i || '.jpg' from generate_series(2, n.photos) i), n.category, n.works_with, n.specs
from (values
  ('Magnetic Wireless Charger', 'A round metal charger that holds your phone in place with magnets. The phone and earbuds in the photos are not included.', 289900, 15, 'magnetic-wireless-charger', 4, 'Round silver wireless charger with a white cable on a dark desk', 'charging', array['iphone'], E'Charging: Wireless\nHold: Magnetic'),
  ('Magnetic Charging Stand', 'Holds your phone upright beside the bed or on a desk while it charges. The watch dock in the photos is not included.', 349900, 10, 'magnetic-charging-stand', 4, 'Curved metal phone stand with a round white charging pad', 'charging', array['iphone'], E'Charging: Wireless\nHold: Magnetic'),
  ('Wireless Headphones', 'Over-ear Bluetooth headphones with soft cushions for music, calls and long journeys.', 549900, 11, 'wireless-headphones', 5, 'Black over-ear headphones standing on a white table', 'audio', array['iphone', 'android', 'mac', 'windows'], E'Connection: Wireless\nStyle: Over-ear'),
  ('Backlit Keyboard', 'A compact keyboard without a number pad, with coloured lights under the keys for late-night work.', 689900, 7, 'backlit-keyboard', 4, 'Dark keyboard with coloured lights and a red Esc key', 'laptop', array['mac', 'windows'], E'Layout: Without number pad\nLights: Coloured'),
  ('USB Desk Microphone', 'A desk microphone on a steady metal stand for online classes, calls and recording, with a volume knob on the front.', 629900, 8, 'usb-desk-microphone', 4, 'Black microphone on a metal stand against a black background', 'audio', array['mac', 'windows'], E'Connection: USB\nStand: Included')
) as n(name, description, price_paisa, stock, file, photos, words, category, works_with, specs)
where not exists (select 1 from public.products p where p.name = n.name);

commit;
