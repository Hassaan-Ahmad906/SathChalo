-- Isolated test stand-ins only. Supabase supplies these managed objects.
create schema realtime;
create table realtime.messages (
  id bigint generated always as identity primary key,topic text not null,
  extension text not null default 'broadcast',private boolean not null default true,
  payload jsonb not null,event text not null
);
alter table realtime.messages enable row level security;
grant usage on schema realtime to anon,authenticated,service_role;
grant select,insert on realtime.messages to authenticated;
create function realtime.topic() returns text language sql stable as $$
  select current_setting('realtime.topic',true);
$$;
create function realtime.send(payload jsonb,event text,topic text,private boolean default true)
returns void language sql security definer set search_path=pg_catalog as $$
  insert into realtime.messages(payload,event,topic,private) values(payload,event,topic,private);
$$;
revoke all on function realtime.send(jsonb,text,text,boolean) from public,anon,authenticated,service_role;
