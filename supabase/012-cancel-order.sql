-- Lets customers cancel their own cash orders until they are delivered
--
-- How to use: run this once, after 011-seller-orders.sql.
-- Everything happens together: if any line fails, nothing is changed.

begin;

-- So that each shop can see who cancelled: the customer, or the shop itself
alter table public.order_items
  add column by_customer boolean not null default false,
  add constraint by_customer_means_cancelled check (not by_customer or state = 'cancelled');
grant select (by_customer) on public.order_items to authenticated;

-- Cancels what hasn't been delivered yet and puts it back in stock. Parts already delivered stay as they are.
-- Refuses with 'too_late' if nothing is left to cancel, and for orders paid online
create function public.cancel_order(unwanted uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  -- finish_order locks the same row, so a shop can't deliver what is being cancelled
  perform 1 from public.orders where id = unwanted and user_id = (select auth.uid()) and status = 'placed' for update;
  if not found then raise exception 'too_late'; end if;

  perform 1 from public.products where id in (
    select product_id from public.order_items where order_id = unwanted and state = 'open') order by id for update;
  update public.products p set stock = p.stock + i.quantity from public.order_items i
    where i.order_id = unwanted and i.product_id = p.id and i.state = 'open';
  update public.order_items set state = 'cancelled', by_customer = true where order_id = unwanted and state = 'open';
  if not found then raise exception 'too_late'; end if;

  update public.orders set status = case when exists (select 1 from public.order_items where order_id = unwanted and state = 'delivered') then 'delivered' else 'cancelled' end
    where id = unwanted;
end;
$$;
revoke all on function public.cancel_order(uuid) from public, anon, authenticated;
grant execute on function public.cancel_order(uuid) to authenticated;

-- The same as in 011-seller-orders.sql, and also says whether the customer cancelled
create or replace function private.orders_for(seller uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(o) order by o.cash and o.state = 'open' desc, o.created_at desc), '[]') from (
    select o.id, o.created_at, o.recipient, o.phone, o.email, o.address, o.needs_review, o.status <> 'paid' as cash,
      -- A shop finishes all its items in an order together, so they share one state
      (select min(i.state) from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller) as state,
      (select bool_and(i.by_customer) from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller) as by_customer,
      (select jsonb_agg(jsonb_build_object('id', i.id, 'product_name', i.product_name, 'quantity', i.quantity, 'unit_price_paisa', i.unit_price_paisa) order by i.product_name)
        from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller) as items
    from public.orders o
    where o.status in ('paid', 'placed', 'delivered', 'cancelled') and exists (select 1 from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller)
    order by exists (select 1 from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller and i.state = 'open' and o.status = 'placed') desc, o.created_at desc limit 200
  ) o;
$$;

commit;
