begin;
alter table public.buyer_offers add column if not exists shipment_date date;

create or replace function public.guard_offer_shipment_date()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.shipment_date is distinct from old.shipment_date
    and not (coalesce(public.is_owner(), false) or coalesce(old.seller_user_id = auth.uid(), false) or coalesce(auth.role(), '') = 'service_role') then
    raise exception 'Only the seller can change the shipment date';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_offer_shipment_date on public.buyer_offers;
create trigger guard_offer_shipment_date before update on public.buyer_offers
for each row execute function public.guard_offer_shipment_date();
commit;
