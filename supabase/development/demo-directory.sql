-- DEVELOPMENT ONLY: fictional institutions for the synthetic Android pilot.
-- Apply after the migrations, never as a real university partnership claim.
begin;
insert into public.universities(slug, name, is_active) values
  ('demo-lahore', 'Demo Lahore University (fictional)', true),
  ('demo-karachi', 'Demo Karachi University (fictional)', true)
on conflict (slug) do nothing;
insert into public.campuses(university_id, slug, name, city, is_active)
select id, 'demo-main', 'Demo Main Campus',
  case slug when 'demo-lahore' then 'Lahore' else 'Karachi' end, true
from public.universities where slug in ('demo-lahore', 'demo-karachi')
on conflict (university_id, slug) do nothing;
commit;
