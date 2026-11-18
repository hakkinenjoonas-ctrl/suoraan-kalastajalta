-- Authenticate database-triggered auction email requests with an automatically
-- generated secret. Only the service role and the security-definer trigger
-- functions can read it; client roles have no table privileges or RLS policies.

create table if not exists public.internal_function_secrets (
  name text primary key,
  secret text not null,
  created_at timestamptz not null default clock_timestamp()
);

alter table public.internal_function_secrets enable row level security;
revoke all on table public.internal_function_secrets from public, anon, authenticated;
grant select on table public.internal_function_secrets to service_role;

insert into public.internal_function_secrets (name, secret)
values (
  'auction-email-webhook',
  replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
)
on conflict (name) do nothing;

create or replace function public.queue_auction_opened_email()
returns trigger language plpgsql security definer
set search_path = public, extensions
as $$
declare
  webhook_secret text;
begin
  select decrypted_secret
    into webhook_secret
    from public.internal_function_secrets
   where name = 'auction-email-webhook'
   limit 1;

  if coalesce(webhook_secret, '') = '' then
    raise warning 'Auction email webhook secret is missing; email was not queued for auction %', new.id;
    return new;
  end if;

  perform net.http_post(
    url := 'https://exuqgemipmaqdkficlfn.supabase.co/functions/v1/send-auction-email',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-auction-webhook-secret', webhook_secret
    ),
    body := jsonb_build_object('auctionId', new.id, 'eventType', 'auction_opened')
  );
  return new;
exception when others then
  raise warning 'Auction opening email enqueue failed for auction %: %', new.id, sqlerrm;
  return new;
end;
$$;

create or replace function public.queue_auction_completed_email()
returns trigger language plpgsql security definer
set search_path = public, extensions
as $$
declare
  webhook_secret text;
begin
  if old.status is distinct from new.status
     and new.status in ('sold', 'unsold', 'cancelled') then
    select decrypted_secret
      into webhook_secret
      from public.internal_function_secrets
     where name = 'auction-email-webhook'
     limit 1;

    if coalesce(webhook_secret, '') = '' then
      raise warning 'Auction email webhook secret is missing; completion email was not queued for auction %', new.id;
      return new;
    end if;

    perform net.http_post(
      url := 'https://exuqgemipmaqdkficlfn.supabase.co/functions/v1/send-auction-email',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-auction-webhook-secret', webhook_secret
      ),
      body := jsonb_build_object('auctionId', new.id, 'eventType', 'auction_completed')
    );
  end if;
  return new;
exception when others then
  raise warning 'Auction completion email enqueue failed for auction %: %', new.id, sqlerrm;
  return new;
end;
$$;

revoke all on function public.queue_auction_opened_email() from public;
revoke all on function public.queue_auction_completed_email() from public;
