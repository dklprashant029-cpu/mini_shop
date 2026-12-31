-- Adds nine more sample products (dummy data) with photos from public/products/ (see docs/PHOTOS.md).
-- Run it only after the website with those files is online. Running it again adds nothing twice.

insert into public.products (name, description, price_paisa, stock, image_path, image_alt)
select n.name, n.description, n.price_paisa, n.stock, n.photo, n.words
from (values
  ('Over-Ear Headphones', 'Wired over-ear headphones with soft cushions for long study sessions and online classes.', 249900, 12, '/products/over-ear-headphones.jpg', 'Grey over-ear headphones with cushioned ear pads'),
  ('Bluetooth Party Speaker', 'Portable Bluetooth speaker with colourful lights for rooms, rooftops and picnics.', 279900, 8, '/products/bluetooth-party-speaker.jpg', 'Tall black speaker with blue and pink lights'),
  ('Mechanical Keyboard', 'Compact keyboard with clicky keys, a volume knob and a separate row of function keys.', 399900, 6, '/products/mechanical-keyboard.jpg', 'Black and grey keyboard with red Esc and Enter keys'),
  ('Wireless Mouse', 'Comfortable cordless mouse with side buttons for browsing, assignments and everyday work.', 89900, 30, '/products/wireless-mouse.jpg', 'Red and black wireless mouse'),
  ('Laptop Stand', 'Lifts your laptop to a more comfortable height. The laptop is not included.', 159900, 14, '/products/laptop-stand.jpg', 'Open laptop resting on a slim metal stand, seen from the side'),
  ('USB Hub 7-Port', 'Turns one USB port into seven, each with its own on and off switch.', 119900, 18, '/products/usb-hub-7-port.jpg', 'Black USB hub with seven ports and seven switches'),
  ('Smartwatch', 'Shows the time, your steps and phone alerts on a bright square screen.', 369900, 9, '/products/smartwatch.jpg', 'Square smartwatch with a pale strap showing 07:20'),
  ('USB-C Cable', 'Everyday USB-C cable for charging phones, tablets and other devices.', 39900, 40, '/products/usb-c-cable.jpg', 'Close view of a white USB-C cable plug'),
  ('Power Bank 10,000mAh', 'Slim power bank for long days on campus, with a three-in-one charging cable.', 219900, 16, '/products/power-bank.jpg', 'Slim silver power bank with a blue three-ended charging cable')
) as n(name, description, price_paisa, stock, photo, words)
where not exists (select 1 from public.products p where p.name = n.name or p.image_path = n.photo);
