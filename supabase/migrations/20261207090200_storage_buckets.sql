-- Supabase Storage foundation.
--
-- Buckets are private by default. Object policies are intentionally minimal:
-- only a user's own avatar folder is accessible today. Student documents and
-- learning resources stay closed until their access rules are designed and
-- tested. The service role can still manage all buckets for admin jobs.

insert into storage.buckets (id, name, public, file_size_limit)
values
  ('avatars', 'avatars', false, 5242880),
  ('school-assets', 'school-assets', false, 10485760),
  ('student-documents', 'student-documents', false, 26214400),
  ('learning-resources', 'learning-resources', false, 26214400)
on conflict (id) do nothing;

create policy "avatars_select_own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_update_own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
