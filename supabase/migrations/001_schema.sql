-- ResearchHub Phase 2 / 001: extensions, enums, tables and triggers
-- Run this migration before 002_rls.sql and 003_admin_and_storage.sql.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint departments_name_not_blank check (length(trim(name)) > 1),
  constraint departments_code_format check (code ~ '^[A-Z0-9_-]{2,20}$')
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null default 'student' check (role in ('admin', 'faculty', 'student')),
  account_status text not null default 'active' check (account_status in ('active', 'pending', 'rejected', 'suspended')),
  approval_status text not null default 'not_required' check (approval_status in ('not_required', 'pending', 'approved', 'rejected')),
  roll_number text unique,
  faculty_id text unique,
  department_id uuid references public.departments(id) on delete restrict,
  year_of_study smallint check (year_of_study between 1 and 10),
  designation text,
  specialization text,
  research_interests text,
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_full_name_not_blank check (length(trim(full_name)) between 2 and 160),
  constraint profiles_student_identifiers check (role <> 'student' or roll_number is not null or faculty_id is not null),
  constraint profiles_faculty_identifier check (role <> 'faculty' or faculty_id is not null)
);

create table if not exists public.research_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  department_id uuid references public.departments(id) on delete restrict,
  title text not null,
  abstract text,
  status text not null default 'draft' check (status in ('draft', 'active', 'completed', 'archived')),
  visibility text not null default 'private' check (visibility in ('private', 'department', 'public')),
  start_date date,
  end_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint research_projects_title_not_blank check (length(trim(title)) between 3 and 240),
  constraint research_projects_date_order check (end_date is null or start_date is null or end_date >= start_date)
);

create table if not exists public.project_members (
  project_id uuid not null references public.research_projects(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  member_role text not null default 'collaborator' check (member_role in ('owner', 'faculty', 'student', 'collaborator')),
  membership_status text not null default 'active' check (membership_status in ('invited', 'active', 'removed')),
  joined_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (project_id, user_id)
);

create table if not exists public.join_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.research_projects(id) on delete restrict,
  requester_id uuid not null references public.profiles(id) on delete restrict,
  message text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists join_requests_one_pending_per_user_project
  on public.join_requests(project_id, requester_id) where status = 'pending';

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.research_projects(id) on delete restrict,
  assignee_id uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  description text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'blocked', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint tasks_title_not_blank check (length(trim(title)) between 2 and 240)
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.research_projects(id) on delete restrict,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  name text not null,
  storage_path text not null unique,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  visibility text not null default 'project' check (visibility in ('project', 'team', 'private')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint documents_name_not_blank check (length(trim(name)) > 0)
);

create table if not exists public.publications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.research_projects(id) on delete restrict,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  abstract text,
  venue text,
  doi text unique,
  manuscript_url text,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'under_review', 'accepted', 'published', 'rejected')),
  submitted_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint publications_title_not_blank check (length(trim(title)) between 3 and 300),
  constraint publications_date_order check (published_at is null or submitted_at is null or published_at >= submitted_at)
);

create table if not exists public.publication_authors (
  publication_id uuid not null references public.publications(id) on delete restrict,
  profile_id uuid not null references public.profiles(id) on delete restrict,
  author_order smallint not null check (author_order > 0),
  is_corresponding boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (publication_id, profile_id),
  unique (publication_id, author_order)
);

create table if not exists public.publication_history (
  id uuid primary key default gen_random_uuid(),
  publication_id uuid not null references public.publications(id) on delete restrict,
  changed_by uuid not null references public.profiles(id) on delete restrict,
  from_status text check (from_status is null or from_status in ('draft', 'submitted', 'under_review', 'accepted', 'published', 'rejected')),
  to_status text not null check (to_status in ('draft', 'submitted', 'under_review', 'accepted', 'published', 'rejected')),
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.research_projects(id) on delete restrict,
  author_id uuid not null references public.profiles(id) on delete restrict,
  parent_id uuid references public.comments(id) on delete restrict,
  body text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint comments_body_not_blank check (length(trim(body)) between 1 and 5000)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  action_url text,
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  constraint notifications_title_not_blank check (length(trim(title)) > 0)
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists profiles_role_status_idx on public.profiles(role, account_status, approval_status);
create index if not exists profiles_department_idx on public.profiles(department_id);
create index if not exists projects_owner_status_idx on public.research_projects(owner_id, status);
create index if not exists projects_department_visibility_idx on public.research_projects(department_id, visibility, status);
create index if not exists project_members_user_idx on public.project_members(user_id, membership_status);
create index if not exists tasks_project_status_idx on public.tasks(project_id, status);
create index if not exists documents_project_idx on public.documents(project_id);
create index if not exists publications_owner_status_idx on public.publications(owner_id, status);
create index if not exists notifications_user_unread_idx on public.notifications(user_id, read_at);
create index if not exists activity_logs_actor_created_idx on public.activity_logs(actor_id, created_at desc);

drop trigger if exists departments_set_updated_at on public.departments;
create trigger departments_set_updated_at before update on public.departments for each row execute function public.set_updated_at();
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists projects_set_updated_at on public.research_projects;
create trigger projects_set_updated_at before update on public.research_projects for each row execute function public.set_updated_at();
drop trigger if exists project_members_set_updated_at on public.project_members;
create trigger project_members_set_updated_at before update on public.project_members for each row execute function public.set_updated_at();
drop trigger if exists join_requests_set_updated_at on public.join_requests;
create trigger join_requests_set_updated_at before update on public.join_requests for each row execute function public.set_updated_at();
drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at before update on public.tasks for each row execute function public.set_updated_at();
drop trigger if exists documents_set_updated_at on public.documents;
create trigger documents_set_updated_at before update on public.documents for each row execute function public.set_updated_at();
drop trigger if exists publications_set_updated_at on public.publications;
create trigger publications_set_updated_at before update on public.publications for each row execute function public.set_updated_at();
drop trigger if exists comments_set_updated_at on public.comments;
create trigger comments_set_updated_at before update on public.comments for each row execute function public.set_updated_at();

insert into public.departments (name, code) values
  ('Computer Science and Engineering', 'CSE'),
  ('Information Technology', 'IT'),
  ('Electronics and Communication Engineering', 'ECE'),
  ('Mechanical Engineering', 'ME'),
  ('Civil Engineering', 'CE'),
  ('Business Administration', 'BBA')
on conflict (code) do nothing;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := lower(coalesce(new.raw_user_meta_data ->> 'requested_role', 'student'));
  safe_role text := case when requested_role = 'faculty' then 'faculty' else 'student' end;
begin
  insert into public.profiles (
    id, email, full_name, role, account_status, approval_status, roll_number,
    faculty_id, department_id, year_of_study, designation, specialization, research_interests
  ) values (
    new.id,
    lower(new.email),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    safe_role,
    'active',
    case when safe_role = 'faculty' then 'pending' else 'not_required' end,
    nullif(trim(new.raw_user_meta_data ->> 'roll_number'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'faculty_id'), ''),
    nullif(new.raw_user_meta_data ->> 'department_id', '')::uuid,
    nullif(new.raw_user_meta_data ->> 'year_of_study', '')::smallint,
    nullif(trim(new.raw_user_meta_data ->> 'designation'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'specialization'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'research_interests'), '')
  )
  on conflict (id) do update set email = excluded.email;
  return new;
exception when invalid_text_representation then
  -- An invalid optional UUID/number must not prevent an account from being created.
  insert into public.profiles (id, email, full_name, role, approval_status)
  values (new.id, lower(new.email), coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)), safe_role,
          case when safe_role = 'faculty' then 'pending' else 'not_required' end)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

