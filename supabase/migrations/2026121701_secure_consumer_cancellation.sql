-- NULL is never a successful authorization, including guest reservations.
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

  perform l.id from public.consumer_listings l
  where l.id in (select listing_id from public.consumer_orders where reservation_group_id = p_reservation_group_id)
  order by l.id for update;

  select * into v_listing from public.consumer_listings where id = v_order.listing_id;

  v_authorized :=
    (p_consumer_user_id is not null and v_order.consumer_user_id = p_consumer_user_id)
    or
    (length(coalesce(p_cancellation_token_hash, '')) = 64
      and v_order.cancellation_token_hash = p_cancellation_token_hash);
  if v_authorized is not true then raise exception 'Varauksen peruutuslinkki tai kirjautuminen ei kelpaa'; end if;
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

-- Only the edge service may pass a consumer identity to the internal reservation APIs.
-- Public callers must go through its validated identity and confirmation flow.
do $$
declare v_signature text;
begin
  for v_signature in
    select p.oid::regprocedure::text
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'reserve_consumer_listing_guest', 'reserve_consumer_listing_multiple',
      'reserve_consumer_listing_multiple_with_terms', 'reserve_consumer_seller_basket_with_terms',
      'internal_cancel_consumer_reservation'
    )
  loop
    execute format('revoke all on function %s from public, anon, authenticated', v_signature);
    execute format('grant execute on function %s to service_role', v_signature);
  end loop;
end $$;
