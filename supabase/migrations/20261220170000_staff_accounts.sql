-- Staff accounts for the Rhema Foundation site.
-- * public.staff: one row per staff member (login + public profile page)
-- * public.is_staff(), public.my_role() helpers
-- * Staff may: edit their own profile, write/edit/delete their own blog posts,
--   add/delete their own gallery photos, upload to the site image buckets.
-- * Donations, contact messages, testimonials and the staff list stay admin-only.
-- Staff rows are created by the invite-staff edge function (service role) or by an admin.

-- ---------- Staff table ----------
create table if not exists public.staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  full_name  text not null check (char_length(full_name) between 1 and 120),
  role_title text not null default '' check (char_length(role_title) <= 120),
  bio        text not null default '' check (char_length(bio) <= 2000),
  photo_url  text not null default '' check (char_length(photo_url) <= 500),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.staff enable row level security;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff where user_id = (select auth.uid()) and active
  );
$$;

-- 'admin', 'staff' or null. Used by the login page to pick a dashboard.
create or replace function public.my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.admins where user_id = (select auth.uid())) then 'admin'
    when exists (select 1 from public.staff where user_id = (select auth.uid()) and active) then 'staff'
  end;
$$;

revoke all on function public.is_staff() from public;
revoke all on function public.my_role() from public;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.my_role() to authenticated;

-- Public can see active staff profiles; staff see their own row even if turned off.
create policy "Anyone can view active staff"
  on public.staff for select to anon
  using (active);

create policy "Signed-in users view active staff, own row, or all if admin"
  on public.staff for select to authenticated
  using (active or user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Staff edit own profile, admins edit all"
  on public.staff for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()))
  with check (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Admins add staff"
  on public.staff for insert to authenticated
  with check ((select public.is_admin()));

create policy "Admins remove staff"
  on public.staff for delete to authenticated
  using ((select public.is_admin()));

-- Staff may not change their own link, account or active flag.
create or replace function public.staff_guard_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Only browser requests (anon/authenticated) are limited; service role and SQL editor are not.
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if not public.is_admin() then
    if new.user_id is distinct from old.user_id
       or new.slug is distinct from old.slug
       or new.active is distinct from old.active
       or new.created_at is distinct from old.created_at then
      raise exception 'Only an admin can change that field';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists staff_guard_columns on public.staff;
create trigger staff_guard_columns
  before update on public.staff
  for each row execute function public.staff_guard_columns();

grant select on public.staff to anon, authenticated;
grant insert, update, delete on public.staff to authenticated;
grant all on public.staff to service_role;

-- ---------- Blogs: authored by staff ----------
alter table public.blogs
  add column if not exists author_id uuid references auth.users (id) on delete set null default auth.uid();

create index if not exists blogs_author_id_idx on public.blogs (author_id);

create policy "Staff insert own blogs"
  on public.blogs for insert to authenticated
  with check ((select public.is_staff()) and author_id = (select auth.uid()));

create policy "Staff update own blogs"
  on public.blogs for update to authenticated
  using ((select public.is_staff()) and author_id = (select auth.uid()))
  with check ((select public.is_staff()) and author_id = (select auth.uid()));

create policy "Staff delete own blogs"
  on public.blogs for delete to authenticated
  using ((select public.is_staff()) and author_id = (select auth.uid()));

-- ---------- Gallery: photos added by staff ----------
alter table public.gallery
  add column if not exists uploaded_by uuid references auth.users (id) on delete set null default auth.uid();

create index if not exists gallery_uploaded_by_idx on public.gallery (uploaded_by);

create policy "Staff insert own gallery photos"
  on public.gallery for insert to authenticated
  with check ((select public.is_staff()) and uploaded_by = (select auth.uid()));

create policy "Staff delete own gallery photos"
  on public.gallery for delete to authenticated
  using ((select public.is_staff()) and uploaded_by = (select auth.uid()));

-- ---------- Storage ----------
insert into storage.buckets (id, name, public)
values ('staff', 'staff', true)
on conflict (id) do nothing;

create policy "Admins manage staff photos"
  on storage.objects for all to authenticated
  using (bucket_id = 'staff' and (select public.is_admin()))
  with check (bucket_id = 'staff' and (select public.is_admin()));

create policy "Staff upload site images"
  on storage.objects for insert to authenticated
  with check (bucket_id in ('blogs', 'gallery', 'staff') and (select public.is_staff()));

create policy "Staff delete own images"
  on storage.objects for delete to authenticated
  using (bucket_id in ('blogs', 'gallery', 'staff') and (select public.is_staff())
         and owner_id = (select auth.uid())::text);
