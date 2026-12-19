-- Bucket privado para fotos, áudios e vídeos. Cada usuário só acessa a pasta com o próprio id:
--   midia/<user_id>/produtos/<arquivo>.jpg
-- Limite por arquivo e tipos aceitos validados pelo próprio Storage.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('midia', 'midia', false, 52428800,
        array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'audio/mpeg', 'audio/wav', 'audio/ogg'])
on conflict (id) do nothing;

create policy midia_ler on storage.objects for select to authenticated
  using (bucket_id = 'midia' and (storage.foldername(name))[1] = auth.uid()::text);
create policy midia_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'midia' and (storage.foldername(name))[1] = auth.uid()::text);
create policy midia_atualizar on storage.objects for update to authenticated
  using (bucket_id = 'midia' and (storage.foldername(name))[1] = auth.uid()::text);
create policy midia_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'midia' and (storage.foldername(name))[1] = auth.uid()::text);
