-- Lets approved shops add, edit and delete their own products and photos
--
-- How to use: run this once, after 008-shops.sql.
-- Everything happens together: if any line fails, nothing is changed. The products already in the
-- shop keep an empty shop_id, which means they belong to HimalayaTech Hub itself.

begin;

-- An account whose shop still has products can't be deleted: its products must go first
alter table public.products add column shop_id uuid references public.shops (id);
create index on public.products (shop_id);

-- Sellers' products are limited in length, and their photos must be files in their shop's own
-- folder. Otherwise a seller could show a picture from another website, which could follow visitors.
alter table public.products add constraint seller_products_are_tidy check (
  shop_id is null or (
    length(name) <= 120 and length(description) <= 5000 and length(image_alt) <= 300
    and image_path ~ ('^' || shop_id::text || '/[0-9]+-[a-z0-9]+\.jpg$')
  )
);

-- ---------- Helper functions ----------

-- The signed-in person's shop, only while it is approved
create function private.my_open_shop() returns uuid
language sql stable security definer set search_path = ''
as $$ select id from public.shops where owner_id = (select auth.uid()) and status = 'approved'; $$;

-- Whether customers may see this shop's products. Visitors can't read the shops table themselves
create function private.shop_is_open(shop uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.shops where id = shop and status = 'approved'); $$;

revoke all on function private.my_open_shop() from public;
revoke all on function private.shop_is_open(uuid) from public;
grant usage on schema private to anon;
grant execute on function private.my_open_shop() to authenticated;
grant execute on function private.shop_is_open(uuid) to anon, authenticated;

-- ---------- Products ----------

-- Suspending a shop hides its products at once, and reopening it brings them back
alter policy "Everyone reads active products" on public.products
  using (active and (shop_id is null or private.shop_is_open(shop_id)));

create policy "Sellers read their own products" on public.products
  for select to authenticated using (shop_id = (select private.my_open_shop()));
create policy "Sellers add their own products" on public.products
  for insert to authenticated with check (shop_id = (select private.my_open_shop()));
create policy "Sellers edit their own products" on public.products
  for update to authenticated
  using (shop_id = (select private.my_open_shop())) with check (shop_id = (select private.my_open_shop()));
create policy "Sellers delete their own products" on public.products
  for delete to authenticated using (shop_id = (select private.my_open_shop()));

-- Nobody can choose a product's ID or date, or move it to another shop
revoke insert, update on public.products from authenticated;
grant insert (name, description, price_paisa, stock, image_path, image_alt, active, category, brand, works_with, shop_id)
  on public.products to authenticated;
grant update (name, description, price_paisa, stock, image_path, image_alt, active, category, brand, works_with)
  on public.products to authenticated;

-- ---------- Photos: each shop has a folder named after its ID ----------

create policy "Sellers list their own photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and split_part(name, '/', 1) = (select private.my_open_shop())::text);
create policy "Sellers upload their own photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and split_part(name, '/', 1) = (select private.my_open_shop())::text);
create policy "Sellers delete their own photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and split_part(name, '/', 1) = (select private.my_open_shop())::text);

-- ---------- Checkout and reviews follow the same rules ----------

-- The same as in 003-checkout.sql, and also refuses products from a shop that isn't open
create or replace function public.place_order(buyer uuid, wanted jsonb, expected_paisa integer) returns uuid
language plpgsql set search_path = ''
as $$
declare
  asked integer;
  found_ok integer;
  total bigint;
  new_order uuid;
begin
  -- Nobody can change these products until the order is saved
  perform 1 from public.products
    where id in (select w.id from jsonb_to_recordset(wanted) as w(id uuid))
    order by id for share;

  select count(*), count(p.id), sum(p.price_paisa::bigint * w.quantity)
    into asked, found_ok, total
    from (
      select x.id, sum(x.quantity) as quantity
      from jsonb_to_recordset(wanted) as x(id uuid, quantity integer) group by x.id
    ) w
    left join public.products p on p.id = w.id and p.active and w.quantity > 0 and p.stock >= w.quantity
      and (p.shop_id is null or exists (select 1 from public.shops s where s.id = p.shop_id and s.status = 'approved'));

  if asked = 0 or found_ok <> asked then raise exception 'unavailable'; end if;
  if total <> expected_paisa then raise exception 'changed'; end if;

  insert into public.orders (user_id, total_paisa) values (buyer, total) returning id into new_order;
  insert into public.order_items (order_id, product_id, product_name, unit_price_paisa, quantity)
    select new_order, p.id, p.name, p.price_paisa, sum(x.quantity)
    from jsonb_to_recordset(wanted) as x(id uuid, quantity integer)
    join public.products p on p.id = x.id
    group by p.id;
  return new_order;
end;
$$;

-- The same as in 006-reviews-and-dashboard.sql, and also refuses closed shops and the seller's own products
create or replace function public.save_review(reviewed uuid, shown_name text, stars integer, words text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then raise exception 'signed_out' using errcode = '42501'; end if;
  if not exists (select 1 from public.products where id = reviewed and active and (shop_id is null or private.shop_is_open(shop_id))) then raise exception 'unavailable'; end if;
  if exists (select 1 from public.products p join public.shops s on s.id = p.shop_id where p.id = reviewed and s.owner_id = me) then raise exception 'own_product'; end if;
  insert into public.reviews (product_id, user_id, name, rating, comment, verified)
  values (reviewed, me, trim(shown_name), stars, trim(coalesce(words, '')), exists (
    select 1 from public.orders o join public.order_items i on i.order_id = o.id
    where o.user_id = me and o.status = 'paid' and i.product_id = reviewed
  ))
  on conflict (product_id, user_id) do update
    set name = excluded.name, rating = excluded.rating, comment = excluded.comment, verified = excluded.verified, created_at = now();
end;
$$;

commit;
