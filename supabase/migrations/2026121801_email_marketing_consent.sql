-- Only the latest event for a verified account is relevant for mailing.
-- Signup metadata is an initial request, never a source for recipient lists.
create table public.email_marketing_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  granted boolean not null,
  recorded_at timestamptz not null default clock_timestamp(),
  text_version text not null,
  source text not null check (source in ('signup','account','email_change'))
);
create index email_marketing_events_user_idx on public.email_marketing_events(user_id, id desc);
alter table public.email_marketing_events enable row level security;
revoke all on public.email_marketing_events from public, anon, authenticated;
grant select on public.email_marketing_events to service_role;

create function public.capture_email_marketing_choice() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.raw_user_meta_data->>'signup_marketing_opt_in' = '2026-12-18'
       and nullif(new.email, '') is not null then
      insert into public.email_marketing_events(user_id, granted, text_version, source)
      values(new.id, true, '2026-12-18', 'signup');
    end if;
  elsif old.email is distinct from new.email then
    insert into public.email_marketing_events(user_id, granted, text_version, source)
    select new.id, false, last_event.text_version, 'email_change'
    from (select granted, text_version from public.email_marketing_events
          where user_id = new.id order by id desc limit 1) last_event
    where last_event.granted;
  end if;
  return new;
end;
$$;
revoke all on function public.capture_email_marketing_choice() from public, anon, authenticated;
create trigger capture_email_marketing_choice after insert or update of email on auth.users
for each row execute function public.capture_email_marketing_choice();

-- A missing choice is a read. Lock the user's row for changes so concurrent
-- requests and changes to the account email are serialized.
create function public.my_email_marketing_consent(
  p_user_id uuid, p_granted boolean default null, p_text_version text default null
) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  previous boolean;
  version text;
begin
  if auth.uid() is null or p_user_id is distinct from auth.uid() then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_granted is not null then
    perform 1 from auth.users where id = p_user_id
      and (not p_granted or nullif(email, '') is not null) for update;
    if not found then raise exception 'Account unavailable'; end if;
    if p_granted and p_text_version is distinct from '2026-12-18' then
      raise exception 'Invalid consent version';
    end if;
  end if;
  select granted, text_version into previous, version
  from public.email_marketing_events where user_id = p_user_id order by id desc limit 1;
  if p_granted is null or p_granted = coalesce(previous, false) then
    return coalesce(previous, false);
  end if;
  insert into public.email_marketing_events(user_id, granted, text_version, source)
  values(p_user_id, p_granted, case when p_granted then p_text_version else version end, 'account');
  return p_granted;
end;
$$;
revoke all on function public.my_email_marketing_consent(uuid,boolean,text) from public, anon;
grant execute on function public.my_email_marketing_consent(uuid,boolean,text) to authenticated;
