-- Product photos bucket. Run after 0001_init.sql (SQL Editor → paste → Run).
-- Anyone can view photos (they are on the public site); only ops/admin staff can upload or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "product photos staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and public.is_staff(array['ops']::public.staff_role[]));
create policy "product photos staff update" on storage.objects for update to authenticated
  using (bucket_id = 'products' and public.is_staff(array['ops']::public.staff_role[]));
create policy "product photos staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'products' and public.is_staff(array['ops']::public.staff_role[]));
