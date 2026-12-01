alter table public.consumer_orders
  add column if not exists consumer_terms_version text,
  add column if not exists consumer_terms_accepted_at timestamptz;

comment on column public.consumer_orders.consumer_terms_version is
  'Kuluttajamyynnin ehtoversio, jonka varaaja hyväksyi varauksen yhteydessä.';
comment on column public.consumer_orders.consumer_terms_accepted_at is
  'Ajankohta, jolloin varaaja hyväksyi kuluttajamyynnin ehdot.';

create or replace function public.reserve_consumer_listing_multiple_with_terms(
  p_listing_id uuid,
  p_items jsonb,
  p_consumer_user_id uuid,
  p_name text,
  p_email text,
  p_phone text,
  p_note text default '',
  p_consumer_terms_version text default null,
  p_consumer_terms_accepted_at timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
  v_reservation_group_id uuid;
  v_terms_version text := nullif(trim(coalesce(p_consumer_terms_version, '')), '');
  v_terms_accepted_at timestamptz := coalesce(p_consumer_terms_accepted_at, now());
begin
  if v_terms_version is null then
    raise exception 'Kuluttajamyynnin käyttöehtojen hyväksyntä puuttuu';
  end if;

  v_result := public.reserve_consumer_listing_multiple(
    p_listing_id,
    p_items,
    p_consumer_user_id,
    p_name,
    p_email,
    p_phone,
    p_note
  );

  v_reservation_group_id := nullif(v_result ->> 'reservationGroupId', '')::uuid;
  if v_reservation_group_id is null then
    raise exception 'Varauksen hyväksyntätietojen tallennus epäonnistui';
  end if;

  update public.consumer_orders
  set consumer_terms_version = v_terms_version,
      consumer_terms_accepted_at = v_terms_accepted_at
  where reservation_group_id = v_reservation_group_id;

  if not found then
    raise exception 'Varauksen hyväksyntätietojen tallennus epäonnistui';
  end if;

  return v_result;
end;
$$;

revoke all on function public.reserve_consumer_listing_multiple_with_terms(uuid, jsonb, uuid, text, text, text, text, text, timestamptz) from public;
grant execute on function public.reserve_consumer_listing_multiple_with_terms(uuid, jsonb, uuid, text, text, text, text, text, timestamptz) to service_role;
