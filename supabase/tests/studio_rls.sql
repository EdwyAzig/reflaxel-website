-- Run with Supabase CLI `supabase test db` against a disposable development database.
-- The transaction rolls back every fixture. This file does not send invitations or emails.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(16);
insert into auth.users(id, email) values
 ('10000000-0000-4000-8000-000000000001','studio-owner-a@example.invalid'),
 ('10000000-0000-4000-8000-000000000002','studio-owner-b@example.invalid'),
 ('10000000-0000-4000-8000-000000000003','studio-reviewer@example.invalid'),
 ('10000000-0000-4000-8000-000000000004','studio-editor@example.invalid');
insert into studio_workspaces(id,owner_id,name,snapshot) select id, owner_id, name,
 jsonb_build_object('version',1,'activeBrandId',id,'brands',jsonb_build_array(jsonb_build_object('id',id)),'assets','[]'::jsonb,'projects',jsonb_build_array(jsonb_build_object('id','project-a','brandId',id)))
 from (values ('20000000-0000-4000-8000-000000000001'::uuid,'10000000-0000-4000-8000-000000000001'::uuid,'Client A'),
 ('20000000-0000-4000-8000-000000000002'::uuid,'10000000-0000-4000-8000-000000000002'::uuid,'Client B')) fixture(id,owner_id,name);
insert into studio_members(workspace_id,user_id,role) values
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003','reviewer'),
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000004','editor');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
select is((select count(*)::integer from studio_workspaces),1,'Reviewer sees only their client');
update studio_workspaces set name='Blocked',revision=2;
select is((select name from studio_workspaces),'Client A','Reviewer cannot update a workspace');
select throws_ok($$insert into studio_members values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003','editor')$$,'42501',null,'Reviewer cannot promote themselves');
select lives_ok($$insert into studio_reviews(workspace_id,project_id,revision,actor_id,decision,note) values ('20000000-0000-4000-8000-000000000001','project-a',1,'10000000-0000-4000-8000-000000000003','approved','Approved in test')$$,'Reviewer can review the current version');
select throws_ok($$insert into studio_reviews(workspace_id,project_id,revision,actor_id,decision,note) values ('20000000-0000-4000-8000-000000000001','project-a',1,'10000000-0000-4000-8000-000000000001','approved','Spoofed actor')$$,'42501',null,'Actor identity cannot be spoofed');
select throws_ok($$insert into studio_reviews(workspace_id,project_id,revision,actor_id,decision,note) values ('20000000-0000-4000-8000-000000000001','missing',1,'10000000-0000-4000-8000-000000000003','approved','Missing project')$$,'42501',null,'Review requires an existing project');
select throws_ok($$update studio_reviews set note='Tampered'$$,'42501',null,'Review history cannot be changed');
select throws_ok($$insert into studio_reviews(workspace_id,project_id,revision,actor_id,decision,note,created_at) values ('20000000-0000-4000-8000-000000000001','project-a',1,'10000000-0000-4000-8000-000000000003','approved','Spoofed time','2000-01-01')$$,'42501',null,'Review timestamp cannot be supplied by the client');
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
select lives_ok($$update studio_workspaces set name='Edited',revision=2 where id='20000000-0000-4000-8000-000000000001'$$,'Editor can update their workspace');
select throws_ok($$update studio_workspaces set owner_id='10000000-0000-4000-8000-000000000004',revision=3 where id='20000000-0000-4000-8000-000000000001'$$,'P0001',null,'Editor cannot take ownership');
select throws_ok($$insert into studio_members values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000004','reviewer')$$,'42501',null,'Editor cannot assign access');
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
select throws_ok($$insert into studio_reviews(workspace_id,project_id,revision,actor_id,decision,note) values ('20000000-0000-4000-8000-000000000001','project-a',1,'10000000-0000-4000-8000-000000000003','approved','Stale revision')$$,'42501',null,'Old versions cannot receive new approval');
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select is((select count(*)::integer from studio_reviews),0,'Other clients cannot read review history');
select is((select count(*)::integer from studio_workspaces where id='20000000-0000-4000-8000-000000000001'),0,'Other owners cannot read Client A');
reset role;
select ok(not (select public from storage.buckets where id='studio-assets'),'Asset bucket is private');
set local role anon;
select throws_ok($$select * from public.studio_workspaces$$,'42501',null,'Anonymous callers cannot read Studio workspaces');
reset role;
select * from finish();
rollback;
