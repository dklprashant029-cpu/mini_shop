-- Lets everyone see which shops are open, for "Sold by" and the shops' own pages
--
-- How to use: run this once, after 009-seller-products.sql. It adds one function and changes no data.

begin;

-- Only what customers may know. The shops table itself stays closed, because it holds phone numbers.
create function public.open_shops() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'description', description) order by name), '[]')
  from public.shops where status = 'approved';
$$;

revoke all on function public.open_shops() from public, anon, authenticated;
grant execute on function public.open_shops() to anon, authenticated;

commit;
