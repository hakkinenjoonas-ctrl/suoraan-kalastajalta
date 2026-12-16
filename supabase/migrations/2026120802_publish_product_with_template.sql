-- Publishing and optional template creation succeed together or roll back together.
create or replace function public.publish_consumer_product_with_template(
  p_data jsonb, p_template jsonb default null, p_image_url text default null
) returns jsonb
language plpgsql security invoker set search_path = public, auth as $$
declare
  v_id uuid;
  v_template_id uuid;
begin
  if auth.uid() is null then raise exception 'Kirjautuminen vaaditaan'; end if;
  if p_data->>'saleQuantityMode' = 'kg' then
    v_id := public.publish_consumer_product_by_weight(p_data);
  else
    v_id := public.publish_consumer_product(p_data);
  end if;
  if nullif(btrim(p_image_url), '') is not null then
    update public.consumer_listings set image_url = p_image_url
    where id = v_id and seller_user_id = auth.uid();
    if not found then raise exception 'Ilmoituksen kuvan tallentaminen epäonnistui'; end if;
  end if;
  if p_template is not null then
    insert into public.consumer_product_templates(owner_user_id, name, data, image_url)
    values(auth.uid(), btrim(p_data->>'productName'), p_template, nullif(btrim(p_image_url), ''))
    returning id into v_template_id;
  end if;
  return jsonb_build_object('listingId', v_id, 'templateId', v_template_id);
end;
$$;
revoke all on function public.publish_consumer_product_with_template(jsonb,jsonb,text) from public, anon;
grant execute on function public.publish_consumer_product_with_template(jsonb,jsonb,text) to authenticated;
