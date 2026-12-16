-- Allow sellers to provide food information by another means before purchase.
-- Preserve the rest of the deployed function, including its access controls.
do $$
declare
  definition text;
  old_check text := '  if v_category = ''food'' and (v_fi = '''' or v_sv = '''') then raise exception ''Tuotetiedot vaaditaan suomeksi ja ruotsiksi''; end if;';
begin
  select pg_get_functiondef('public.publish_consumer_product(jsonb)'::regprocedure) into definition;
  if position(old_check in definition) = 0 then
    if position('Tuotetiedot vaaditaan suomeksi ja ruotsiksi' in definition) > 0 then
      raise exception 'publish_consumer_product validation differs from the expected definition';
    end if;
    return;
  end if;
  execute replace(definition, old_check, '');
end;
$$;
