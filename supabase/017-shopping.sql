-- Product details, previous prices and variations, best sellers, the newsletter, and ordering without an account
--
-- How to use: run this once, after 016-returns.sql.
-- Everything happens together: if any line fails, nothing is changed. Prices, stock and orders stay as they are.
-- Ordering without an account also needs "Allow anonymous sign-ins" in Supabase (Authentication, Sign In / Providers).
-- The website offers it only while that is on.

begin;

-- ---------- Products ----------

alter table public.products
  -- What it really cost before, or empty. Shown crossed out
  add column was_paisa integer,
  add column warranty text not null default '' check (length(warranty) <= 200),
  -- One on each line, as "Name: value". The website shows them in a table, compares them and filters by them
  add column specs text not null default '' check (length(specs) <= 3000),
  -- Products of one shop with the same group are offered as choices of each other, by their variant_name
  add column variant_group text not null default '' check (length(variant_group) <= 60),
  add column variant_name text not null default '' check (length(variant_name) <= 40),
  add constraint was_more_expensive check (was_paisa is null or was_paisa > price_paisa),
  add constraint variants_have_names check ((variant_group = '') = (variant_name = ''));

grant insert (was_paisa, warranty, specs, variant_group, variant_name), update (was_paisa, warranty, specs, variant_group, variant_name)
  on public.products to authenticated;

-- Only what the sample products' own names already say
update public.products p set specs = n.specs
from (values
  ('USB-C Fast Charger 30W', E'Power: 30 W\nConnector: USB-C'),
  ('USB-C Cable', 'Connector: USB-C'),
  ('Power Bank 10,000mAh', 'Capacity: 10,000 mAh'),
  ('Laptop Sleeve 15.6"', 'Laptop size: 15.6 inch'),
  ('USB Hub 7-Port', 'Ports: 7')
) as n(name, specs)
where p.name = n.name and p.shop_id is null and p.specs = '';

-- ---------- What sells, from real orders ----------
-- Gives out only product IDs in order, never numbers or customers, and only after a few sales.

create function public.popular_products() returns jsonb
language sql stable security definer set search_path = ''
as $$
  with sold as (
    select i.order_id, i.product_id, i.quantity, o.created_at, coalesce(nullif(o.phone, ''), o.user_id::text) as buyer,
      (o.status = 'paid' or i.state = 'delivered') as finished
    from public.order_items i
    join public.orders o on o.id = i.order_id
    join public.products p on p.id = i.product_id
    where o.status in ('paid', 'placed', 'delivered') and not o.needs_review and i.state <> 'cancelled' and i.return_state is distinct from 'returned'
      and p.active and (p.shop_id is null or private.shop_is_open(p.shop_id))
  ), pairs as (
    select a.product_id, b.product_id as other, count(distinct a.order_id) as times
    from sold a join sold b on b.order_id = a.order_id and b.product_id <> a.product_id
    group by 1, 2 having count(distinct a.order_id) >= 2 and count(distinct a.buyer) >= 2
  ), ranked as (
    select *, row_number() over (partition by product_id order by times desc, other) as place from pairs
  )
  select jsonb_build_object(
    'best', (select coalesce(jsonb_agg(product_id order by n desc, product_id), '[]') from (
      select product_id, sum(quantity) as n from sold where finished group by 1 having sum(quantity) >= 3 order by n desc, product_id limit 8) b),
    -- Different people in the last 30 days, so that one person can't push a product up
    'trending', (select coalesce(jsonb_agg(product_id order by n desc, product_id), '[]') from (
      select product_id, count(distinct buyer) as n from sold where created_at > now() - interval '30 days' group by 1 having count(distinct buyer) >= 2 order by n desc, product_id limit 8) t),
    'together', (select coalesce(jsonb_object_agg(product_id, others), '{}') from (
      select product_id, jsonb_agg(other order by place) as others from ranked where place <= 3 group by 1) g)
  );
$$;

-- ---------- Newsletter ----------
-- Only keeps addresses. Nothing is sent from here.

create table public.newsletter (
  email text primary key check (length(email) <= 200 and email ~ '^[a-z0-9][^\s@,;"<>]*@[^\s@,;"<>]+\.[^\s@,;"<>]+$'),
  created_at timestamptz not null default now()
);
create index on public.newsletter (created_at);
alter table public.newsletter enable row level security;
revoke all on public.newsletter from anon, authenticated;
grant select, insert, update, delete on public.newsletter to service_role;

-- Answers the same whether or not the address was already there
create function public.join_newsletter(mail text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  clean text := lower(trim(mail));
begin
  if (length(clean) <= 200 and clean ~ '^[a-z0-9][^\s@,;"<>]*@[^\s@,;"<>]+\.[^\s@,;"<>]+$') is not true then raise exception 'email'; end if;
  -- Stops a program from filling the list
  if (select count(*) from public.newsletter where created_at > now() - interval '1 hour') >= 100 then raise exception 'busy'; end if;
  insert into public.newsletter (email) values (clean) on conflict do nothing;
end;
$$;

create function public.newsletter_list() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (select private.is_admin()) then raise exception 'not_admin' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(n) order by n.created_at desc, n.email), '[]') from public.newsletter n);
end;
$$;

-- For somebody who asks to be taken off. Says whether the address was there
create function public.leave_newsletter(mail text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not (select private.is_admin()) then raise exception 'not_admin' using errcode = '42501'; end if;
  delete from public.newsletter where email = lower(trim(mail));
  return found;
end;
$$;

-- ---------- Ordering without an account ----------
-- Supabase gives a guest a real but nameless user, so the rules on orders work as they are.
-- Guests can order, cancel and ask for returns, but can't write reviews or open a shop.

create function private.refuse_guests() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then raise exception 'guest' using errcode = '42501'; end if;
  return new;
end;
$$;
create trigger no_guest_reviews before insert or update on public.reviews for each row execute function private.refuse_guests();
create trigger no_guest_shops before insert or update on public.shops for each row execute function private.refuse_guests();

-- place_order allows 5 waiting cash orders for each account. A guest can start again as somebody new,
-- so the same limit holds for each mobile number
create index on public.orders (phone) where status = 'placed';
create function private.limit_phone() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('phone ' || new.phone));
  if (select count(*) from public.orders where phone = new.phone and status = 'placed') >= 5 then raise exception 'too_many'; end if;
  return new;
end;
$$;
create trigger few_orders_per_phone before insert on public.orders for each row
  when (new.status = 'placed' and new.phone <> '') execute function private.limit_phone();

-- ---------- Supabase would otherwise let any visitor try these ----------

revoke all on function private.refuse_guests() from public;
revoke all on function private.limit_phone() from public;
revoke all on function public.popular_products() from public, anon, authenticated;
revoke all on function public.join_newsletter(text) from public, anon, authenticated;
revoke all on function public.newsletter_list() from public, anon, authenticated;
revoke all on function public.leave_newsletter(text) from public, anon, authenticated;
grant execute on function public.popular_products() to anon, authenticated;
grant execute on function public.join_newsletter(text) to anon, authenticated;
grant execute on function public.newsletter_list() to authenticated;
grant execute on function public.leave_newsletter(text) to authenticated;

commit;
