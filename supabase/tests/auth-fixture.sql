-- Isolated PostgreSQL test harness only. Never apply this file to Supabase.
-- Production Supabase supplies auth.users, auth.uid() and these API roles.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create role supabase_auth_admin nologin;
create schema auth;
create table auth.users (id uuid primary key, email text not null unique);
create table auth.identities (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id), provider text not null, identity_data jsonb not null);
grant usage on schema auth to supabase_auth_admin;
grant select on auth.users, auth.identities to supabase_auth_admin;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
-- Simulate Supabase's possible default grants, proving the migration revokes them.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
