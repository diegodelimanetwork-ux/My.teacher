-- Execute para verificar se tudo necessário existe:
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('rooms','room_messages');

select policyname, tablename, cmd
from pg_policies
where schemaname = 'public'
  and tablename in ('rooms','room_messages')
order by tablename, policyname;

select schemaname, tablename
from pg_publication_tables
where pubname = 'supabase_realtime'
  and tablename in ('rooms','room_messages');
