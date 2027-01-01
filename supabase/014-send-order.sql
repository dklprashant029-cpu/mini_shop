-- Lets a shop mark a cash order as sent. From then on the customer can't cancel that part
--
-- How to use: run this once, after 013-waiting-orders.sql.
-- Everything happens together: if any line fails, nothing is changed.

begin;

-- Empty until the shop sends the item. The item stays 'open' until it is delivered or cancelled
alter table public.order_items add column sent_at timestamptz;
grant select (sent_at) on public.order_items to authenticated;

-- Marks the caller's shop's items in a cash order as sent, or ours if an admin asks for ours.
-- Refuses with 'changed' if they were already sent, delivered or cancelled
create function public.send_order(sold_order uuid, ours boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  seller uuid;
begin
  if ours is not false then
    if (select private.is_admin()) is not true then raise exception 'not_admin' using errcode = '42501'; end if;
  else
    select id into seller from public.shops where owner_id = (select auth.uid());
    -- Without this, somebody with no shop would be taken for us
    if seller is null then raise exception 'no_shop' using errcode = '42501'; end if;
  end if;

  -- cancel_order locks the same row, so an order can't be sent while the customer is cancelling it
  perform 1 from public.orders where id = sold_order and status = 'placed' for update;
  if not found then raise exception 'changed'; end if;
  update public.order_items set sent_at = now()
    where order_id = sold_order and shop_id is not distinct from seller and state = 'open' and sent_at is null;
  if not found then raise exception 'changed'; end if;
end;
$$;
revoke all on function public.send_order(uuid, boolean) from public, anon, authenticated;
grant execute on function public.send_order(uuid, boolean) to authenticated;

-- Cancels what hasn't been sent yet and puts it back in stock. Parts sent or delivered stay as they are.
-- Refuses with 'too_late' if nothing is left to cancel, and for orders paid online
create or replace function public.cancel_order(unwanted uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  -- finish_order and send_order lock the same row, so a shop can't send what is being cancelled
  perform 1 from public.orders where id = unwanted and user_id = (select auth.uid()) and status = 'placed' for update;
  if not found then raise exception 'too_late'; end if;

  perform 1 from public.products where id in (
    select product_id from public.order_items where order_id = unwanted and state = 'open' and sent_at is null) order by id for update;
  update public.products p set stock = p.stock + i.quantity from public.order_items i
    where i.order_id = unwanted and i.product_id = p.id and i.state = 'open' and i.sent_at is null;
  update public.order_items set state = 'cancelled', by_customer = true where order_id = unwanted and state = 'open' and sent_at is null;
  if not found then raise exception 'too_late'; end if;

  -- With a part still on its way, the order goes on until that shop finishes it
  if not exists (select 1 from public.order_items where order_id = unwanted and state = 'open') then
    update public.orders set status = case when exists (select 1 from public.order_items where order_id = unwanted and state = 'delivered') then 'delivered' else 'cancelled' end
      where id = unwanted;
  end if;
end;
$$;

-- As in 012-cancel-order.sql, and now says whether this shop has sent its items
create or replace function private.orders_for(seller uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(o) order by o.cash and o.state = 'open' desc, o.created_at desc), '[]') from (
    select o.id, o.created_at, o.recipient, o.phone, o.email, o.address, o.needs_review, o.status <> 'paid' as cash,
      -- A shop finishes all its items in an order together, so they share one state
      (select min(i.state) from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller) as state,
      (select bool_and(i.by_customer) from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller) as by_customer,
      exists (select 1 from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller and i.sent_at is not null) as sent,
      (select jsonb_agg(jsonb_build_object('id', i.id, 'product_name', i.product_name, 'quantity', i.quantity, 'unit_price_paisa', i.unit_price_paisa) order by i.product_name)
        from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller) as items
    from public.orders o
    where o.status in ('paid', 'placed', 'delivered', 'cancelled') and exists (select 1 from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller)
    order by exists (select 1 from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller and i.state = 'open' and o.status = 'placed') desc, o.created_at desc limit 200
  ) o;
$$;

commit;
