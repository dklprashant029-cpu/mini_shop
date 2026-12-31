-- Mini Shop database setup (milestone 4)
--
-- How to use: in Supabase open SQL Editor, paste this whole file and press Run. Run it once.
-- Everything happens together: if any line fails, nothing is changed.
-- The plan behind it is in docs/ARCHITECTURE.md. Money is whole paisa: 100 paisa = NPR 1.

begin;

-- ---------- Tables ----------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  description text not null default '',
  price_paisa integer not null check (price_paisa > 0),
  stock integer not null default 0 check (stock >= 0),
  image_path text not null,
  image_alt text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- One row for each account. The role decides who can edit products.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id),
  total_paisa integer not null check (total_paisa > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  pidx text unique,
  transaction_id text unique,
  created_at timestamptz not null default now(),
  -- An order can't be paid without Khalti's two IDs
  check (status <> 'paid' or (pidx is not null and transaction_id is not null))
);

-- Keeps the name and price at the time of purchase, so old receipts never change.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  product_name text not null,
  unit_price_paisa integer not null check (unit_price_paisa > 0),
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create index on public.orders (user_id, created_at desc);
create index on public.order_items (order_id);
create index on public.order_items (product_id);

-- ---------- Helper functions, in a schema the website can't reach ----------

create schema private;

-- Gives every new account a customer profile
create function private.create_profile() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger create_profile_on_signup
  after insert on auth.users
  for each row execute function private.create_profile();

-- Accounts made before this file was run
insert into public.profiles (id) select id from auth.users;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- ---------- Row Level Security: which rows each person can use ----------

alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "Everyone reads active products" on public.products
  for select to anon, authenticated using (active);
create policy "Admins read hidden products" on public.products
  for select to authenticated using ((select private.is_admin()));
create policy "Admins add products" on public.products
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins edit products" on public.products
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "People read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "Customers read their own orders" on public.orders
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Customers read their own order items" on public.order_items
  for select to authenticated using (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id and orders.user_id = (select auth.uid())
    )
  );

-- ---------- Permissions: which actions are possible at all ----------
-- Nobody can write profiles, orders or items from the browser. Products are hidden
-- (active = false), not deleted, so there is no delete permission either.

revoke all on public.products, public.profiles, public.orders, public.order_items from anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update on public.products to authenticated;
grant select on public.profiles, public.orders, public.order_items to authenticated;

-- The server's secret key, used by the payment step later
grant select, insert, update, delete
  on public.products, public.profiles, public.orders, public.order_items to service_role;

-- ---------- Product photos ----------
-- Anyone can open a photo by its address. Only admins can list, upload or replace photos.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Admins list product photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin()));
create policy "Admins upload product photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (select private.is_admin()));
create policy "Admins replace product photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin()))
  with check (bucket_id = 'product-images' and (select private.is_admin()));
create policy "Admins delete product photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin()));

-- ---------- The first three products (dummy data) ----------
-- A path starting with / is a drawing in the website's own public folder.

insert into public.products (name, description, price_paisa, stock, image_path, image_alt) values
  ('Wireless Earbuds Pro',
   'Compact Bluetooth earbuds with clear sound, touch controls, and a pocket charging case.',
   349900, 15, '/products/wireless-earbuds-pro.svg',
   'Drawing of two white earbuds above their charging case'),
  ('USB-C Fast Charger 30W',
   'Compact 30W wall adapter suitable for phones, tablets, and everyday charging.',
   129900, 25, '/products/usb-c-fast-charger-30w.svg',
   'Drawing of a white 30W wall charger beside a USB-C cable'),
  ('Laptop Sleeve 15.6"',
   'Padded water-resistant sleeve that protects 15.6-inch laptops during daily travel.',
   189900, 10, '/products/laptop-sleeve-15-6.svg',
   'Drawing of a laptop sliding into a dark padded sleeve');

commit;
