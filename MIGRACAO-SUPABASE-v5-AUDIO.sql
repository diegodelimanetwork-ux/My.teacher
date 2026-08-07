-- my.teacher Unified v5 — execute UMA VEZ no SQL Editor do Supabase
-- Adiciona suporte a áudio privado nas Conversation Rooms.

alter table public.room_messages
  add column if not exists audio_path text;

-- Bucket privado para gravações de voz (até 10 MB por arquivo)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-audio',
  'chat-audio',
  false,
  10485760,
  array['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/x-m4a']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Usuários autenticados/anônimos autenticados pelo Supabase podem ouvir áudios das salas.
drop policy if exists "chat audio read authenticated" on storage.objects;
create policy "chat audio read authenticated"
on storage.objects for select
to authenticated
using (bucket_id = 'chat-audio');

-- Cada usuário só pode enviar arquivos dentro da própria pasta (auth.uid()).
drop policy if exists "chat audio upload own folder" on storage.objects;
create policy "chat audio upload own folder"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'chat-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Permite apagar apenas os próprios arquivos, caso a limpeza seja adicionada depois.
drop policy if exists "chat audio delete own folder" on storage.objects;
create policy "chat audio delete own folder"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'chat-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
);
