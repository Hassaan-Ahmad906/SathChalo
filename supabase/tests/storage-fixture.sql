-- Minimal local stand-in for Supabase Storage tables and a permissive policy.
create schema storage;
create table storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table storage.objects (
  bucket_id text not null references storage.buckets(id),
  name text not null,
  metadata jsonb,
  primary key (bucket_id, name)
);
grant usage on schema storage to anon, authenticated, service_role;
grant all on storage.buckets, storage.objects to anon, authenticated, service_role;
alter table storage.buckets enable row level security;
alter table storage.objects enable row level security;
create policy test_permissive_buckets on storage.buckets for all using (true) with check (true);
create policy test_permissive_objects on storage.objects for all using (true) with check (true);
