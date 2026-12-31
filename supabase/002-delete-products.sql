-- Lets admins delete products. Run once, after schema.sql.
-- A product that is in an order still can't be deleted, because order_items points to it: hide it instead.

begin;

create policy "Admins delete products" on public.products
  for delete to authenticated using ((select private.is_admin()));

grant delete on public.products to authenticated;

commit;
