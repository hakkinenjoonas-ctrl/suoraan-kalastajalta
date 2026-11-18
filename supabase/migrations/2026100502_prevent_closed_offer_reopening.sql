-- A closed offer must not be reopened through an intermediate rejected/cancelled state.
create or replace function public.enforce_buyer_offer_deadline()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := statement_timestamp();
    return new;
  end if;

  if new.created_at is distinct from old.created_at
    or new.sale_method is distinct from old.sale_method then
    raise exception 'Tarjouksen lähetysaikaa tai myyntitapaa ei voi muuttaa';
  end if;

  if old.sale_method = 'fixed_price'
    and (old.status in ('expired', 'rejected', 'cancelled')
      or (old.status in ('sent', 'viewed') and old.created_at + interval '48 hours' <= clock_timestamp()))
    and new.status in ('sent', 'viewed', 'countered', 'reserved', 'accepted')
  then
    raise exception 'Tarjous on päättynyt tai vanhentunut (voimassa 48 tuntia). Lähetä uusi tarjous.';
  end if;
  return new;
end;
$$;
