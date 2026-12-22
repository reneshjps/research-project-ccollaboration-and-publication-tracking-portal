-- ResearchHub Phase 2 / 002: authorization helpers and Row Level Security.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and account_status = 'active'
      and approval_status in ('approved', 'not_required')
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and account_status = 'active'
      and (role <> 'faculty' or approval_status = 'approved')
  );
$$;

create or replace function public.can_access_project(project_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_active_user() and (
    public.is_admin()
    or exists (select 1 from public.research_projects p where p.id = project_uuid and p.owner_id = auth.uid())
    or exists (select 1 from public.project_members pm where pm.project_id = project_uuid and pm.user_id = auth.uid() and pm.membership_status = 'active')
    or exists (select 1 from public.research_projects p where p.id = project_uuid and p.visibility = 'public' and p.status = 'active')
  );
$$;

create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() and (
    new.email is distinct from old.email or
    new.role is distinct from old.role or
    new.account_status is distinct from old.account_status or
    new.approval_status is distinct from old.approval_status
  ) then
    raise exception 'Protected profile fields can only be changed by an administrator';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_fields on public.profiles;
create trigger profiles_protect_fields before update on public.profiles for each row execute function public.protect_profile_fields();

alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.research_projects enable row level security;
alter table public.project_members enable row level security;
alter table public.join_requests enable row level security;
alter table public.tasks enable row level security;
alter table public.documents enable row level security;
alter table public.publications enable row level security;
alter table public.publication_authors enable row level security;
alter table public.publication_history enable row level security;
alter table public.comments enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

drop policy if exists departments_read_authenticated on public.departments;
create policy departments_read_authenticated on public.departments for select to authenticated using (is_active and public.is_active_user());
drop policy if exists departments_admin_manage on public.departments;
create policy departments_admin_manage on public.departments for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists profiles_read_self_or_admin on public.profiles;
create policy profiles_read_self_or_admin on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_update_self_or_admin on public.profiles;
create policy profiles_update_self_or_admin on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
drop policy if exists profiles_admin_insert on public.profiles;
create policy profiles_admin_insert on public.profiles for insert to authenticated with check (public.is_admin());
drop policy if exists profiles_admin_delete on public.profiles;
create policy profiles_admin_delete on public.profiles for delete to authenticated using (public.is_admin());

drop policy if exists projects_read_authorized on public.research_projects;
create policy projects_read_authorized on public.research_projects for select to authenticated using (public.can_access_project(id));
drop policy if exists projects_create_owner on public.research_projects;
create policy projects_create_owner on public.research_projects for insert to authenticated with check (
  owner_id = auth.uid() and (public.is_admin() or exists (select 1 from public.profiles where id = auth.uid() and role = 'faculty' and account_status = 'active' and approval_status = 'approved'))
);
drop policy if exists projects_update_owner_admin on public.research_projects;
create policy projects_update_owner_admin on public.research_projects for update to authenticated using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());
drop policy if exists projects_delete_owner_admin on public.research_projects;
create policy projects_delete_owner_admin on public.research_projects for delete to authenticated using (owner_id = auth.uid() or public.is_admin());

drop policy if exists members_read_project on public.project_members;
create policy members_read_project on public.project_members for select to authenticated using (public.can_access_project(project_id));
drop policy if exists members_manage_owner_admin on public.project_members;
create policy members_manage_owner_admin on public.project_members for all to authenticated using (public.is_admin() or exists (select 1 from public.research_projects p where p.id = project_id and p.owner_id = auth.uid())) with check (public.is_admin() or exists (select 1 from public.research_projects p where p.id = project_id and p.owner_id = auth.uid()));

drop policy if exists join_requests_read_participant on public.join_requests;
create policy join_requests_read_participant on public.join_requests for select to authenticated using (requester_id = auth.uid() or exists (select 1 from public.research_projects p where p.id = project_id and p.owner_id = auth.uid()) or public.is_admin());
drop policy if exists join_requests_create_self on public.join_requests;
create policy join_requests_create_self on public.join_requests for insert to authenticated with check (requester_id = auth.uid() and public.is_active_user());
drop policy if exists join_requests_update_participant on public.join_requests;
create policy join_requests_update_participant on public.join_requests for update to authenticated using (requester_id = auth.uid() or public.is_admin() or exists (select 1 from public.research_projects p where p.id = project_id and p.owner_id = auth.uid())) with check (requester_id = auth.uid() or public.is_admin() or exists (select 1 from public.research_projects p where p.id = project_id and p.owner_id = auth.uid()));

drop policy if exists tasks_read_project on public.tasks;
create policy tasks_read_project on public.tasks for select to authenticated using (public.can_access_project(project_id));
drop policy if exists tasks_manage_project on public.tasks;
create policy tasks_manage_project on public.tasks for all to authenticated using (public.is_admin() or exists (select 1 from public.research_projects p where p.id = project_id and p.owner_id = auth.uid()) or exists (select 1 from public.project_members pm where pm.project_id = project_id and pm.user_id = auth.uid() and pm.membership_status = 'active')) with check (public.is_admin() or created_by = auth.uid() or exists (select 1 from public.research_projects p where p.id = project_id and p.owner_id = auth.uid()));

drop policy if exists documents_read_project on public.documents;
create policy documents_read_project on public.documents for select to authenticated using (public.can_access_project(project_id));
drop policy if exists documents_manage_project on public.documents;
create policy documents_manage_project on public.documents for all to authenticated using (public.is_admin() or uploaded_by = auth.uid() or exists (select 1 from public.research_projects p where p.id = project_id and p.owner_id = auth.uid())) with check (public.is_admin() or uploaded_by = auth.uid() or exists (select 1 from public.research_projects p where p.id = project_id and p.owner_id = auth.uid()));

drop policy if exists publications_read_project on public.publications;
create policy publications_read_project on public.publications for select to authenticated using (owner_id = auth.uid() or public.is_admin() or (project_id is not null and public.can_access_project(project_id)));
drop policy if exists publications_manage_owner on public.publications;
create policy publications_manage_owner on public.publications for all to authenticated using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());
drop policy if exists publication_authors_read_authorized on public.publication_authors;
create policy publication_authors_read_authorized on public.publication_authors for select to authenticated using (exists (select 1 from public.publications p where p.id = publication_id and (p.owner_id = auth.uid() or public.is_admin() or (p.project_id is not null and public.can_access_project(p.project_id)))));
drop policy if exists publication_authors_manage_owner on public.publication_authors;
create policy publication_authors_manage_owner on public.publication_authors for all to authenticated using (public.is_admin() or exists (select 1 from public.publications p where p.id = publication_id and p.owner_id = auth.uid())) with check (public.is_admin() or exists (select 1 from public.publications p where p.id = publication_id and p.owner_id = auth.uid()));
drop policy if exists publication_history_read_authorized on public.publication_history;
create policy publication_history_read_authorized on public.publication_history for select to authenticated using (exists (select 1 from public.publications p where p.id = publication_id and (p.owner_id = auth.uid() or public.is_admin() or (p.project_id is not null and public.can_access_project(p.project_id)))));
drop policy if exists publication_history_insert_authorized on public.publication_history;
create policy publication_history_insert_authorized on public.publication_history for insert to authenticated with check (changed_by = auth.uid() and (public.is_admin() or exists (select 1 from public.publications p where p.id = publication_id and p.owner_id = auth.uid())));

drop policy if exists comments_read_project on public.comments;
create policy comments_read_project on public.comments for select to authenticated using (public.can_access_project(project_id));
drop policy if exists comments_create_project on public.comments;
create policy comments_create_project on public.comments for insert to authenticated with check (author_id = auth.uid() and public.can_access_project(project_id));
drop policy if exists comments_update_author on public.comments;
create policy comments_update_author on public.comments for update to authenticated using (author_id = auth.uid() or public.is_admin()) with check (author_id = auth.uid() or public.is_admin());

drop policy if exists notifications_self on public.notifications;
create policy notifications_self on public.notifications for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

drop policy if exists activity_logs_admin_read on public.activity_logs;
create policy activity_logs_admin_read on public.activity_logs for select to authenticated using (public.is_admin());
drop policy if exists activity_logs_admin_insert on public.activity_logs;
create policy activity_logs_admin_insert on public.activity_logs for insert to authenticated with check (public.is_admin());

