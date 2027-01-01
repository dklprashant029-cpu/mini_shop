-- Adds what the shop's search and filters need: category, brand and the devices a product works with.
-- Only adds: no product, price, stock or order changes. Safe to run again.
-- The lists of categories and devices are in src/features/catalog/shop-data.ts.

begin;

alter table public.products
  add column if not exists category text not null default '' check (length(category) <= 40),
  add column if not exists brand text not null default '' check (length(brand) <= 60),
  add column if not exists works_with text[] not null default '{}' check (cardinality(works_with) <= 20);

-- Sample details for the sample products. Ones that already have a category are left alone.
update public.products p
set category = n.category, works_with = n.works_with
from (values
  ('Wireless Earbuds Pro', 'audio', array['iphone', 'android', 'mac', 'windows']),
  ('Over-Ear Headphones', 'audio', array['mac', 'windows']),
  ('Bluetooth Party Speaker', 'audio', array['iphone', 'android', 'mac', 'windows']),
  ('USB-C Fast Charger 30W', 'charging', array['iphone', 'android']),
  ('USB-C Cable', 'charging', array['android', 'mac', 'windows']),
  ('Power Bank 10,000mAh', 'charging', array['iphone', 'android']),
  ('Laptop Sleeve 15.6"', 'laptop', array['mac', 'windows']),
  ('Laptop Stand', 'laptop', array['mac', 'windows']),
  ('Mechanical Keyboard', 'laptop', array['mac', 'windows']),
  ('Wireless Mouse', 'laptop', array['mac', 'windows']),
  ('USB Hub 7-Port', 'laptop', array['windows']),
  ('Smartwatch', 'wearables', array['iphone', 'android'])
) as n(name, category, works_with)
where p.name = n.name and p.category = '';

commit;
