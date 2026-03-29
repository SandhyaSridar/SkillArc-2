alter table public.users enable row level security;
alter table public.certificates enable row level security;
alter table public.certificate_skills enable row level security;
alter table public.user_skills enable row level security;
alter table public.skill_requests enable row level security;

drop policy if exists "users_can_view_own_profile" on public.users;
create policy "users_can_view_own_profile"
on public.users
for select
using (auth.uid()::text = user_id::text);

drop policy if exists "users_can_update_own_profile" on public.users;
create policy "users_can_update_own_profile"
on public.users
for update
using (auth.uid()::text = user_id::text)
with check (auth.uid()::text = user_id::text);

drop policy if exists "users_can_view_own_certificates" on public.certificates;
create policy "users_can_view_own_certificates"
on public.certificates
for select
using (auth.uid()::text = user_id::text);

drop policy if exists "users_can_insert_own_certificates" on public.certificates;
create policy "users_can_insert_own_certificates"
on public.certificates
for insert
with check (auth.uid()::text = user_id::text);

drop policy if exists "users_can_view_own_user_skills" on public.user_skills;
create policy "users_can_view_own_user_skills"
on public.user_skills
for select
using (auth.uid()::text = user_id::text);

drop policy if exists "users_can_manage_own_user_skills" on public.user_skills;
create policy "users_can_manage_own_user_skills"
on public.user_skills
for all
using (auth.uid()::text = user_id::text)
with check (auth.uid()::text = user_id::text);

drop policy if exists "users_can_view_own_skill_requests" on public.skill_requests;
create policy "users_can_view_own_skill_requests"
on public.skill_requests
for select
using (auth.uid()::text = user_id::text);

drop policy if exists "users_can_insert_own_skill_requests" on public.skill_requests;
create policy "users_can_insert_own_skill_requests"
on public.skill_requests
for insert
with check (auth.uid()::text = user_id::text);

drop policy if exists "admins_can_review_skill_requests" on public.skill_requests;
create policy "admins_can_review_skill_requests"
on public.skill_requests
for update
using (coalesce(auth.jwt() ->> 'role', '') = 'service_role')
with check (coalesce(auth.jwt() ->> 'role', '') = 'service_role');
