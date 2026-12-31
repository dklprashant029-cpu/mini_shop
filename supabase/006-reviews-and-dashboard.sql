-- Product reviews and the admin dashboard
--
-- How to use: run this once in the Supabase SQL Editor, after schema.sql, 002 and 003.
-- Everything happens together: if any line fails, nothing is changed. No product, order or account is touched.

begin;

-- ---------- Reviews: one for each customer and product ----------

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- The name everyone sees. No @, so that nobody shows their email by mistake
  name text not null check (length(trim(name)) between 1 and 40 and position('@' in name) = 0),
  rating integer not null check (rating between 1 and 5),
  comment text not null default '' check (length(comment) <= 1000),
  -- True when the customer had a paid order with this product as they wrote it
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

create index on public.reviews (user_id);
create index on public.reviews (created_at desc);

alter table public.reviews enable row level security;

-- products has its own rules, so reviews of hidden products are hidden too
create policy "Everyone reads reviews of products they can see" on public.reviews
  for select to anon, authenticated
  using (exists (select 1 from public.products where products.id = reviews.product_id));

-- Everything except user_id, so nobody can tell which account wrote a review.
-- Nobody can write to the table directly: the functions below do it.
revoke all on public.reviews from anon, authenticated;
grant select (id, product_id, name, rating, comment, verified, created_at) on public.reviews to anon, authenticated;
grant select, insert, update, delete on public.reviews to service_role;

-- The average for each product, following the same rules as the table
create view public.product_ratings with (security_invoker = true) as
  select product_id, round(avg(rating), 1)::float8 as average, count(*)::integer as total
  from public.reviews group by product_id;

revoke all on public.product_ratings from anon, authenticated;
grant select on public.product_ratings to anon, authenticated;

-- ---------- What a signed-in customer can do ----------

-- Adds the customer's review, or replaces the one they wrote before
create function public.save_review(reviewed uuid, shown_name text, stars integer, words text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then raise exception 'signed_out' using errcode = '42501'; end if;
  if not exists (select 1 from public.products where id = reviewed and active) then raise exception 'unavailable'; end if;
  insert into public.reviews (product_id, user_id, name, rating, comment, verified)
  values (reviewed, me, trim(shown_name), stars, trim(coalesce(words, '')), exists (
    select 1 from public.orders o join public.order_items i on i.order_id = o.id
    where o.user_id = me and o.status = 'paid' and i.product_id = reviewed
  ))
  on conflict (product_id, user_id) do update
    set name = excluded.name, rating = excluded.rating, comment = excluded.comment, verified = excluded.verified, created_at = now();
end;
$$;

-- The ID of the customer's own review of a product, or null
create function public.my_review(reviewed uuid) returns uuid
language sql stable security definer set search_path = ''
as $$ select id from public.reviews where product_id = reviewed and user_id = (select auth.uid()); $$;

-- Customers can delete their own review and admins any. Says whether one was deleted
create function public.delete_review(unwanted uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.reviews where id = unwanted and (user_id = (select auth.uid()) or (select private.is_admin()));
  return found;
end;
$$;

-- ---------- The dashboard ----------
-- One summary for admins. It has no customer names, emails or account IDs. The rules on
-- orders stay as they are, so My orders still shows an admin only their own.

create function public.admin_dashboard() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  month_start timestamptz := date_trunc('month', now() at time zone 'Asia/Kathmandu') at time zone 'Asia/Kathmandu';
begin
  if not (select private.is_admin()) then raise exception 'not_admin' using errcode = '42501'; end if;
  return jsonb_build_object(
    'sales_paisa', (select coalesce(sum(total_paisa), 0) from public.orders where status = 'paid'),
    'month_paisa', (select coalesce(sum(total_paisa), 0) from public.orders where status = 'paid' and created_at >= month_start),
    'paid', (select count(*) from public.orders where status = 'paid'),
    'pending', (select count(*) from public.orders where status = 'pending'),
    'reviews', (select count(*) from public.reviews),
    'average', (select round(avg(rating), 1) from public.reviews),
    'short_orders', (select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at), '[]') from (
      select id, total_paisa, status, created_at from public.orders where needs_review) s),
    'low_stock', (select coalesce(jsonb_agg(to_jsonb(p) order by p.stock, p.name), '[]') from (
      select id, name, stock from public.products where active and stock <= 5) p),
    'best_sellers', (select coalesce(jsonb_agg(to_jsonb(b) order by b.sold desc, b.name), '[]') from (
      select p.id, p.name, sum(i.quantity)::integer as sold
      from public.order_items i join public.orders o on o.id = i.order_id join public.products p on p.id = i.product_id
      where o.status = 'paid' group by p.id order by sold desc, p.name limit 5) b),
    'recent_orders', (select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc), '[]') from (
      select id, total_paisa, status, created_at from public.orders order by created_at desc limit 5) r),
    'latest_reviews', (select coalesce(jsonb_agg(to_jsonb(v) order by v.created_at desc), '[]') from (
      select v.id, v.product_id, p.name as product_name, v.name, v.rating, v.comment, v.verified, v.created_at
      from public.reviews v join public.products p on p.id = v.product_id order by v.created_at desc limit 10) v)
  );
end;
$$;

-- Supabase would otherwise let any visitor try these
revoke all on function public.save_review(uuid, text, integer, text) from public, anon, authenticated;
revoke all on function public.my_review(uuid) from public, anon, authenticated;
revoke all on function public.delete_review(uuid) from public, anon, authenticated;
revoke all on function public.admin_dashboard() from public, anon, authenticated;
grant execute on function public.save_review(uuid, text, integer, text) to authenticated;
grant execute on function public.my_review(uuid) to authenticated;
grant execute on function public.delete_review(uuid) to authenticated;
grant execute on function public.admin_dashboard() to authenticated;

commit;
