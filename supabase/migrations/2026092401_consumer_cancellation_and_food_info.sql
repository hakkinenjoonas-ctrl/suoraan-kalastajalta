-- Consumer cancellation tokens are stored only as SHA-256 hashes. The raw
-- token exists only in the confirmation link sent to a guest customer.
alter table public.consumer_orders
  add column if not exists cancellation_token_hash text;

create index if not exists consumer_orders_cancellation_token_idx
  on public.consumer_orders (reservation_group_id, cancellation_token_hash)
  where cancellation_token_hash is not null;

-- A listing explicitly records whether the product has been thawed so the
-- public food information never has to infer this from cold-storage fields.
alter table public.consumer_listings
  add column if not exists is_thawed boolean not null default false;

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
  if now() >= v_listing.order_deadline then raise exception 'Varausta ei voi enää perua tilausajan päätyttyä'; end if;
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

  if v_listing.status = 'sold_out' and v_listing.order_deadline > now() then
    update public.consumer_listings set status = 'published', updated_at = now()
    where id = v_listing.id;
  end if;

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

revoke all on function public.internal_cancel_consumer_reservation(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.internal_cancel_consumer_reservation(uuid, text, uuid) to service_role;
