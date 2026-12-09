-- Read-only readiness query. Run after studio-schema.sql in the target project.
select c.relname, c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('studio_workspaces','studio_members','studio_reviews');
select tablename, policyname, cmd, roles from pg_policies
where (schemaname = 'public' and tablename like 'studio_%') or (schemaname = 'storage' and policyname like 'studio_%');
select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'studio-assets';
select has_table_privilege('anon', 'public.studio_workspaces', 'select') as anon_can_read,
       has_table_privilege('authenticated', 'public.studio_reviews', 'update') as reviews_editable,
       has_function_privilege('anon', 'private.studio_role(text)', 'execute') as anon_can_call_helper;
-- Expected: 3 RLS-enabled tables; private bucket; all booleans in the final query false.
