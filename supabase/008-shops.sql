-- Lets a signed-in person ask to open a shop, and admins approve, refuse or suspend it
--
-- How to use: run this once, after 007-find-products.sql.
-- Everything happens together: if any line fails, nothing is changed. No product, order or account is touched.

begin;

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  -- One shop for each account
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  name text not null check (length(name) between 3 and 40 and name = trim(name) and position('@' in name) = 0),
  description text not null check (length(trim(description)) between 1 and 500),
  -- A Nepali mobile number. Only the owner and admins can read this table
  phone text not null check (phone ~ '^9[78][0-9]{8}$'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'refused', 'suspended')),
  -- Why it was refused or suspended, shown to the owner
  reason text not null default '' check (length(reason) <= 300),
  -- Goes up with every change by the owner, so an admin can't approve details they haven't seen
  version integer not null default 1,
  created_at timestamptz not null default now()
);

-- "Everest Tech" and "everest tech" count as the same name
create unique index shops_name_once on public.shops (lower(name));

alter table public.shops enable row level security;

create policy "Owners read their own shop" on public.shops
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Admins read every shop" on public.shops
  for select to authenticated using ((select private.is_admin()));

-- Nobody can write to the table directly: the functions below do it
revoke all on public.shops from anon, authenticated;
grant select on public.shops to authenticated;
grant select, insert, update, delete on public.shops to service_role;

-- Asks for a new shop, or changes the details of the one the person has.
-- An approved shop keeps its name, so nobody can take a trusted name after being approved.
create function public.save_shop(shop_name text, about text, mobile text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  clean text := trim(regexp_replace(shop_name, '\s+', ' ', 'g'));
  mine public.shops;
begin
  if me is null then raise exception 'signed_out' using errcode = '42501'; end if;
  select * into mine from public.shops where owner_id = me for update;
  if not found then
    insert into public.shops (owner_id, name, description, phone) values (me, clean, trim(about), mobile);
    return;
  end if;
  if mine.status = 'suspended' then raise exception 'suspended'; end if;
  if mine.status = 'approved' and clean <> mine.name then raise exception 'name_locked'; end if;
  update public.shops
    set name = clean, description = trim(about), phone = mobile, version = version + 1, reason = '',
        -- A refused shop goes back in the queue
        status = case when mine.status = 'approved' then 'approved' else 'pending' end
    where id = mine.id;
end;
$$;

-- Admins only. Refuses with 'changed' if the owner has changed the details since the admin loaded them.
create function public.decide_shop(shop uuid, seen_version integer, decision text, why text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  s public.shops;
begin
  if not (select private.is_admin()) then raise exception 'not_admin' using errcode = '42501'; end if;
  select * into s from public.shops where id = shop for update;
  if not found or s.version is distinct from seen_version then raise exception 'changed'; end if;
  if ((s.status = 'pending' and decision in ('approved', 'refused'))
       or (s.status = 'approved' and decision = 'suspended')
       or (s.status = 'suspended' and decision = 'approved')) is not true then raise exception 'changed'; end if;
  if decision <> 'approved' and trim(coalesce(why, '')) = '' then raise exception 'reason_needed'; end if;
  update public.shops set status = decision, reason = case when decision = 'approved' then '' else trim(why) end where id = shop;
end;
$$;

-- Supabase would otherwise let any visitor try these
revoke all on function public.save_shop(text, text, text) from public, anon, authenticated;
revoke all on function public.decide_shop(uuid, integer, text, text) from public, anon, authenticated;
grant execute on function public.save_shop(text, text, text) to authenticated;
grant execute on function public.decide_shop(uuid, integer, text, text) to authenticated;

commit;
