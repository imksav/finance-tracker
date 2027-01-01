-- Read-only metadata for Finance Tracker. No application table rows are queried.
WITH objects AS (
  SELECT 'relation' AS kind, c.oid::regclass::text AS object_name,
    jsonb_build_object('kind', c.relkind, 'owner', pg_get_userbyid(c.relowner),
      'rls', c.relrowsecurity, 'force_rls', c.relforcerowsecurity, 'grants', c.relacl,
      'view', CASE WHEN c.relkind IN ('v','m') THEN pg_get_viewdef(c.oid, true) END,
      'columns', (SELECT jsonb_agg(jsonb_build_object('name', a.attname,
        'type', format_type(a.atttypid, a.atttypmod), 'required', a.attnotnull,
        'default', pg_get_expr(d.adbin,d.adrelid), 'identity', a.attidentity,
        'generated', a.attgenerated, 'grants', a.attacl) ORDER BY a.attnum)
        FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
        WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
      'constraints', (SELECT jsonb_agg(pg_get_constraintdef(k.oid)) FROM pg_constraint k WHERE k.conrelid=c.oid),
      'indexes', (SELECT jsonb_agg(pg_get_indexdef(i.indexrelid)) FROM pg_index i WHERE i.indrelid=c.oid)
    ) AS details
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')
  UNION ALL
  SELECT 'policy', format('%I.%I.%I',schemaname,tablename,policyname), to_jsonb(p)
  FROM pg_policies p WHERE schemaname IN ('public','auth','storage')
  UNION ALL
  SELECT 'function', p.oid::regprocedure::text,
    jsonb_build_object('sql',pg_get_functiondef(p.oid),'owner',pg_get_userbyid(p.proowner),'grants',p.proacl)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public' AND p.prokind IN ('f','p')
  UNION ALL
  SELECT 'trigger', t.tgrelid::regclass::text || '.' || t.tgname,
    jsonb_build_object('sql',pg_get_triggerdef(t.oid),'enabled',t.tgenabled)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname IN ('public','auth','storage')
  UNION ALL
  SELECT 'schema', nspname, jsonb_build_object('grants',nspacl)
  FROM pg_namespace WHERE nspname='public'
)
SELECT kind, object_name, details FROM objects ORDER BY kind, object_name;
