-- One atomic reservation for several listings owned by the same seller.
-- Reuse the established reservation function for prices, stock and terms.
create or replace function public.reserve_consumer_seller_basket_with_terms(
  p_listing_id uuid, p_items jsonb, p_consumer_user_id uuid,
  p_name text, p_email text, p_phone text, p_note text default '',
  p_consumer_terms_version text default null, p_consumer_terms_accepted_at timestamptz default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_seller uuid; v_id uuid; v_ids uuid[]; v_items jsonb; v_result jsonb;
  v_group uuid := gen_random_uuid(); v_groups uuid[] := array[]::uuid[];
  v_orders jsonb;
begin
  if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'Virheellinen ostoskori'; end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then raise exception 'Valitse 1–30 myyntivaihtoehtoa'; end if;
  if exists (select 1 from jsonb_array_elements(p_items) item where nullif(item->>'listingId', '') is null) then raise exception 'Tuotteen tunnus puuttuu'; end if;
  select array_agg(distinct (item->>'listingId')::uuid order by (item->>'listingId')::uuid) into v_ids from jsonb_array_elements(p_items) item;
  -- All listing locks are acquired in the same order before any stock changes.
  perform id from public.consumer_listings where id = any(v_ids) order by id for update;
  select seller_user_id into v_seller from public.consumer_listings where id = p_listing_id;
  if v_seller is null then raise exception 'Myyjää ei löytynyt'; end if;
  if (select count(*) from public.consumer_listings where id = any(v_ids) and seller_user_id = v_seller) <> cardinality(v_ids) then
    raise exception 'Samaan tilaukseen voi valita vain saman kalastajan tuotteita';
  end if;
  foreach v_id in array v_ids loop
    select jsonb_agg(item - 'listingId') into v_items from jsonb_array_elements(p_items) item where (item->>'listingId')::uuid = v_id;
    v_result := public.reserve_consumer_listing_multiple_with_terms(v_id, v_items, p_consumer_user_id, p_name, p_email, p_phone, p_note, p_consumer_terms_version, p_consumer_terms_accepted_at);
    v_groups := array_append(v_groups, (v_result->>'reservationGroupId')::uuid);
  end loop;
  update public.consumer_orders set reservation_group_id = v_group where reservation_group_id = any(v_groups);
  select jsonb_agg(to_jsonb(o) order by o.created_at, o.id) into v_orders from public.consumer_orders o where reservation_group_id = v_group;
  return jsonb_build_object('reservationGroupId', v_group, 'orders', v_orders);
end;
$$;
revoke all on function public.reserve_consumer_seller_basket_with_terms(uuid, jsonb, uuid, text, text, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.reserve_consumer_seller_basket_with_terms(uuid, jsonb, uuid, text, text, text, text, text, timestamptz) to service_role;

create or replace function public.internal_cancel_consumer_reservation(
  p_reservation_group_id uuid,
  p_cancellation_token_hash text default null,
  p_consumer_user_id uuid default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.consumer_orders;
  v_listing public.consumer_listings;
  v_authorized boolean := false;
  v_result jsonb;
begin
  select * into v_order
  from public.consumer_orders
  where reservation_group_id = p_reservation_group_id
  order by created_at
  limit 1
  for update;

  if not found then raise exception 'Varausta ei löytynyt'; end if;

  select * into v_listing
  from public.consumer_listings
  where id = v_order.listing_id
  for update;

  v_authorized :=
    (p_consumer_user_id is not null and v_order.consumer_user_id = p_consumer_user_id)
    or
    (length(coalesce(p_cancellation_token_hash, '')) = 64
      and v_order.cancellation_token_hash = p_cancellation_token_hash);
  if not v_authorized then raise exception 'Varauksen peruutuslinkki tai kirjautuminen ei kelpaa'; end if;
  perform l.id from public.consumer_listings l where l.id in (select listing_id from public.consumer_orders where reservation_group_id = p_reservation_group_id) order by l.id for update;
  if exists (select 1 from public.consumer_listings l join public.consumer_orders o on o.listing_id = l.id where o.reservation_group_id = p_reservation_group_id and now() >= l.order_deadline) then raise exception 'Varausta ei voi enää perua tilausajan päätyttyä'; end if;
  if exists (
    select 1 from public.consumer_orders
    where reservation_group_id = p_reservation_group_id
      and status not in ('reserved', 'confirmed')
  ) then raise exception 'Varausta ei voi enää perua tässä vaiheessa'; end if;

  update public.consumer_listing_variants variants
  set available_units = variants.available_units + restored.unit_count,
      updated_at = now()
  from (
    select variant_id, sum(unit_count)::integer as unit_count
    from public.consumer_orders
    where reservation_group_id = p_reservation_group_id
    group by variant_id
  ) restored
  where variants.id = restored.variant_id;

  update public.consumer_orders
  set status = 'cancelled', cancellation_token_hash = null, updated_at = now()
  where reservation_group_id = p_reservation_group_id;

  update public.consumer_listings set status = 'published', updated_at = now()
  where id in (select listing_id from public.consumer_orders where reservation_group_id = p_reservation_group_id) and status = 'sold_out' and order_deadline > now();

  select jsonb_build_object(
    'reservationGroupId', p_reservation_group_id,
    'listingId', v_listing.id,
    'sellerUserId', v_listing.seller_user_id,
    'productName', v_listing.product_name,
    'consumerName', v_order.consumer_name,
    'orders', coalesce(jsonb_agg(to_jsonb(orders) order by orders.created_at), '[]'::jsonb)
  ) into v_result
  from public.consumer_orders orders
  where orders.reservation_group_id = p_reservation_group_id;

  return v_result;
end;
$$;
