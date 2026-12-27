-- Reviewed 28 December official-campus supplement. Additive only; no role/profile/approval updates.
begin;
create temporary table reviewed_campuses(id uuid,university_id uuid,slug text,name text,city text,is_active boolean) on commit drop;
insert into reviewed_campuses values
('c120b756-43af-5263-bd0e-3afc03c9efc6'::uuid,'d9396032-4a31-5f8b-9dad-1694f321d814'::uuid,'allama-iqbal-lahore','Allama Iqbal (Old Campus)','Lahore',true),
('4116e74d-69d8-50e7-ba02-966998281e22'::uuid,'d9396032-4a31-5f8b-9dad-1694f321d814'::uuid,'quaid-e-azam-lahore','Quaid-e-Azam (New Campus)','Lahore',true),
('a3471aa5-f051-5809-bca1-e583ecd3966e'::uuid,'d9396032-4a31-5f8b-9dad-1694f321d814'::uuid,'pothohar-gujar-khan','Pothohar campus','Gujar Khan',false),
('4e5ff069-e97c-5cc9-8425-d5a452949e06'::uuid,'d9396032-4a31-5f8b-9dad-1694f321d814'::uuid,'sir-syed-khanspur','Sir Syed Khanspur field facility','Khanspur',false),
('38a24765-f3a7-5db1-8973-1ad4e2316a29'::uuid,'d745c183-1d7c-5d58-aaf3-9be1ca14f6d3'::uuid,'ceme-rawalpindi','College of Electrical & Mechanical Engineering (CEME)','Rawalpindi',true),
('10478d07-8783-53f2-9f50-2709462c54de'::uuid,'d745c183-1d7c-5d58-aaf3-9be1ca14f6d3'::uuid,'mcs-rawalpindi','Military College of Signals (MCS)','Rawalpindi',true),
('a45a6e62-e0bd-50fa-96ed-7c730a6683cb'::uuid,'d745c183-1d7c-5d58-aaf3-9be1ca14f6d3'::uuid,'pnec-karachi','Pakistan Navy Engineering College (PNEC)','Karachi',true),
('12a22f6a-8574-5d22-a092-ed37ed44f677'::uuid,'d745c183-1d7c-5d58-aaf3-9be1ca14f6d3'::uuid,'mce-risalpur','Military College of Engineering (MCE)','Risalpur',true),
('7b70e63c-db69-5ee8-bd30-516a4846b095'::uuid,'d745c183-1d7c-5d58-aaf3-9be1ca14f6d3'::uuid,'cae-risalpur','College of Aeronautical Engineering (CAE)','Risalpur',true),
('0bbbf94f-d136-5f9a-8f55-1b149586942b'::uuid,'aa43be56-1fa9-5f47-a9c3-880b0185ff25'::uuid,'karachi-city-site','Karachi City Campus','Karachi',true);
do $$ begin
if exists(select 1 from reviewed_campuses e left join public.universities u on u.id=e.university_id where u.id is null or not u.is_active) then raise exception 'Reviewed parent unavailable'; end if;
if exists(select 1 from reviewed_campuses e join public.campuses c on c.id=e.id where row(c.university_id,c.slug,c.name,c.city,c.is_active) is distinct from row(e.university_id,e.slug,e.name,e.city,e.is_active)) then raise exception 'Existing campus differs; review required'; end if;
end $$;
insert into public.campuses(id,university_id,slug,name,city,is_active) select * from reviewed_campuses on conflict(id) do nothing;
commit;
