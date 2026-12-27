-- Security hardening after the December 2026 review.

-- ---------- Storage: stop strangers listing every file ----------
-- These policies had no bucket condition, so anyone could list all files.
-- Public buckets still serve photos by their address without a policy.
drop policy if exists "Public Read Access 39kv5g_0" on storage.objects;
drop policy if exists "Public Read Access 1vs8c42_0" on storage.objects;
drop policy if exists "Public Read Access 1jv5ld_0" on storage.objects;

-- Deleting and replacing files needs read access to the file's row.
create policy "Admins view site images"
  on storage.objects for select to authenticated
  using (bucket_id in ('blogs', 'testimonials', 'gallery') and (select public.is_admin()));

create policy "Staff view own files"
  on storage.objects for select to authenticated
  using (bucket_id = 'staff' and (select public.is_staff())
         and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------- Storage: photos only, 10 MB at most ----------
-- SVG and HTML are left out because they can carry scripts.
update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
where id in ('blogs', 'testimonials', 'gallery', 'staff');

-- ---------- Table permissions: only what the site uses ----------
-- Row level security already blocked these, but TRUNCATE ignores it.
revoke all on public.admins, public.blogs, public.contact_messages, public.donations,
  public.gallery, public.staff, public.testimonials from anon, authenticated;

grant select on public.blogs, public.gallery, public.testimonials, public.staff to anon, authenticated;
grant insert, update, delete on public.blogs, public.gallery, public.testimonials, public.staff to authenticated;
grant select on public.admins, public.donations to authenticated;
grant select, update, delete on public.contact_messages to authenticated;
-- Visitors can set these three fields only, not the date or read flag.
grant insert (name, email, message) on public.contact_messages to anon, authenticated;

-- ---------- Functions ----------
revoke execute on function public.is_staff() from anon;
revoke execute on function public.my_role() from anon;
revoke execute on function public.staff_guard_columns() from public, anon, authenticated;

-- ---------- Contact form: limit floods ----------
create or replace function public.contact_messages_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.contact_messages
      where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.contact_messages
         where created_at > now() - interval '1 hour') >= 100 then
    raise exception 'Too many messages. Please try again later.';
  end if;
  return new;
end;
$$;

revoke execute on function public.contact_messages_limit() from public, anon, authenticated;

create index if not exists contact_messages_created_at_idx on public.contact_messages (created_at);

drop trigger if exists contact_messages_limit on public.contact_messages;
create trigger contact_messages_limit
  before insert on public.contact_messages
  for each row execute function public.contact_messages_limit();
