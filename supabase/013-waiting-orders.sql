-- Counts the cash orders still to be delivered, for the number on the menu
--
-- How to use: run this once, after 012-cancel-order.sql.
-- It only adds a function that reads. No product or order is changed.

begin;

-- shop: orders waiting for the caller's own shop, or null without one.
-- ours: orders waiting for our own products, or null for anybody but an admin.
-- Only the two numbers, never who ordered
create function public.waiting_orders() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  mine uuid := (select id from public.shops where owner_id = (select auth.uid()));
  for_shop integer;
  for_us integer;
begin
  -- Without this check, somebody with no shop would be given our number
  if mine is not null then
    select count(distinct o.id) into for_shop from public.orders o join public.order_items i on i.order_id = o.id
      where o.status = 'placed' and i.state = 'open' and i.shop_id = mine;
  end if;
  if (select private.is_admin()) is true then
    select count(distinct o.id) into for_us from public.orders o join public.order_items i on i.order_id = o.id
      where o.status = 'placed' and i.state = 'open' and i.shop_id is null;
  end if;
  return jsonb_build_object('shop', for_shop, 'ours', for_us);
end;
$$;
revoke all on function public.waiting_orders() from public, anon, authenticated;
grant execute on function public.waiting_orders() to authenticated;

commit;
