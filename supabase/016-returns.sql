-- Lets customers ask to return an item within 15 days of its delivery, and the shop answer
--
-- How to use: run this once, after 015-more-photos.sql.
-- Everything happens together: if any line fails, nothing is changed. Only cash orders are marked as
-- delivered, so only they can be returned here. Ones delivered before this was run have no delivery time.

begin;

alter table public.order_items
  add column delivered_at timestamptz,
  -- asked, then refused or accepted, then returned once the shop has the item and the customer the money
  add column return_state text check (return_state in ('asked', 'accepted', 'refused', 'returned')),
  add column return_reason text not null default '' check (return_reason in ('', 'damaged', 'wrong')),
  add column return_note text not null default '' check (length(return_note) <= 500),
  add column return_answer text not null default '' check (length(return_answer) <= 500);
grant select (delivered_at, return_state, return_reason, return_note, return_answer) on public.order_items to authenticated;

-- For the customer, once for each item. The 15 days are the promise in returnPolicy (shop-data.ts).
-- Refuses with 'return_over' when it is too late, not delivered, already asked or somebody else's
create function public.ask_return(item uuid, reason text, words text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if (reason in ('damaged', 'wrong')) is not true or (length(trim(words)) between 5 and 500) is not true then raise exception 'note_needed'; end if;
  update public.order_items i set return_state = 'asked', return_reason = reason, return_note = trim(words)
    where i.id = item and i.state = 'delivered' and i.return_state is null and i.delivered_at > now() - interval '15 days'
      and exists (select 1 from public.orders o where o.id = i.order_id and o.user_id = (select auth.uid()));
  if not found then raise exception 'return_over'; end if;
end;
$$;

-- For the shop that sold the item, or an admin if it is ours. A suspended shop must still answer.
-- Stock isn't changed: a returned item may be damaged, so the shop sets the number itself.
-- Refuses with 'changed' if it was already answered
create function public.answer_return(item uuid, ours boolean, decision text, words text) returns void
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
  if (decision in ('accepted', 'refused', 'returned')) is not true then raise exception 'changed'; end if;
  if decision = 'refused' and (length(trim(words)) between 5 and 500) is not true then raise exception 'reason_needed'; end if;

  update public.order_items set return_state = decision, return_answer = case when decision = 'refused' then trim(words) else '' end
    where id = item and shop_id is not distinct from seller and return_state = case when decision = 'returned' then 'accepted' else 'asked' end;
  if not found then raise exception 'changed'; end if;
end;
$$;

revoke all on function public.ask_return(uuid, text, text) from public, anon, authenticated;
grant execute on function public.ask_return(uuid, text, text) to authenticated;
revoke all on function public.answer_return(uuid, boolean, text, text) from public, anon, authenticated;
grant execute on function public.answer_return(uuid, boolean, text, text) to authenticated;

-- As in 011-seller-orders.sql, and now keeps the time of delivery
create or replace function public.finish_order(sold_order uuid, ours boolean, result text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  seller uuid;
begin
  if ours is not false then
    if not (select private.is_admin()) then raise exception 'not_admin' using errcode = '42501'; end if;
  else
    select id into seller from public.shops where owner_id = (select auth.uid());
    -- Without this, somebody with no shop would be taken for us
    if seller is null then raise exception 'no_shop' using errcode = '42501'; end if;
  end if;
  if (result in ('delivered', 'cancelled')) is not true then raise exception 'changed'; end if;

  perform 1 from public.orders where id = sold_order and status = 'placed' for update;
  if not found then raise exception 'changed'; end if;
  if result = 'cancelled' then
    perform 1 from public.products where id in (
      select product_id from public.order_items where order_id = sold_order and shop_id is not distinct from seller and state = 'open') order by id for update;
    update public.products p set stock = p.stock + i.quantity from public.order_items i
      where i.order_id = sold_order and i.product_id = p.id and i.shop_id is not distinct from seller and i.state = 'open';
  end if;
  update public.order_items set state = result, delivered_at = case when result = 'delivered' then now() end where order_id = sold_order and shop_id is not distinct from seller and state = 'open';
  if not found then raise exception 'changed'; end if;

  -- The order is over when every shop has finished its part
  if not exists (select 1 from public.order_items where order_id = sold_order and state = 'open') then
    update public.orders set status = case when exists (select 1 from public.order_items where order_id = sold_order and state = 'delivered') then 'delivered' else 'cancelled' end
      where id = sold_order;
  end if;
end;
$$;

-- As in 011-seller-orders.sql, without returned items: the customer has that money back
create or replace function private.money_for(seller uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('sales_paisa', s.sales, 'cash_paisa', s.cash, 'commission_paisa', s.commission, 'sent_paisa', p.sent, 'owed_paisa', s.sales - s.commission - p.sent)
  from (
    select coalesce(sum(i.unit_price_paisa::bigint * i.quantity) filter (where o.status = 'paid'), 0)::bigint as sales,
      coalesce(sum(i.unit_price_paisa::bigint * i.quantity) filter (where o.status <> 'paid'), 0)::bigint as cash,
      coalesce(sum(i.unit_price_paisa::bigint * i.quantity * i.commission_percent / 100), 0)::bigint as commission
    from public.order_items i join public.orders o on o.id = i.order_id
    where i.shop_id = seller and ((o.status = 'paid' and not o.needs_review) or i.state = 'delivered')
      and i.return_state is distinct from 'returned'
  ) s, (select coalesce(sum(paisa), 0)::bigint as sent from public.payouts where shop_id = seller) p;
$$;

-- As in 011-seller-orders.sql, without returned items
create or replace function public.admin_dashboard() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  month_start timestamptz := date_trunc('month', now() at time zone 'Asia/Kathmandu') at time zone 'Asia/Kathmandu';
  ours bigint; ours_month bigint; sellers bigint; sellers_month bigint;
begin
  if not (select private.is_admin()) then raise exception 'not_admin' using errcode = '42501'; end if;
  -- A cash sale counts once it is delivered
  select coalesce(sum(s.paisa) filter (where s.shop_id is null), 0), coalesce(sum(s.paisa) filter (where s.shop_id is null and s.created_at >= month_start), 0),
      coalesce(sum(s.paisa) filter (where s.shop_id is not null), 0), coalesce(sum(s.paisa) filter (where s.shop_id is not null and s.created_at >= month_start), 0)
    into ours, ours_month, sellers, sellers_month
    from (select i.shop_id, o.created_at, i.unit_price_paisa::bigint * i.quantity as paisa
      from public.order_items i join public.orders o on o.id = i.order_id where (o.status = 'paid' or i.state = 'delivered') and i.return_state is distinct from 'returned') s;
  return jsonb_build_object(
    'sales_paisa', ours,
    'month_paisa', ours_month,
    'sellers_month_paisa', sellers_month,
    'paid', (select count(*) from public.orders where status in ('paid', 'delivered')),
    'waiting', (select count(*) from public.orders where status = 'placed'),
    'pending', (select count(*) from public.orders where status = 'pending'),
    'reviews', (select count(*) from public.reviews),
    'average', (select round(avg(rating), 1) from public.reviews),
    'short_orders', (select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at), '[]') from (
      select id, total_paisa, status, created_at from public.orders where needs_review) s),
    'low_stock', (select coalesce(jsonb_agg(to_jsonb(p) order by p.stock, p.name), '[]') from (
      select id, name, stock from public.products where active and stock <= 5 and shop_id is null) p),
    'best_sellers', (select coalesce(jsonb_agg(to_jsonb(b) order by b.sold desc, b.name), '[]') from (
      select p.id, p.name, sum(i.quantity)::integer as sold
      from public.order_items i join public.orders o on o.id = i.order_id join public.products p on p.id = i.product_id
      where (o.status = 'paid' or i.state = 'delivered') and i.return_state is distinct from 'returned' and i.shop_id is null group by p.id order by sold desc, p.name limit 5) b),
    'recent_orders', (select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc), '[]') from (
      select id, total_paisa, status, created_at from public.orders order by created_at desc limit 5) r),
    'latest_reviews', (select coalesce(jsonb_agg(to_jsonb(v) order by v.created_at desc), '[]') from (
      select v.id, v.product_id, p.name as product_name, v.name, v.rating, v.comment, v.verified, v.created_at
      from public.reviews v join public.products p on p.id = v.product_id order by v.created_at desc limit 10) v)
  );
end;
$$;

-- As in 013-waiting-orders.sql, and also counts returns waiting for the shop
create or replace function public.waiting_orders() returns jsonb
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
      where ((o.status = 'placed' and i.state = 'open') or i.return_state in ('asked', 'accepted')) and i.shop_id = mine;
  end if;
  if (select private.is_admin()) is true then
    select count(distinct o.id) into for_us from public.orders o join public.order_items i on i.order_id = o.id
      where ((o.status = 'placed' and i.state = 'open') or i.return_state in ('asked', 'accepted')) and i.shop_id is null;
  end if;
  return jsonb_build_object('shop', for_shop, 'ours', for_us);
end;
$$;

-- As in 014-send-order.sql, with what the customer wants to return. Those orders come first too
create or replace function private.orders_for(seller uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(o) order by (o.cash and o.state = 'open') or o.returning desc, o.created_at desc), '[]') from (
    select o.id, o.created_at, o.recipient, o.phone, o.email, o.address, o.needs_review, o.status <> 'paid' as cash,
      -- A shop finishes all its items in an order together, so they share one state
      (select min(i.state) from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller) as state,
      (select bool_and(i.by_customer) from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller) as by_customer,
      exists (select 1 from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller and i.sent_at is not null) as sent,
      exists (select 1 from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller and i.return_state in ('asked', 'accepted')) as returning,
      (select jsonb_agg(jsonb_build_object('id', i.id, 'product_name', i.product_name, 'quantity', i.quantity, 'unit_price_paisa', i.unit_price_paisa,
          'return_state', i.return_state, 'return_reason', i.return_reason, 'return_note', i.return_note, 'return_answer', i.return_answer) order by i.product_name)
        from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller) as items
    from public.orders o
    where o.status in ('paid', 'placed', 'delivered', 'cancelled') and exists (select 1 from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller)
    order by exists (select 1 from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller and ((i.state = 'open' and o.status = 'placed') or i.return_state in ('asked', 'accepted'))) desc, o.created_at desc limit 200
  ) o;
$$;

commit;
