-- The application uses "owner" as the administrator role. Some legacy rows
-- used the older "admin" name, which is not accepted by allowed_users_role_check
-- and can make a login fail while a role row is synchronised.

update public.profiles
set role = 'owner'
where lower(btrim(coalesce(role, ''))) in ('admin', 'administrator');

update public.allowed_users
set role = 'owner'
where lower(btrim(coalesce(role, ''))) in ('admin', 'administrator');

alter table public.allowed_users
  drop constraint if exists allowed_users_role_check;

alter table public.allowed_users
  add constraint allowed_users_role_check
  check (role in ('owner', 'member', 'buyer', 'processor', 'consumer'));

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('owner', 'member', 'buyer', 'processor', 'consumer'));
