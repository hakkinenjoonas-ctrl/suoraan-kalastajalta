-- Independent products share the existing reservation and commission flow.
-- Product metadata is retained separately from catch traceability.
alter table public.consumer_listings
  add column if not exists product_category text not null default 'catch'
    check (product_category in ('catch', 'food', 'pet_food', 'other')),
  add column if not exists product_information jsonb not null default '{}'::jsonb;

create or replace function public.publish_consumer_product(p_data jsonb)
returns uuid language plpgsql security definer set search_path = public, auth as $$
declare
  v_user uuid := auth.uid();
  v_profile public.profiles;
  v_id uuid;
  v_category text := btrim(coalesce(p_data->>'category', ''));
  v_name text := btrim(coalesce(p_data->>'productName', ''));
  v_fi text := btrim(coalesce(p_data->>'foodInformationFi', ''));
  v_sv text := btrim(coalesce(p_data->>'foodInformationSv', ''));
  v_pet text := btrim(coalesce(p_data->>'petFoodInformation', ''));
  v_description text := btrim(coalesce(p_data->>'description', ''));
  v_quantity integer;
  v_price numeric;
  v_vat numeric;
  v_start timestamptz;
  v_end timestamptz;
  v_deadline timestamptz;
  v_methods text[];
begin
  if v_user is null then raise exception 'Kirjautuminen vaaditaan'; end if;
  select * into v_profile from public.profiles where id = v_user and role = 'member' and is_active = true;
  if not found then raise exception 'Vain aktiivinen kalastaja voi julkaista ilmoituksen'; end if;
  if v_category not in ('food', 'pet_food', 'other') then raise exception 'Valitse tuoteryhmä'; end if;
  if length(v_name) < 2 or length(v_name) > 160 then raise exception 'Tarkista tuotteen nimi'; end if;
  if v_category = 'food' and (v_fi = '' or v_sv = '') then raise exception 'Tuotetiedot vaaditaan suomeksi ja ruotsiksi'; end if;
  if v_category = 'pet_food' and v_pet = '' then raise exception 'Täydennä lemmikkituotteen tiedot'; end if;
  if coalesce((p_data->>'detailsReviewed')::boolean, false) is not true then raise exception 'Tarkista tuotetiedot ennen julkaisua'; end if;
  v_quantity := (p_data->>'quantity')::integer;
  v_price := (p_data->>'price')::numeric;
  v_vat := (p_data->>'vatPercent')::numeric;
  if v_quantity is null or v_quantity < 1 or v_price is null or v_price <= 0 or v_vat is null or v_vat < 0 or v_vat > 100 then
    raise exception 'Tarkista määrä, hinta ja ALV-prosentti';
  end if;
  v_start := (p_data->>'pickupStart')::timestamptz;
  v_end := (p_data->>'pickupEnd')::timestamptz;
  v_deadline := (p_data->>'orderDeadline')::timestamptz;
  if v_start is null or v_end is null or v_end <= v_start or v_deadline is null or v_deadline <= now() or v_deadline > v_start then
    raise exception 'Tarkista noutoaika ja tilausten määräaika';
  end if;
  if length(btrim(coalesce(p_data->>'pickupLocation', ''))) < 2 or length(btrim(coalesce(p_data->>'pickupMunicipality', ''))) < 2 then
    raise exception 'Täytä noutopaikka ja paikkakunta';
  end if;
  select coalesce(array_agg(distinct value), array[]::text[]) into v_methods
    from jsonb_array_elements_text(coalesce(p_data->'paymentMethods', '[]'::jsonb));
  if cardinality(v_methods) = 0 or exists (select 1 from unnest(v_methods) m where m <> all(array['MobilePay','Korttimaksu','Käteinen','Tilisiirto','Lasku'])) then
    raise exception 'Valitse sallittu maksutapa';
  end if;
  if v_category = 'food' then
    v_description := concat_ws(E'\n\n', nullif(v_description, ''), 'Tuotetiedot / Produktinformation:', v_fi, v_sv);
  elsif v_category = 'pet_food' then
    v_description := concat_ws(E'\n\n', nullif(v_description, ''), 'Lemmikkieläimille tarkoitettu tuote', v_pet);
  end if;
  insert into public.consumer_listings (
    seller_user_id, catch_entry_id, batch_id, species, product_name, description, seller_name,
    municipality, pickup_location, pickup_start, pickup_end, order_deadline, payment_methods,
    vat_rate, status, product_category, product_information
  ) values (
    v_user, null, '', case when v_category = 'pet_food' then 'Lemmikkituote' when v_category = 'food' then 'Elintarvike' else 'Muu tuote' end,
    v_name, v_description, coalesce(nullif(btrim(v_profile.company_name), ''), 'Kalastaja'),
    btrim(p_data->>'pickupMunicipality'), btrim(p_data->>'pickupLocation'), v_start, v_end, v_deadline, v_methods,
    v_vat / 100, 'published', v_category,
    jsonb_build_object('foodInformationFi', v_fi, 'foodInformationSv', v_sv, 'petFoodInformation', v_pet)
  ) returning id into v_id;
  insert into public.consumer_listing_variants (listing_id, sale_unit_type, label, unit_price_including_vat, available_units, initial_units)
  values (v_id, 'piece', coalesce(nullif(btrim(p_data->>'unitLabel'), ''), 'kpl'), v_price, v_quantity, v_quantity);
  return v_id;
end;
$$;
revoke all on function public.publish_consumer_product(jsonb) from public, anon;
grant execute on function public.publish_consumer_product(jsonb) to authenticated;
