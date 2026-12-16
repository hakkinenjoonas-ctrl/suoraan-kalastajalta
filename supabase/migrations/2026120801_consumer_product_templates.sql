-- Product information belongs only to its seller; templates never publish stock.
create table public.consumer_product_templates (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 200),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 65536),
  image_url text,
  created_at timestamptz not null default now()
);
create index consumer_product_templates_owner_idx on public.consumer_product_templates(owner_user_id);
alter table public.consumer_product_templates enable row level security;
grant select, insert on public.consumer_product_templates to authenticated;
create policy consumer_product_templates_select on public.consumer_product_templates
  for select to authenticated using (owner_user_id = (select auth.uid()));
create policy consumer_product_templates_insert on public.consumer_product_templates
  for insert to authenticated with check (owner_user_id = (select auth.uid()));
