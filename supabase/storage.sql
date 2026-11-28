-- Whereabouts – picture storage for "Notify team" (run once in Supabase SQL Editor; safe to re-run).
--
-- Why: Outlook can only attach a file to a new email draft from a web address.
-- So the add-in uploads the (shrunk) picture here first and hands Outlook its link.
--
-- Bucket "notify-pictures":
--   - public READ by link (needed so Outlook/Exchange can fetch it; links are random and unguessable)
--   - only signed-in users can UPLOAD, and only into their own folder (<user id>/...)
--   - JPEG/PNG only, max 3 MB

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('notify-pictures', 'notify-pictures', true, 3145728, array['image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "upload own notify pictures" on storage.objects;
create policy "upload own notify pictures"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'notify-pictures' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "delete own notify pictures" on storage.objects;
create policy "delete own notify pictures"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'notify-pictures' and (storage.foldername(name))[1] = auth.uid()::text);
