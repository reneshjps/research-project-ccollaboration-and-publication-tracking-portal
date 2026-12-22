-- ResearchHub / 004: department registration and lookup fix.
-- This migration is additive and safe to run after 001_schema.sql,
-- 002_rls.sql and 003_admin_and_storage.sql.

begin;

-- Seed the requested departments without duplicating an existing department
-- by either its unique code or its case-insensitive name. Existing records
-- such as Mechanical Engineering (ME) and Civil Engineering (CE) are reused.
with requested(name, code) as (
  values
    ('Computer Science and Engineering', 'CSE'),
    ('Information Technology', 'IT'),
    ('Artificial Intelligence and Data Science', 'AI_DS'),
    ('Artificial Intelligence and Machine Learning', 'AI_ML'),
    ('Computer Science and Business Systems', 'CSBS'),
    ('Electronics and Communication Engineering', 'ECE'),
    ('Electrical and Electronics Engineering', 'EEE'),
    ('Mechanical Engineering', 'MECH'),
    ('Civil Engineering', 'CIVIL'),
    ('M.Tech Computer Science and Engineering', 'MTECH_CSE'),
    ('Science and Humanities', 'SCI_HUM'),
    ('Master of Business Administration', 'MBA')
)
insert into public.departments (name, code)
select requested.name, requested.code
from requested
where not exists (
  select 1
  from public.departments existing
  where existing.code = requested.code
     or lower(existing.name) = lower(requested.name)
)
on conflict (code) do nothing;

-- Normalize the two legacy codes from 001_schema.sql without changing row IDs
-- or any profile foreign keys that already point at these departments.
update public.departments department
set code = 'MECH',
    updated_at = timezone('utc', now())
where lower(department.name) = 'mechanical engineering'
  and department.code <> 'MECH'
  and not exists (select 1 from public.departments conflict where conflict.code = 'MECH');

update public.departments department
set code = 'CIVIL',
    updated_at = timezone('utc', now())
where lower(department.name) = 'civil engineering'
  and department.code <> 'CIVIL'
  and not exists (select 1 from public.departments conflict where conflict.code = 'CIVIL');

-- Ensure the requested existing records are available in registration.
update public.departments
set is_active = true,
    updated_at = timezone('utc', now())
where code in ('CSE', 'IT', 'ECE', 'ME', 'CE', 'BBA', 'AI_DS', 'AI_ML', 'CSBS', 'EEE', 'MECH', 'CIVIL', 'MTECH_CSE', 'SCI_HUM', 'MBA')
   or lower(name) in (
      'computer science and engineering',
      'information technology',
      'artificial intelligence and data science',
      'artificial intelligence and machine learning',
      'computer science and business systems',
      'electronics and communication engineering',
      'electrical and electronics engineering',
      'mechanical engineering',
      'civil engineering',
      'm.tech computer science and engineering',
      'science and humanities',
      'master of business administration'
   );

-- The existing foreign key validates that a department exists. This trigger
-- additionally requires an active department for student and faculty records.
create or replace function public.validate_profile_department()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  selected_department_is_active boolean;
begin
  if new.role in ('student', 'faculty') then
    if new.department_id is null then
      raise exception 'A department is required for student and faculty profiles';
    end if;

    select is_active
      into selected_department_is_active
      from public.departments
     where id = new.department_id;

    if coalesce(selected_department_is_active, false) = false then
      raise exception 'The selected department is not active';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_validate_department on public.profiles;
create trigger profiles_validate_department
before insert or update of role, department_id on public.profiles
for each row execute function public.validate_profile_department();

create or replace function public.prevent_department_duplicates()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if exists (
    select 1
      from public.departments existing
     where existing.id <> coalesce(new.id, gen_random_uuid())
       and (lower(trim(existing.name)) = lower(trim(new.name))
         or upper(trim(existing.code)) = upper(trim(new.code)))
  ) then
    raise exception 'A department with this name or code already exists';
  end if;
  return new;
end;
$$;

drop trigger if exists departments_prevent_duplicates on public.departments;
create trigger departments_prevent_duplicates
before insert or update of name on public.departments
for each row execute function public.prevent_department_duplicates();

-- NOT VALID keeps this migration safe for any legacy student/faculty rows that
-- may predate department enforcement, while enforcing the rule for every new
-- insert or update. The trigger above also validates that the department is active.
alter table public.profiles
  drop constraint if exists profiles_department_required;

alter table public.profiles
  add constraint profiles_department_required
  check (role = 'admin' or department_id is not null) not valid;

-- Registration runs before authentication, so the public client must be able
-- to read active department names and IDs. RLS remains enabled.
drop policy if exists departments_read_public on public.departments;
create policy departments_read_public
on public.departments
for select
to anon
using (is_active);

-- Dashboard-created Auth users do not carry a public registration payload.
-- Leave their profile creation to the explicit administrator bootstrap SQL
-- below; normal student/faculty registration still creates profiles here.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := lower(coalesce(new.raw_user_meta_data ->> 'requested_role', ''));
  safe_role text := case when requested_role = 'faculty' then 'faculty' else 'student' end;
  requested_roll_number text := nullif(trim(new.raw_user_meta_data ->> 'roll_number'), '');
  requested_faculty_id text := nullif(trim(new.raw_user_meta_data ->> 'faculty_id'), '');
begin
  if requested_role not in ('student', 'faculty') then
    return new;
  end if;

  if (safe_role = 'student' and requested_roll_number is null)
     or (safe_role = 'faculty' and requested_faculty_id is null) then
    return new;
  end if;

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
    requested_roll_number,
    requested_faculty_id,
    nullif(new.raw_user_meta_data ->> 'department_id', '')::uuid,
    nullif(new.raw_user_meta_data ->> 'year_of_study', '')::smallint,
    nullif(trim(new.raw_user_meta_data ->> 'designation'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'specialization'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'research_interests'), '')
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Normalize legacy administrator rows and require explicit approval for every
-- database-level administrator operation.
update public.profiles
set approval_status = 'approved',
    updated_at = timezone('utc', now())
where role = 'admin'
  and approval_status = 'not_required';

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.profiles
     where id = auth.uid()
       and role = 'admin'
       and account_status = 'active'
       and approval_status = 'approved'
  );
$$;

commit;
