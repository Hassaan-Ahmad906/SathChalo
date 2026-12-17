-- Metadata only: no application rows, keys, object paths or function bodies
-- leave the database. Tick functions are checked by their dedicated checks.
with app_relations as (
  select c.*,n.nspname from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname in('public','sathchalo_private') and c.relkind in('r','v')
), contracts as (
  select 'function' kind,n.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')' name,
    md5(jsonb_build_array(regexp_replace(pg_get_functiondef(p.oid),'[[:space:]]+',' ','g'),
      p.prosecdef,p.proconfig,has_function_privilege('anon',p.oid,'execute'),has_function_privilege('authenticated',p.oid,'execute'),has_function_privilege('service_role',p.oid,'execute'))::text) fingerprint
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in('public','sathchalo_private') and p.prokind='f'
    and p.proname not in('tick_call_worker','tick_push_worker','tick_evidence_retention')
  union all
  select 'relation',c.nspname||'.'||c.relname,md5(jsonb_build_array(c.relkind,c.relrowsecurity,c.relforcerowsecurity,c.reloptions,
    case when c.relkind='v' then regexp_replace(pg_get_viewdef(c.oid),'[[:space:]]+',' ','g') else null end,
    has_table_privilege('anon',c.oid,'select'),has_table_privilege('anon',c.oid,'insert'),has_table_privilege('anon',c.oid,'update'),has_table_privilege('anon',c.oid,'delete'),
    has_table_privilege('authenticated',c.oid,'select'),has_table_privilege('authenticated',c.oid,'insert'),has_table_privilege('authenticated',c.oid,'update'),has_table_privilege('authenticated',c.oid,'delete'),
    has_table_privilege('service_role',c.oid,'select'),has_table_privilege('service_role',c.oid,'insert'),has_table_privilege('service_role',c.oid,'update'),has_table_privilege('service_role',c.oid,'delete'))::text)
  from app_relations c
  union all
  select 'column',c.nspname||'.'||c.relname||'.'||a.attname,md5(jsonb_build_array(format_type(a.atttypid,a.atttypmod),a.attnotnull,
    regexp_replace(coalesce(pg_get_expr(d.adbin,d.adrelid),''),'[[:space:]]+',' ','g'),a.attidentity,a.attgenerated,
    has_column_privilege('anon',c.oid,a.attnum,'select'),has_column_privilege('authenticated',c.oid,a.attnum,'select'),has_column_privilege('service_role',c.oid,a.attnum,'select'),
    has_column_privilege('anon',c.oid,a.attnum,'insert'),has_column_privilege('anon',c.oid,a.attnum,'update'),
    has_column_privilege('authenticated',c.oid,a.attnum,'insert'),has_column_privilege('authenticated',c.oid,a.attnum,'update'),
    has_column_privilege('service_role',c.oid,a.attnum,'insert'),has_column_privilege('service_role',c.oid,a.attnum,'update'))::text)
  from app_relations c join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped
    left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum
  union all
  select 'policy',c.nspname||'.'||c.relname||'.'||p.polname,md5(jsonb_build_array(p.polpermissive,p.polcmd,
    (select array_agg(case when role_id=0 then 'public' else pg_get_userbyid(role_id)::text end order by role_id) from unnest(p.polroles) role_id),
    pg_get_expr(p.polqual,p.polrelid),pg_get_expr(p.polwithcheck,p.polrelid))::text)
  from app_relations c join pg_policy p on p.polrelid=c.oid
  union all
  select 'constraint',c.nspname||'.'||c.relname||'.'||x.conname,md5(jsonb_build_array(x.convalidated,x.condeferrable,x.condeferred,regexp_replace(pg_get_constraintdef(x.oid),'[[:space:]]+',' ','g'))::text)
  -- PostgreSQL 18 additionally catalogs NOT NULL as contype=n. Column
  -- attnotnull above compares that rule across server versions already.
  from app_relations c join pg_constraint x on x.conrelid=c.oid and x.contype<>'n'
  union all
  select 'index',c.nspname||'.'||i.relname,md5(jsonb_build_array(x.indisvalid,x.indisready,regexp_replace(pg_get_indexdef(x.indexrelid),'[[:space:]]+',' ','g'))::text)
  from app_relations c join pg_index x on x.indrelid=c.oid join pg_class i on i.oid=x.indexrelid
  union all
  select 'trigger',c.nspname||'.'||c.relname||'.'||t.tgname,md5(jsonb_build_array(t.tgenabled,pg_get_triggerdef(t.oid))::text)
  from app_relations c join pg_trigger t on t.tgrelid=c.oid and not t.tgisinternal
  union all
  select 'enum',n.nspname||'.'||t.typname,md5(jsonb_agg(e.enumlabel order by e.enumsortorder)::text)
  from pg_type t join pg_namespace n on n.oid=t.typnamespace join pg_enum e on e.enumtypid=t.oid where n.nspname='public' group by n.nspname,t.typname
)
select kind,name,fingerprint from contracts order by kind,name;
