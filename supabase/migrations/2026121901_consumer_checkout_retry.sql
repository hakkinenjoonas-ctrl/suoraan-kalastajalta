-- Only the checkout service may claim a request. No contact details or tokens
-- are copied into this table. One claim covers the whole multi-product basket.
create table public.consumer_checkout_requests (
  request_key text primary key,
  payload_hash text not null,
  reservation_group_id uuid
);
alter table public.consumer_checkout_requests enable row level security;
revoke all on public.consumer_checkout_requests from public, anon, authenticated;

create function public.reserve_consumer_checkout_once(
  p_listing_id uuid, p_items jsonb, p_consumer_user_id uuid,
  p_name text, p_email text, p_phone text, p_note text,
  p_consumer_terms_version text, p_consumer_terms_accepted_at timestamptz,
  p_request_id uuid, p_token_hash text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  fingerprint text;
  claim_key text;
  previous public.consumer_checkout_requests%rowtype;
  result jsonb;
  group_id uuid;
  lines jsonb;
begin
  if p_consumer_terms_accepted_at is null or p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Varauksen tiedot ovat puutteelliset';
  end if;
  select encode(sha256(convert_to(jsonb_build_array(
    p_listing_id, p_consumer_user_id, p_name, p_email, p_phone, p_note,
    p_consumer_terms_version, jsonb_agg(item order by item)
  )::text, 'UTF8')), 'hex') into fingerprint
  from jsonb_array_elements(p_items) item;

  -- Old clients send the original acceptance timestamp when resending a form.
  claim_key := coalesce(p_request_id::text,
    'legacy:' || fingerprint || ':' || extract(epoch from p_consumer_terms_accepted_at)::text);
  -- Unique insertion waits for a concurrent checkout to commit or roll back.
  -- If reservation fails, the claim rolls back in the same transaction.
  insert into public.consumer_checkout_requests(request_key, payload_hash)
    values (claim_key, fingerprint) on conflict (request_key) do nothing;
  if not found then
    select * into strict previous from public.consumer_checkout_requests where request_key = claim_key;
    if previous.payload_hash <> fingerprint then
      raise exception 'Varauspyynnön tiedot ovat muuttuneet';
    end if;
    select jsonb_agg(jsonb_build_object('variant_id', o.variant_id,
      'total_including_vat', o.total_including_vat) order by o.created_at, o.id)
    into lines from public.consumer_orders o
    where o.reservation_group_id = previous.reservation_group_id
    having bool_and(o.status not in ('cancelled', 'expired'));
    if lines is null then
      raise exception 'Aiempi varaus ei ole enää voimassa' using errcode = 'P4001';
    end if;
    return jsonb_build_object('reservationGroupId', previous.reservation_group_id,
      'orders', lines, 'replayed', true);
  end if;

  result := public.reserve_consumer_seller_basket_with_terms(
    p_listing_id, p_items, p_consumer_user_id, p_name, p_email, p_phone, p_note,
    p_consumer_terms_version, p_consumer_terms_accepted_at);
  group_id := (result->>'reservationGroupId')::uuid;
  update public.consumer_orders set cancellation_token_hash = p_token_hash
    where reservation_group_id = group_id;
  if not found then raise exception 'Varauksen tallennus epäonnistui'; end if;
  update public.consumer_checkout_requests set reservation_group_id = group_id where request_key = claim_key;
  return result;
end;
$$;
revoke all on function public.reserve_consumer_checkout_once(uuid,jsonb,uuid,text,text,text,text,text,timestamptz,uuid,text) from public,anon,authenticated;
grant execute on function public.reserve_consumer_checkout_once(uuid,jsonb,uuid,text,text,text,text,text,timestamptz,uuid,text) to service_role;
