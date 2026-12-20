-- Felix chose "own profile only" for staff: remove staff write access to blogs,
-- gallery and the blogs/gallery storage buckets. Staff keep editing their own
-- row in public.staff and uploading their profile photo to the staff bucket.
-- blogs.author_id and gallery.uploaded_by stay as harmless metadata.

drop policy if exists "Staff insert own blogs" on public.blogs;
drop policy if exists "Staff update own blogs" on public.blogs;
drop policy if exists "Staff delete own blogs" on public.blogs;
drop policy if exists "Staff insert own gallery photos" on public.gallery;
drop policy if exists "Staff delete own gallery photos" on public.gallery;

drop policy if exists "Staff upload site images" on storage.objects;
drop policy if exists "Staff delete own images" on storage.objects;

create policy "Staff upload own profile photo"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'staff' and (select public.is_staff())
              and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Staff delete own profile photo"
  on storage.objects for delete to authenticated
  using (bucket_id = 'staff' and (select public.is_staff())
         and owner_id = (select auth.uid())::text);
