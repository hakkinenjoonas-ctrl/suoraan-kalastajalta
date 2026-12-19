begin;

-- Keep distinct batch IDs separate even if two catches have identical details.
-- Only old rows without an ID use the legacy lot description.
create function public.wholesale_lot_key(batch text, species text, kilos numeric, water text, location text)
returns text language sql immutable set search_path = pg_catalog as $$
  select case when nullif(btrim(batch), '') is not null then 'batch:' || btrim(batch)
    else 'legacy:' || md5(jsonb_build_array(btrim(coalesce(species,'')), trim_scale(coalesce(kilos,0)),
      btrim(coalesce(water,'')), btrim(coalesce(location,'')))::text) end
$$;

-- Also covers auction winners inserted directly. Fail rather than rewrite past trades.
create unique index buyer_offers_one_accepted_per_lot on public.buyer_offers
  (seller_user_id, public.wholesale_lot_key(batch_id, species_summary, total_kilos, area, spot))
  where status = 'accepted';

create function public.guard_wholesale_transition() returns trigger
language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  lot text := public.wholesale_lot_key(new.batch_id,new.species_summary,new.total_kilos,new.area,new.spot);
begin
  if tg_op = 'UPDATE' then
    if old.status = 'accepted' and (new.status is distinct from old.status
        or new.seller_user_id is distinct from old.seller_user_id
        or lot <> public.wholesale_lot_key(old.batch_id,old.species_summary,old.total_kilos,old.area,old.spot)) then
      raise exception 'Hyväksyttyä kauppaa ei voi avata uudelleen.' using errcode = 'PT409';
    end if;
    if new.status is not distinct from old.status then
      return new;
    end if;
    if (new.status in ('viewed','reserved','countered') and old.status not in ('sent','viewed'))
       or (new.status = 'accepted' and old.status not in ('reserved','countered'))
       or (old.status = 'sold' and new.status <> 'cancelled')
       or old.status in ('expired','cancelled','rejected') then
      raise exception 'Tarjouksen tila on muuttunut. Päivitä näkymä.' using errcode = 'PT409';
    end if;
  end if;

  if new.status = 'accepted' then
    if new.seller_user_id is null then raise exception 'Myyjä puuttuu'; end if;
    -- The caller already holds a row lock. Never wait here for a competing
    -- acceptance that needs our row to finish closing the other offers.
    if not pg_try_advisory_xact_lock(hashtextextended(new.seller_user_id::text || ':' || lot, 0)) then
      raise exception 'Erän kauppaa käsitellään parhaillaan.' using errcode = 'PT409';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_wholesale_transition before insert or update on public.buyer_offers
for each row execute function public.guard_wholesale_transition();

-- Run in the seller's transaction. Any failure rolls the acceptance back too.
create function public.close_wholesale_competitors() returns trigger
language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  update public.buyer_offers o set status = 'sold'
    where o.seller_user_id = new.seller_user_id and o.id <> new.id
      and o.status in ('sent','viewed','reserved','countered')
      and public.wholesale_lot_key(o.batch_id,o.species_summary,o.total_kilos,o.area,o.spot)
        = public.wholesale_lot_key(new.batch_id,new.species_summary,new.total_kilos,new.area,new.spot);
  return new;
end;
$$;

create trigger close_wholesale_competitors after update of status on public.buyer_offers
for each row when (new.status = 'accepted' and old.status is distinct from new.status)
execute function public.close_wholesale_competitors();

revoke all on function public.guard_wholesale_transition() from public;
revoke all on function public.close_wholesale_competitors() from public;
commit;
