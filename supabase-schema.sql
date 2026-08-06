create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(), academy text not null,
  name text not null check (char_length(name) between 1 and 60),
  level text not null default 'all', capacity integer not null default 4 check (capacity in (2,4,8)),
  english_only boolean not null default false, host_id uuid not null, host_name text not null,
  created_at timestamptz not null default now(), expires_at timestamptz not null, closed boolean not null default false
);
create table if not exists public.room_messages (
  id uuid primary key default gen_random_uuid(), room_id uuid not null references public.rooms(id) on delete cascade,
  author_id uuid not null, author_name text not null, body text not null check (char_length(body) between 1 and 240),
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
do $$ begin
 alter publication supabase_realtime add table public.rooms;
exception when duplicate_object then null; end $$;
do $$ begin
 alter publication supabase_realtime add table public.room_messages;
exception when duplicate_object then null; end $$;
