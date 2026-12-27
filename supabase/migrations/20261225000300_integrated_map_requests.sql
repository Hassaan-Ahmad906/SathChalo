begin;
-- Automatic comparison uses two modes; retain the original5,000/month ceiling.
alter table sathchalo_private.map_route_budget drop constraint map_route_budget_requests_check;
alter table sathchalo_private.map_route_budget add constraint map_route_budget_requests_check check(requests between 0 and 40);
create or replace function public.reserve_map_route()
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
declare actor uuid:=auth.uid(); today date:=(clock_timestamp() at time zone 'UTC')::date; month_start date;
begin
 if not sathchalo_private.current_student(actor) then raise exception 'Current approval required' using errcode='42501'; end if;
 month_start:=date_trunc('month',today)::date;perform pg_advisory_xact_lock(78324012);
 if (select coalesce(sum(requests),0) from sathchalo_private.map_route_budget where month=month_start)>=5000 then return false; end if;
 insert into sathchalo_private.map_route_budget(month,user_id,day,requests) values(month_start,actor,today,1)
 on conflict(month,user_id,day) do update set requests=map_route_budget.requests+1 where map_route_budget.requests<40;
 return found;
end;
$$;
create table sathchalo_private.map_service_day(day date primary key,lookups integer not null default 0 check(lookups between 0 and 900),routes integer not null default 0 check(routes between 0 and 1800));
create table sathchalo_private.map_service_user_day(day date,user_id uuid references public.profiles(id),lookups integer not null default 0 check(lookups between 0 and 120),routes integer not null default 0 check(routes between 0 and 120),primary key(day,user_id));
create table sathchalo_private.map_service_window(id integer primary key check(id=1),minute timestamptz not null,second timestamptz not null,lookups integer not null,routes integer not null,requests integer not null);
alter table sathchalo_private.map_service_day enable row level security;
alter table sathchalo_private.map_service_user_day enable row level security;
alter table sathchalo_private.map_service_window enable row level security;
revoke all on sathchalo_private.map_service_day,sathchalo_private.map_service_user_day,sathchalo_private.map_service_window from public,anon,authenticated,service_role;
create function public.reserve_map_service(p_actor uuid,p_action text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $$
declare stamp timestamptz:=clock_timestamp(); today date:=(stamp at time zone 'UTC')::date; win sathchalo_private.map_service_window%rowtype; global_day sathchalo_private.map_service_day%rowtype; user_day sathchalo_private.map_service_user_day%rowtype; routing boolean:=p_action='route';
begin
 if not sathchalo_private.current_student(p_actor) then raise exception 'Current approval required' using errcode='42501'; end if;
 if p_action is null or p_action not in ('search','reverse','route','status') then raise exception 'Invalid map operation' using errcode='22023'; end if;
 if p_action='status' then return true;end if;
 perform pg_advisory_xact_lock(78324013);
 insert into sathchalo_private.map_service_day(day) values(today) on conflict do nothing;
 insert into sathchalo_private.map_service_user_day(day,user_id) values(today,p_actor) on conflict do nothing;
 insert into sathchalo_private.map_service_window values(1,date_trunc('minute',stamp),date_trunc('second',stamp),0,0,0) on conflict do nothing;
 select * into win from sathchalo_private.map_service_window where id=1;
 if win.minute<>date_trunc('minute',stamp) then win.minute:=date_trunc('minute',stamp);win.lookups:=0;win.routes:=0;end if;
 if win.second<>date_trunc('second',stamp) then win.second:=date_trunc('second',stamp);win.requests:=0;end if;
 select * into global_day from sathchalo_private.map_service_day where day=today;
 select * into user_day from sathchalo_private.map_service_user_day where day=today and user_id=p_actor;
 if win.requests>=4 or (routing and (win.routes>=30 or global_day.routes>=1800 or user_day.routes>=120)) or (not routing and (win.lookups>=20 or global_day.lookups>=900 or user_day.lookups>=120)) then return false;end if;
 update sathchalo_private.map_service_window set minute=win.minute,second=win.second,requests=win.requests+1,lookups=win.lookups+case when routing then 0 else 1 end,routes=win.routes+case when routing then 1 else 0 end where id=1;
 update sathchalo_private.map_service_day set lookups=lookups+case when routing then 0 else 1 end,routes=routes+case when routing then 1 else 0 end where day=today;
 update sathchalo_private.map_service_user_day set lookups=lookups+case when routing then 0 else 1 end,routes=routes+case when routing then 1 else 0 end where day=today and user_id=p_actor;
 return true;
end;
$$;
revoke all on function public.reserve_map_service(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.reserve_map_service(uuid,text) to service_role;
commit;
