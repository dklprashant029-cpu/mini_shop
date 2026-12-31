-- Uses the photos in public/products/ for the three sample products (see docs/PHOTOS.md).
-- Run it only after the website with those files is online. A product whose picture was changed in Admin is left alone.

update public.products p set image_path = n.photo, image_alt = n.words
from (values
  ('/products/wireless-earbuds-pro.svg', '/products/wireless-earbuds-pro.jpg', 'Two black wireless earbuds in their open charging case'),
  ('/products/usb-c-fast-charger-30w.svg', '/products/usb-c-fast-charger-30w.jpg', 'White wall charger with a USB-C port, shown from four sides'),
  ('/products/laptop-sleeve-15-6.svg', '/products/laptop-sleeve-15-6.jpg', 'Dark brown laptop sleeve with a zip')
) as n(drawing, photo, words)
where p.image_path = n.drawing;
