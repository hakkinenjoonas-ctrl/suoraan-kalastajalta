-- Each stock unit is 0.1 kg, so existing row locking and cancellation restore
-- the exact same integer units. Prices need three decimal places per stock unit
-- to preserve a kilogram price expressed to the nearest cent.
alter table public.consumer_listing_variants alter column unit_price_including_vat type numeric(12,3);
alter table public.consumer_orders alter column package_price_including_vat type numeric(12,3);

create or replace function public.publish_consumer_product_by_weight(p_data jsonb)
returns uuid language plpgsql security definer set search_path = public, auth as $$
declare
  v_kg numeric;
  v_price numeric;
begin
  begin
    v_kg := replace(p_data->>'quantity', ',', '.')::numeric;
    v_price := replace(p_data->>'price', ',', '.')::numeric;
  exception when invalid_text_representation then
    raise exception 'Tarkista myytävä määrä ja kilohinta';
  end;
  if v_kg is null or v_kg < 0.1 or v_kg > 10000000 or v_kg * 10 <> trunc(v_kg * 10)
     or v_price is null or v_price <= 0 or v_price > 10000000 or v_price * 100 <> trunc(v_price * 100) then
    raise exception 'Anna määrä 0,1 kg:n ja kilohinta sentin tarkkuudella';
  end if;
  return public.publish_consumer_product(p_data || jsonb_build_object(
    'quantity', (v_kg * 10)::integer,
    'price', v_price / 10,
    'unitLabel', '0,1 kg (painotuote)'
  ));
end;
$$;
revoke all on function public.publish_consumer_product_by_weight(jsonb) from public, anon;
grant execute on function public.publish_consumer_product_by_weight(jsonb) to authenticated;
