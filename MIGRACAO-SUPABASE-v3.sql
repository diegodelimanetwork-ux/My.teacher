-- my.teacher Unified v3 — execute uma vez no SQL Editor
alter table if exists public.rooms add column if not exists closed boolean not null default false;

create table if not exists public.room_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  author_id uuid not null,
  author_name text not null,
  body text not null check (char_length(body) between 1 and 240),
  created_at timestamptz not null default now()
);

alter table public.rooms enable row level security;
alter table public.room_messages enable row level security;

drop policy if exists "rooms readable" on public.rooms;
create policy "rooms readable" on public.rooms for select to authenticated using (true);
drop policy if exists "rooms insert own" on public.rooms;
create policy "rooms insert own" on public.rooms for insert to authenticated with check (auth.uid() = host_id);
drop policy if exists "rooms update own" on public.rooms;
create policy "rooms update own" on public.rooms for update to authenticated using (auth.uid() = host_id) with check (auth.uid() = host_id);

drop policy if exists "messages readable" on public.room_messages;
create policy "messages readable" on public.room_messages for select to authenticated using (true);
drop policy if exists "messages insert own" on public.room_messages;
create policy "messages insert own" on public.room_messages for insert to authenticated with check (auth.uid() = author_id);
drop policy if exists "messages delete host or author" on public.room_messages;
create policy "messages delete host or author" on public.room_messages for delete to authenticated using (
 auth.uid() = author_id or exists (select 1 from public.rooms r where r.id = room_id and r.host_id = auth.uid())
);

-- community_state já existe no seu projeto; garante políticas para usuários autenticados/anônimos
alter table if exists public.community_state enable row level security;
drop policy if exists "authenticated users read community" on public.community_state;
create policy "authenticated users read community" on public.community_state for select to authenticated using (true);
drop policy if exists "authenticated users insert community" on public.community_state;
create policy "authenticated users insert community" on public.community_state for insert to authenticated with check (true);
drop policy if exists "authenticated users update community" on public.community_state;
create policy "authenticated users update community" on public.community_state for update to authenticated using (true) with check (true);

do $$ begin
 if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='rooms') then
  alter publication supabase_realtime add table public.rooms;
 end if;
 if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='room_messages') then
  alter publication supabase_realtime add table public.room_messages;
 end if;
 if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='community_state') then
  alter publication supabase_realtime add table public.community_state;
 end if;
end $$;
