-- A device can lose its connection after the database accepts a catch row but
-- before the app removes it from its local queue. This durable client id makes
-- that retry idempotent without changing any existing catch data.
alter table public.catch_entries
  add column if not exists client_sync_id uuid;

create unique index if not exists catch_entries_owner_client_sync_id_key
  on public.catch_entries (owner_user_id, client_sync_id)
  where client_sync_id is not null;
