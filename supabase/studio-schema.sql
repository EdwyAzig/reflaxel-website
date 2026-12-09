-- Bootstrap for a NEW Studio installation. Review in a development Supabase project first.
-- Not applied automatically. No service key is required by the browser.
begin;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.studio_workspaces (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 100),
  revision integer not null default 1 check (revision > 0),
  snapshot jsonb not null,
  updated_at timestamptz not null default now(),
  constraint studio_snapshot_shape check ((
    snapshot->>'version' = '1'
    and jsonb_typeof(snapshot->'brands') = 'array'
    and jsonb_array_length(snapshot->'brands') = 1
    and snapshot->'brands'->0->>'id' = id::text
    and snapshot->>'activeBrandId' = id::text
    and jsonb_typeof(snapshot->'assets') = 'array'
    and jsonb_typeof(snapshot->'projects') = 'array'
    and octet_length(snapshot::text) <= 15728640
  ) is true)
);
create index studio_workspace_owner_idx on public.studio_workspaces(owner_id);
create table public.studio_members (
  workspace_id uuid not null references public.studio_workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('editor','reviewer')),
  primary key (workspace_id, user_id)
);
create index studio_member_user_idx on public.studio_members(user_id, workspace_id);
create table public.studio_reviews (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.studio_workspaces(id) on delete cascade,
  project_id text not null check (length(project_id) between 1 and 100),
  revision integer not null check (revision > 0),
  actor_id uuid not null default auth.uid() references auth.users(id),
  decision text not null check (decision in ('approved','changes')),
  note text not null check (length(note) between 5 and 4000),
  created_at timestamptz not null default now()
);
create index studio_review_workspace_idx on public.studio_reviews(workspace_id, revision, created_at desc);
create index studio_review_actor_idx on public.studio_reviews(actor_id);

-- Internal indexed membership lookup avoids recursive RLS. Identity is always read from Auth.
create function private.studio_role(workspace_key text) returns text
language sql stable security definer set search_path = '' as $$
  select case when w.owner_id = (select auth.uid()) then 'owner' else m.role end
  from public.studio_workspaces w
  left join public.studio_members m on m.workspace_id = w.id and m.user_id = (select auth.uid())
  where (select auth.uid()) is not null
    and w.id = case when workspace_key ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then workspace_key::uuid else null end
    and (w.owner_id = (select auth.uid()) or m.user_id is not null)
$$;
revoke all on function private.studio_role(text) from public, anon;
grant execute on function private.studio_role(text) to authenticated;

create function private.studio_guard_workspace() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'INSERT' and new.revision <> 1 then raise exception 'Initial revision must be 1'; end if;
  if tg_op = 'UPDATE' and (new.id <> old.id or new.owner_id <> old.owner_id or new.revision <> old.revision + 1) then
    raise exception 'Owner and workspace ID are immutable; increment revision by one';
  end if;
  if exists (select 1 from jsonb_array_elements(new.snapshot->'projects') p where p->>'brandId' is distinct from new.id::text)
    or exists (select 1 from jsonb_array_elements(new.snapshot->'assets') a where a->>'brandId' is distinct from new.id::text) then
    raise exception 'Cross-workspace documents are not allowed';
  end if;
  new.updated_at := now(); return new;
end $$;
revoke all on function private.studio_guard_workspace() from public, anon, authenticated;
create trigger studio_guard_workspace before insert or update on public.studio_workspaces for each row execute function private.studio_guard_workspace();

alter table public.studio_workspaces enable row level security;
alter table public.studio_members enable row level security;
alter table public.studio_reviews enable row level security;
revoke all on public.studio_workspaces, public.studio_members, public.studio_reviews from anon, authenticated;
grant select, insert, update, delete on public.studio_workspaces, public.studio_members to authenticated;
grant select on public.studio_reviews to authenticated;
grant insert (workspace_id, project_id, revision, actor_id, decision, note) on public.studio_reviews to authenticated;

create policy studio_workspace_read on public.studio_workspaces for select to authenticated using (private.studio_role(id::text) is not null);
create policy studio_workspace_create on public.studio_workspaces for insert to authenticated with check (owner_id = (select auth.uid()));
create policy studio_workspace_edit on public.studio_workspaces for update to authenticated
  using (private.studio_role(id::text) in ('owner','editor')) with check (private.studio_role(id::text) in ('owner','editor'));
create policy studio_workspace_delete on public.studio_workspaces for delete to authenticated using (owner_id = (select auth.uid()));
create policy studio_member_read on public.studio_members for select to authenticated using (user_id = (select auth.uid()) or private.studio_role(workspace_id::text) = 'owner');
create policy studio_member_create on public.studio_members for insert to authenticated with check (private.studio_role(workspace_id::text) = 'owner');
create policy studio_member_edit on public.studio_members for update to authenticated using (private.studio_role(workspace_id::text) = 'owner') with check (private.studio_role(workspace_id::text) = 'owner');
create policy studio_member_delete on public.studio_members for delete to authenticated using (private.studio_role(workspace_id::text) = 'owner');
create policy studio_review_read on public.studio_reviews for select to authenticated using (private.studio_role(workspace_id::text) is not null);
create policy studio_review_create on public.studio_reviews for insert to authenticated with check (
  actor_id = (select auth.uid()) and private.studio_role(workspace_id::text) in ('owner','reviewer')
  and exists (select 1 from public.studio_workspaces w where w.id = workspace_id and w.revision = studio_reviews.revision
    and w.snapshot->'projects' @> jsonb_build_array(jsonb_build_object('id', project_id)))
);
-- Reviews are append-only for API users, including the workspace owner.
revoke update, delete on public.studio_reviews from authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio-assets', 'studio-assets', false, 12582912, array['image/png','image/jpeg','image/webp','font/woff2','font/ttf','font/otf']);
create policy studio_asset_read on storage.objects for select to authenticated using (bucket_id = 'studio-assets' and private.studio_role((storage.foldername(name))[1]) is not null);
create policy studio_asset_create on storage.objects for insert to authenticated with check (
  bucket_id = 'studio-assets' and private.studio_role((storage.foldername(name))[1]) in ('owner','editor')
  and name ~ '^[0-9a-f-]{36}/[0-9a-f]{64}\.(png|jpeg|webp|woff2|ttf|otf)$'
);
-- Immutable assets: no UPDATE/upsert or delete policy. Workspace cleanup is a server-side maintenance task.
commit;
