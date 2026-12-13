-- BriefReady production PostgreSQL / Supabase schema foundation.
-- Apply only after configuring Supabase Auth. This schema is separate from local JSON mode.
create extension if not exists pgcrypto;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','editor','viewer')),
  created_at timestamptz not null default now(),
  unique(workspace_id,user_id)
);
create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null, role text not null check (role in ('editor','viewer')),
  token_hash text not null unique, expires_at timestamptz not null, accepted_at timestamptz,
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now()
);
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null, description text not null, language text not null default 'en' check (language in ('en','ta','hi')),
  status text not null default 'draft' check (status in ('draft','in_progress','completed')),
  review_status text not null default 'draft' check (review_status in ('draft','in_review','approved','changes_requested')),
  current_version_id uuid, created_by uuid not null references auth.users(id), updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists projects_workspace_idx on public.projects(workspace_id,updated_at desc);
create table if not exists public.project_versions (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade, version_number integer not null,
  snapshot jsonb not null, change_summary text not null default '', author_id uuid references auth.users(id), created_at timestamptz not null default now(),
  unique(project_id,version_number)
);
alter table public.projects drop constraint if exists projects_current_version_id_fkey;
alter table public.projects add constraint projects_current_version_id_fkey foreign key(current_version_id) references public.project_versions(id) deferrable initially deferred;
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade, version_id uuid references public.project_versions(id),
  category text not null, priority text not null default 'medium', question_text text not null, status text not null default 'open', created_at timestamptz not null default now()
);
create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict, answer_text text not null,
  author_id uuid references auth.users(id), created_at timestamptz not null default now()
);
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade, body text not null,
  author_id uuid references auth.users(id), created_at timestamptz not null default now()
);
create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  version_id uuid not null references public.project_versions(id) on delete restrict,
  decision text not null check (decision in ('approved','changes_requested')),
  comment text not null default '', author_id uuid not null references auth.users(id), created_at timestamptz not null default now()
);
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade, actor_id uuid references auth.users(id),
  action text not null, details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.share_links (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade, version_id uuid not null references public.project_versions(id) on delete cascade,
  token_hash text not null unique, expires_at timestamptz not null, revoked_at timestamptz,
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now()
);
create table if not exists public.assistant_threads (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade, user_id uuid not null references auth.users(id), archived_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.assistant_messages (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
  thread_id uuid not null references public.assistant_threads(id) on delete cascade,
  role text not null check (role in ('user','assistant','tool')), content text not null, tool_calls jsonb not null default '[]'::jsonb,
  token_usage integer, created_at timestamptz not null default now()
);

create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.workspace_members m where m.workspace_id=target_workspace and m.user_id=auth.uid()); $$;
create or replace function public.workspace_role(target_workspace uuid)
returns text language sql stable security definer set search_path=public
as $$ select m.role from public.workspace_members m where m.workspace_id=target_workspace and m.user_id=auth.uid() limit 1; $$;
create or replace function public.can_edit_workspace(target_workspace uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select coalesce(public.workspace_role(target_workspace) in ('owner','editor'),false); $$;

-- Every tenant-owned table has RLS; all policies scope rows to workspace membership.
do $$ declare t text; begin
  foreach t in array array['workspaces','workspace_members','invites','projects','project_versions','questions','answers','comments','approvals','activity_logs','share_links','assistant_threads','assistant_messages'] loop
    execute format('alter table public.%I enable row level security',t);
  end loop;
end $$;
create policy workspace_member_select on public.workspaces for select using (public.is_workspace_member(id));
create policy workspace_owner_update on public.workspaces for update using (public.workspace_role(id)='owner') with check (public.workspace_role(id)='owner');
create policy member_select on public.workspace_members for select using (public.is_workspace_member(workspace_id));
create policy member_owner_manage on public.workspace_members for all using (public.workspace_role(workspace_id)='owner') with check (public.workspace_role(workspace_id)='owner');
create policy invites_owner_manage on public.invites for all using (public.workspace_role(workspace_id)='owner') with check (public.workspace_role(workspace_id)='owner');
create policy projects_member_read on public.projects for select using (public.is_workspace_member(workspace_id));
create policy projects_editor_write on public.projects for all using (public.can_edit_workspace(workspace_id)) with check (public.can_edit_workspace(workspace_id));
create policy versions_member_read on public.project_versions for select using (public.is_workspace_member(workspace_id));
create policy versions_editor_write on public.project_versions for insert with check (public.can_edit_workspace(workspace_id));
create policy questions_member_read on public.questions for select using (public.is_workspace_member(workspace_id));
create policy questions_editor_write on public.questions for all using (public.can_edit_workspace(workspace_id)) with check (public.can_edit_workspace(workspace_id));
create policy answers_member_read on public.answers for select using (public.is_workspace_member(workspace_id));
create policy answers_member_add on public.answers for insert with check (public.is_workspace_member(workspace_id));
create policy comments_member_read on public.comments for select using (public.is_workspace_member(workspace_id));
create policy comments_member_add on public.comments for insert with check (public.is_workspace_member(workspace_id));
create policy approvals_member_read on public.approvals for select using (public.is_workspace_member(workspace_id));
create policy approvals_owner_add on public.approvals for insert with check (public.workspace_role(workspace_id)='owner');
create policy activity_member_read on public.activity_logs for select using (public.is_workspace_member(workspace_id));
create policy activity_member_add on public.activity_logs for insert with check (public.is_workspace_member(workspace_id));
create policy shares_member_read on public.share_links for select using (public.is_workspace_member(workspace_id));
create policy shares_editor_write on public.share_links for all using (public.can_edit_workspace(workspace_id)) with check (public.can_edit_workspace(workspace_id));
create policy threads_member_read on public.assistant_threads for select using (public.is_workspace_member(workspace_id) and user_id=auth.uid());
create policy threads_member_write on public.assistant_threads for all using (public.is_workspace_member(workspace_id) and user_id=auth.uid()) with check (public.is_workspace_member(workspace_id) and user_id=auth.uid());
create policy messages_member_read on public.assistant_messages for select using (public.is_workspace_member(workspace_id) and exists(select 1 from public.assistant_threads t where t.id=thread_id and t.user_id=auth.uid()));
create policy messages_member_write on public.assistant_messages for all using (public.is_workspace_member(workspace_id) and exists(select 1 from public.assistant_threads t where t.id=thread_id and t.user_id=auth.uid())) with check (public.is_workspace_member(workspace_id) and exists(select 1 from public.assistant_threads t where t.id=thread_id and t.user_id=auth.uid()));

-- A verified Supabase Auth user receives a personal workspace and owner membership automatically.
create or replace function public.provision_briefready_workspace()
returns trigger language plpgsql security definer set search_path=public
as $$ declare new_workspace uuid; display_name text; begin
  display_name := coalesce(nullif(new.raw_user_meta_data->>'name',''), split_part(new.email,'@',1), 'My');
  insert into public.workspaces(name,created_by) values (display_name || '''s Workspace',new.id) returning id into new_workspace;
  insert into public.workspace_members(workspace_id,user_id,role) values (new_workspace,new.id,'owner');
  return new;
end; $$;
drop trigger if exists on_auth_user_briefready_created on auth.users;
create trigger on_auth_user_briefready_created after insert on auth.users for each row execute procedure public.provision_briefready_workspace();
