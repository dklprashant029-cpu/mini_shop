-- Mini Shop checkout (milestone 7)
--
-- How to use: run this once in the Supabase SQL Editor, after schema.sql and 002-delete-products.sql.
-- Everything happens together: if any line fails, nothing is changed. No product or order is touched.

begin;

-- True when a paid order couldn't be taken from stock, because someone else bought the last ones first.
-- The money has arrived, so the shop's owner must sort it out. Look for these in the Table Editor.
alter table public.orders add column needs_review boolean not null default false;

-- Saves a pending order and its items together, using today's names and prices from the products table.
-- Refuses with 'unavailable' or 'changed' if the customer agreed to something we can't give them.
create function public.place_order(buyer uuid, wanted jsonb, expected_paisa integer) returns uuid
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
    left join public.products p on p.id = w.id and p.active and w.quantity > 0 and p.stock >= w.quantity;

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

-- Marks a pending order paid and lowers the stock, once, however many times it is called.
-- Only the server calls this, after Khalti itself has said the payment is Completed.
create function public.settle_order(paid_order uuid, paid_pidx text, paid_transaction text, paid_paisa integer) returns text
language plpgsql set search_path = ''
as $$
declare
  o public.orders;
  short boolean;
begin
  -- A second call waits here until the first has finished
  select * into o from public.orders where id = paid_order for update;
  if not found then raise exception 'not_found'; end if;
  if o.status <> 'pending' then return o.status; end if;
  if o.pidx is distinct from paid_pidx or o.total_paisa is distinct from paid_paisa then raise exception 'mismatch'; end if;

  perform 1 from public.products
    where id in (select product_id from public.order_items where order_id = paid_order)
    order by id for update;

  select exists (
    select 1 from public.order_items i join public.products p on p.id = i.product_id
    where i.order_id = paid_order group by p.id having p.stock < sum(i.quantity)
  ) into short;

  if not short then
    update public.products p set stock = p.stock - i.quantity
      from (select product_id, sum(quantity) as quantity from public.order_items where order_id = paid_order group by product_id) i
      where p.id = i.product_id;
  end if;

  update public.orders set status = 'paid', transaction_id = paid_transaction, needs_review = short where id = paid_order;
  return 'paid';
end;
$$;

-- Only the server's secret key can call these. Supabase would otherwise let any visitor try.
revoke all on function public.place_order(uuid, jsonb, integer) from public, anon, authenticated;
revoke all on function public.settle_order(uuid, text, text, integer) from public, anon, authenticated;
grant execute on function public.place_order(uuid, jsonb, integer) to service_role;
grant execute on function public.settle_order(uuid, text, text, integer) to service_role;

commit;
