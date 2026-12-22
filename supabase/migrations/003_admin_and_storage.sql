-- ResearchHub Phase 2 / 003: privileged admin operations and profile photo storage.

create or replace function public.admin_review_faculty(target_user_id uuid, decision text, decision_note text default null)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare updated_profile public.profiles;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if decision not in ('approved', 'rejected') then raise exception 'Decision must be approved or rejected'; end if;
  update public.profiles
  set approval_status = decision,
      account_status = case when decision = 'approved' then 'active' else 'rejected' end,
      updated_at = timezone('utc', now())
  where id = target_user_id and role = 'faculty'
  returning * into updated_profile;
  if updated_profile.id is null then raise exception 'Faculty profile not found'; end if;
  insert into public.activity_logs(actor_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), 'faculty_' || decision, 'profile', target_user_id, jsonb_build_object('note', decision_note));
  return updated_profile;
end;
$$;

create or replace function public.admin_set_account_status(target_user_id uuid, next_status text)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare updated_profile public.profiles;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if target_user_id = auth.uid() then raise exception 'Administrators cannot change their own status'; end if;
  if next_status not in ('active', 'suspended') then raise exception 'Status must be active or suspended'; end if;
  update public.profiles set account_status = next_status, updated_at = timezone('utc', now())
  where id = target_user_id returning * into updated_profile;
  if updated_profile.id is null then raise exception 'Profile not found'; end if;
  insert into public.activity_logs(actor_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), 'account_status_' || next_status, 'profile', target_user_id, '{}'::jsonb);
  return updated_profile;
end;
$$;

revoke all on function public.admin_review_faculty(uuid, text, text) from public, anon;
revoke all on function public.admin_set_account_status(uuid, text) from public, anon;
grant execute on function public.admin_review_faculty(uuid, text, text) to authenticated;
grant execute on function public.admin_set_account_status(uuid, text) to authenticated;

insert into storage.buckets (id, name, public) values ('profile-photos', 'profile-photos', false)
on conflict (id) do update set public = excluded.public;

drop policy if exists profile_photos_read_own_or_admin on storage.objects;
create policy profile_photos_read_own_or_admin on storage.objects for select to authenticated using (
  bucket_id = 'profile-photos' and (owner_id = auth.uid() or public.is_admin())
);
drop policy if exists profile_photos_upload_own on storage.objects;
create policy profile_photos_upload_own on storage.objects for insert to authenticated with check (
  bucket_id = 'profile-photos' and (name like (auth.uid()::text || '/%')) and public.is_active_user()
);
drop policy if exists profile_photos_update_own on storage.objects;
create policy profile_photos_update_own on storage.objects for update to authenticated using (
  bucket_id = 'profile-photos' and owner_id = auth.uid()
) with check (bucket_id = 'profile-photos' and owner_id = auth.uid());
drop policy if exists profile_photos_delete_own on storage.objects;
create policy profile_photos_delete_own on storage.objects for delete to authenticated using (
  bucket_id = 'profile-photos' and (owner_id = auth.uid() or public.is_admin())
);

