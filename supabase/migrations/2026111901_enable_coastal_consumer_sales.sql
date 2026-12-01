-- Consumer sales are also available to coastal fishers.  Preserve the
-- traceability details at publication/reservation time and enforce the
-- 30 kg marine direct-sale limit for each reservation (purchase) group.

alter table public.consumer_listings
  add column if not exists traceability_snapshot jsonb not null default '{}'::jsonb;

alter table public.consumer_orders
  add column if not exists traceability_snapshot jsonb not null default '{}'::jsonb;

create or replace function public.build_consumer_traceability_snapshot(
  p_catch_entry_id uuid,
  p_seller_user_id uuid,
  p_fallback_batch_id text,
  p_fallback_species text,
  p_fallback_catch_date date
) returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_catch jsonb := '{}'::jsonb;
  v_owner_user_id uuid;
  v_profile_commercial_fishing_id text;
begin
  if p_catch_entry_id is not null then
    select to_jsonb(c), c.owner_user_id
      into v_catch, v_owner_user_id
    from public.catch_entries c
    where c.id = p_catch_entry_id;

    if not found or v_owner_user_id is distinct from p_seller_user_id then
      raise exception 'Saaliserää ei löytynyt tai sitä ei voi käyttää kuluttajamyynnissä.';
    end if;
  end if;

  select nullif(btrim(coalesce(p.commercial_fishing_id, '')), '')
    into v_profile_commercial_fishing_id
  from public.profiles p
  where p.id = p_seller_user_id;

  return jsonb_strip_nulls(jsonb_build_object(
    'version', 1,
    'captured_at', now(),
    'catch_entry_id', p_catch_entry_id,
    'batch_id', coalesce(nullif(btrim(v_catch ->> 'batch_id'), ''), nullif(btrim(coalesce(p_fallback_batch_id, '')), '')),
    'species', coalesce(nullif(btrim(v_catch ->> 'species'), ''), nullif(btrim(coalesce(p_fallback_species, '')), '')),
    'catch_date', coalesce(nullif(v_catch ->> 'date', ''), p_fallback_catch_date::text),
    'water_type', nullif(v_catch ->> 'water_type', ''),
    'area', nullif(v_catch ->> 'area', ''),
    'spot', nullif(v_catch ->> 'spot', ''),
    'landing_place', nullif(v_catch ->> 'landing_place', ''),
    'gear', nullif(v_catch ->> 'gear', ''),
    'fishing_day_id', nullif(v_catch ->> 'fishing_day_id', ''),
    'commercial_fishing_id', coalesce(nullif(v_catch ->> 'commercial_fishing_id', ''), v_profile_commercial_fishing_id),
    'commercial_fishing_vessel_id', nullif(v_catch ->> 'commercial_fishing_vessel_id', '')
  ));
end;
$$;

create or replace function public.capture_consumer_listing_traceability()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.traceability_snapshot is null or new.traceability_snapshot = '{}'::jsonb then
    new.traceability_snapshot := public.build_consumer_traceability_snapshot(
      new.catch_entry_id,
      new.seller_user_id,
      new.batch_id,
      new.species,
      new.catch_date
    );
  end if;

  if tg_op = 'INSERT'
    and coalesce(new.traceability_snapshot ->> 'water_type', '') = 'meri'
    and nullif(btrim(coalesce(new.traceability_snapshot ->> 'commercial_fishing_id', '')), '') is null then
    raise exception 'Merisaaliin kuluttajamyynti edellyttää kaupallisen kalastajan tunnusta.';
  end if;

  return new;
end;
$$;

drop trigger if exists consumer_listings_capture_traceability on public.consumer_listings;
create trigger consumer_listings_capture_traceability
before insert or update on public.consumer_listings
for each row execute function public.capture_consumer_listing_traceability();

update public.consumer_listings l
set traceability_snapshot = public.build_consumer_traceability_snapshot(
  l.catch_entry_id,
  l.seller_user_id,
  l.batch_id,
  l.species,
  l.catch_date
)
where l.traceability_snapshot = '{}'::jsonb;

create or replace function public.prevent_consumer_listing_traceability_change()
returns trigger
language plpgsql
as $$
begin
  if old.traceability_snapshot <> '{}'::jsonb
    and new.traceability_snapshot is distinct from old.traceability_snapshot then
    raise exception 'Kuluttajamyynnin jäljitettävyystietoja ei voi muuttaa julkaisun jälkeen.';
  end if;
  return new;
end;
$$;

drop trigger if exists consumer_listings_traceability_immutable on public.consumer_listings;
create trigger consumer_listings_traceability_immutable
before update of traceability_snapshot on public.consumer_listings
for each row execute function public.prevent_consumer_listing_traceability_change();

create or replace function public.capture_and_validate_consumer_order_traceability()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_listing public.consumer_listings;
  v_variant public.consumer_listing_variants;
  v_snapshot jsonb;
  v_new_weight numeric := 0;
  v_existing_weight numeric := 0;
begin
  select * into v_listing
  from public.consumer_listings
  where id = new.listing_id;

  if not found then
    raise exception 'Kuluttajamyynti-ilmoitusta ei löytynyt.';
  end if;

  if tg_op = 'INSERT' and (new.traceability_snapshot is null or new.traceability_snapshot = '{}'::jsonb) then
    new.traceability_snapshot := v_listing.traceability_snapshot;
  end if;

  v_snapshot := case
    when new.traceability_snapshot is null or new.traceability_snapshot = '{}'::jsonb
      then coalesce(v_listing.traceability_snapshot, '{}'::jsonb)
    else new.traceability_snapshot
  end;
  if coalesce(v_snapshot ->> 'water_type', '') <> 'meri' or new.sale_unit_type = 'piece' then
    return new;
  end if;

  if new.status in ('cancelled', 'expired') then
    return new;
  end if;

  select * into v_variant
  from public.consumer_listing_variants
  where id = new.variant_id;

  if not found then
    raise exception 'Kuluttajamyynnin tuotetta ei löytynyt.';
  end if;

  v_new_weight := coalesce(
    new.final_weight_kg,
    case new.sale_unit_type
      when 'whole_fish' then coalesce(v_variant.max_weight_kg, new.estimated_weight_kg) * coalesce(new.unit_count, 1)
      when 'package' then coalesce(v_variant.package_size_kg, new.estimated_weight_kg) * coalesce(new.unit_count, 1)
      else new.estimated_weight_kg
    end,
    0
  );

  select coalesce(sum(coalesce(
    orders.final_weight_kg,
    case orders.sale_unit_type
      when 'whole_fish' then coalesce(variants.max_weight_kg, orders.estimated_weight_kg) * coalesce(orders.unit_count, 1)
      when 'package' then coalesce(variants.package_size_kg, orders.estimated_weight_kg) * coalesce(orders.unit_count, 1)
      else orders.estimated_weight_kg
    end
  )), 0)
  into v_existing_weight
  from public.consumer_orders orders
  join public.consumer_listing_variants variants on variants.id = orders.variant_id
  where orders.reservation_group_id = new.reservation_group_id
    and orders.id is distinct from new.id
    and orders.status not in ('cancelled', 'expired');

  if v_existing_weight + v_new_weight > 30.001 then
    raise exception 'Merestä pyydettyä kalaa voi myydä kuluttajalle enintään 30 kg yhdellä ostokerralla.';
  end if;

  return new;
end;
$$;

drop trigger if exists consumer_orders_capture_traceability on public.consumer_orders;
create trigger consumer_orders_capture_traceability
before insert on public.consumer_orders
for each row execute function public.capture_and_validate_consumer_order_traceability();

drop trigger if exists consumer_orders_validate_marine_limit on public.consumer_orders;
create trigger consumer_orders_validate_marine_limit
before update of final_weight_kg, status, unit_count, package_count, variant_id, reservation_group_id on public.consumer_orders
for each row execute function public.capture_and_validate_consumer_order_traceability();

create or replace function public.prevent_consumer_order_traceability_change()
returns trigger
language plpgsql
as $$
begin
  if new.traceability_snapshot is distinct from old.traceability_snapshot then
    raise exception 'Tilauksen jäljitettävyystietoja ei voi muuttaa.';
  end if;
  return new;
end;
$$;

drop trigger if exists consumer_orders_traceability_immutable on public.consumer_orders;
create trigger consumer_orders_traceability_immutable
before update of traceability_snapshot on public.consumer_orders
for each row execute function public.prevent_consumer_order_traceability_change();

grant execute on function public.build_consumer_traceability_snapshot(uuid, uuid, text, text, date) to authenticated, service_role;
