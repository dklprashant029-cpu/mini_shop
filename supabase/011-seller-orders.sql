-- Cash on delivery, delivery details at checkout, orders for each seller, and what each seller is owed
--
-- How to use: run this once, after 010-public-shops.sql.
-- Everything happens together: if any line fails, nothing is changed. Orders already made keep empty delivery details.

begin;

-- ---------- Where to send an order ----------
-- Customers read these on their own orders. Sellers get them only from the functions below.

alter table public.orders
  add column recipient text not null default '' check (length(recipient) <= 80),
  add column phone text not null default '' check (phone = '' or phone ~ '^9[78][0-9]{8}$'),
  add column email text not null default '' check (length(email) <= 200),
  add column address text not null default '' check (length(address) <= 300),
  -- Made up by the browser for each cash order, so sending one twice doesn't order twice
  add column request_key uuid,
  add unique (user_id, request_key);

-- pending, paid and failed are for Khalti. placed, delivered and cancelled are for cash on delivery
alter table public.orders drop constraint orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'paid', 'failed', 'placed', 'delivered', 'cancelled'));

-- ---------- Whose item it was, and the commission agreed at the time ----------

alter table public.order_items
  add column shop_id uuid references public.shops (id),
  add column commission_percent integer not null default 0 check (commission_percent between 0 and 50),
  -- For cash orders: each shop delivers or cancels its own items
  add column state text not null default 'open' check (state in ('open', 'delivered', 'cancelled'));
create index on public.order_items (shop_id);

-- Customers don't need to see the commission
revoke select on public.order_items from authenticated;
grant select (id, order_id, product_id, product_name, unit_price_paisa, quantity, created_at, shop_id, state) on public.order_items to authenticated;

-- One row, in the schema the website can't reach. It is used for new orders only
create table private.settings (
  only_row boolean primary key default true check (only_row),
  commission_percent integer not null default 0 check (commission_percent between 0 and 50)
);
insert into private.settings default values;
revoke all on private.settings from public, anon, authenticated;
grant usage on schema private to service_role;
grant select on private.settings to service_role;

-- Money the owner has sent to sellers. This only keeps a record: nothing is paid from here
create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id),
  paisa bigint not null check (paisa > 0),
  note text not null default '' check (length(note) <= 200),
  created_at timestamptz not null default now()
);
create index on public.payouts (shop_id);
alter table public.payouts enable row level security;
revoke all on public.payouts from anon, authenticated;
grant select, insert, update, delete on public.payouts to service_role;

-- ---------- Placing an order ----------
-- The same as in 009-seller-products.sql, and also needs delivery details and can
-- take a cash order, which lowers the stock at once. The version without them is removed.

drop function public.place_order(uuid, jsonb, integer);
create function public.place_order(
  buyer uuid, wanted jsonb, expected_paisa integer, send_to text, mobile text, mail text, deliver_to text, cash boolean, request uuid
) returns uuid
language plpgsql set search_path = ''
as $$
declare
  asked integer;
  found_ok integer;
  total bigint;
  new_order uuid;
begin
  if (length(trim(send_to)) between 2 and 80 and mobile ~ '^9[78][0-9]{8}$' and length(trim(deliver_to)) between 5 and 300
      and length(mail) <= 200 and mail ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$') is not true then
    raise exception 'address';
  end if;

  -- One order at a time for each customer, so these two checks can't be raced
  perform 1 from public.profiles where id = buyer for update;
  select id into new_order from public.orders where user_id = buyer and request_key = request;
  if found then return new_order; end if;
  if cash and (select count(*) from public.orders where user_id = buyer and status = 'placed') >= 5 then raise exception 'too_many'; end if;

  -- Nobody can change these products until the order is saved
  perform 1 from public.products
    where id in (select w.id from jsonb_to_recordset(wanted) as w(id uuid))
    order by id for update;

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

  insert into public.orders (user_id, total_paisa, status, recipient, phone, email, address, request_key)
    values (buyer, total, case when cash then 'placed' else 'pending' end, trim(send_to), mobile, mail, trim(deliver_to), request) returning id into new_order;
  insert into public.order_items (order_id, product_id, product_name, unit_price_paisa, quantity, shop_id, commission_percent)
    select new_order, p.id, p.name, p.price_paisa, sum(x.quantity), p.shop_id,
      case when p.shop_id is null then 0 else (select commission_percent from private.settings) end
    from jsonb_to_recordset(wanted) as x(id uuid, quantity integer)
    join public.products p on p.id = x.id
    group by p.id;
  if cash then
    update public.products p set stock = p.stock - i.quantity from public.order_items i where i.order_id = new_order and i.product_id = p.id;
  end if;
  return new_order;
end;
$$;

-- ---------- Helpers, in the schema the website can't reach ----------

-- Paid and cash orders holding this shop's items, and only those items. Null means our own products.
-- The ones still to be finished come first
create function private.orders_for(seller uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(o) order by o.cash and o.state = 'open' desc, o.created_at desc), '[]') from (
    select o.id, o.created_at, o.recipient, o.phone, o.email, o.address, o.needs_review, o.status <> 'paid' as cash,
      -- A shop finishes all its items in an order together, so they share one state
      (select min(i.state) from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller) as state,
      (select jsonb_agg(jsonb_build_object('id', i.id, 'product_name', i.product_name, 'quantity', i.quantity, 'unit_price_paisa', i.unit_price_paisa) order by i.product_name)
        from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller) as items
    from public.orders o
    where o.status in ('paid', 'placed', 'delivered', 'cancelled') and exists (select 1 from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller)
    order by exists (select 1 from public.order_items i where i.order_id = o.id and i.shop_id is not distinct from seller and i.state = 'open' and o.status = 'placed') desc, o.created_at desc limit 200
  ) o;
$$;

-- The seller keeps the cash they collect, so only online sales are owed to them, less the commission on both.
-- Orders waiting for a decision (needs_review) aren't counted until the owner has sorted them out
create function private.money_for(seller uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('sales_paisa', s.sales, 'cash_paisa', s.cash, 'commission_paisa', s.commission, 'sent_paisa', p.sent, 'owed_paisa', s.sales - s.commission - p.sent)
  from (
    select coalesce(sum(i.unit_price_paisa::bigint * i.quantity) filter (where o.status = 'paid'), 0)::bigint as sales,
      coalesce(sum(i.unit_price_paisa::bigint * i.quantity) filter (where o.status <> 'paid'), 0)::bigint as cash,
      coalesce(sum(i.unit_price_paisa::bigint * i.quantity * i.commission_percent / 100), 0)::bigint as commission
    from public.order_items i join public.orders o on o.id = i.order_id
    where i.shop_id = seller and ((o.status = 'paid' and not o.needs_review) or i.state = 'delivered')
  ) s, (select coalesce(sum(paisa), 0)::bigint as sent from public.payouts where shop_id = seller) p;
$$;

create function private.payouts_for(seller uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'paisa', paisa, 'note', note, 'created_at', created_at) order by created_at desc), '[]')
  from public.payouts where shop_id = seller;
$$;

revoke all on function private.orders_for(uuid) from public;
revoke all on function private.money_for(uuid) from public;
revoke all on function private.payouts_for(uuid) from public;

-- ---------- For sellers ----------
-- Null without a shop. A suspended seller still sees it, because paid orders must be sent

create function public.my_shop_orders() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  mine uuid := (select id from public.shops where owner_id = (select auth.uid()));
begin
  if mine is null then return null; end if;
  return private.money_for(mine) || jsonb_build_object('orders', private.orders_for(mine), 'payouts', private.payouts_for(mine));
end;
$$;

-- Ends the items of a cash order that belong to the caller's shop, or to us if an admin asks for ours.
-- Cancelled items go back in stock. Refuses with 'changed' if they were already finished
create function public.finish_order(sold_order uuid, ours boolean, result text) returns void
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
  update public.order_items set state = result where order_id = sold_order and shop_id is not distinct from seller and state = 'open';
  if not found then raise exception 'changed'; end if;

  -- The order is over when every shop has finished its part
  if not exists (select 1 from public.order_items where order_id = sold_order and state = 'open') then
    update public.orders set status = case when exists (select 1 from public.order_items where order_id = sold_order and state = 'delivered') then 'delivered' else 'cancelled' end
      where id = sold_order;
  end if;
end;
$$;

-- ---------- For admins ----------

-- Orders for our own products, with where to send them
create function public.our_orders() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (select private.is_admin()) then raise exception 'not_admin' using errcode = '42501'; end if;
  return private.orders_for(null);
end;
$$;

create function public.seller_money() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (select private.is_admin()) then raise exception 'not_admin' using errcode = '42501'; end if;
  return jsonb_build_object(
    'commission_percent', (select commission_percent from private.settings),
    'shops', (select coalesce(jsonb_agg(private.money_for(s.id) || jsonb_build_object('id', s.id, 'name', s.name, 'phone', s.phone, 'payouts', private.payouts_for(s.id)) order by s.name), '[]')
      from public.shops s where s.status in ('approved', 'suspended')));
end;
$$;

-- For new orders only: each sale keeps the commission it was made with
create function public.set_commission(percent integer) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not (select private.is_admin()) then raise exception 'not_admin' using errcode = '42501'; end if;
  update private.settings set commission_percent = percent where only_row;
end;
$$;

-- Refuses with 'changed' if the amount owed isn't what the admin saw, so pressing twice can't record it twice
create function public.record_payout(seller uuid, amount bigint, seen_owed bigint, words text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  owed bigint;
begin
  if not (select private.is_admin()) then raise exception 'not_admin' using errcode = '42501'; end if;
  perform 1 from public.shops where id = seller for update;
  if not found then raise exception 'changed'; end if;
  owed := (private.money_for(seller) ->> 'owed_paisa')::bigint;
  if owed is distinct from seen_owed then raise exception 'changed'; end if;
  if (amount between 1 and owed) is not true then raise exception 'too_much'; end if;
  insert into public.payouts (shop_id, paisa, note) values (seller, amount, trim(coalesce(words, '')));
end;
$$;

-- For a payment recorded by mistake. Says whether one was removed
create function public.remove_payout(unwanted uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not (select private.is_admin()) then raise exception 'not_admin' using errcode = '42501'; end if;
  delete from public.payouts where id = unwanted;
  return found;
end;
$$;

-- The same as in 006-reviews-and-dashboard.sql, with sales, stock and best sellers for our own products only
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
      from public.order_items i join public.orders o on o.id = i.order_id where o.status = 'paid' or i.state = 'delivered') s;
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
      where (o.status = 'paid' or i.state = 'delivered') and i.shop_id is null group by p.id order by sold desc, p.name limit 5) b),
    'recent_orders', (select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc), '[]') from (
      select id, total_paisa, status, created_at from public.orders order by created_at desc limit 5) r),
    'latest_reviews', (select coalesce(jsonb_agg(to_jsonb(v) order by v.created_at desc), '[]') from (
      select v.id, v.product_id, p.name as product_name, v.name, v.rating, v.comment, v.verified, v.created_at
      from public.reviews v join public.products p on p.id = v.product_id order by v.created_at desc limit 10) v)
  );
end;
$$;

-- The same as in 009-seller-products.sql, and "Bought here" also counts a delivered cash order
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
    where o.user_id = me and (o.status = 'paid' or i.state = 'delivered') and i.product_id = reviewed
  ))
  on conflict (product_id, user_id) do update
    set name = excluded.name, rating = excluded.rating, comment = excluded.comment, verified = excluded.verified, created_at = now();
end;
$$;

-- ---------- Supabase would otherwise let any visitor try these ----------

revoke all on function public.finish_order(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.finish_order(uuid, boolean, text) to authenticated;
revoke all on function public.place_order(uuid, jsonb, integer, text, text, text, text, boolean, uuid) from public, anon, authenticated;
grant execute on function public.place_order(uuid, jsonb, integer, text, text, text, text, boolean, uuid) to service_role;
revoke all on function public.my_shop_orders() from public, anon, authenticated;
revoke all on function public.our_orders() from public, anon, authenticated;
revoke all on function public.seller_money() from public, anon, authenticated;
revoke all on function public.set_commission(integer) from public, anon, authenticated;
revoke all on function public.record_payout(uuid, bigint, bigint, text) from public, anon, authenticated;
revoke all on function public.remove_payout(uuid) from public, anon, authenticated;
grant execute on function public.my_shop_orders() to authenticated;
grant execute on function public.our_orders() to authenticated;
grant execute on function public.seller_money() to authenticated;
grant execute on function public.set_commission(integer) to authenticated;
grant execute on function public.record_payout(uuid, bigint, bigint, text) to authenticated;
grant execute on function public.remove_payout(uuid) to authenticated;

commit;
