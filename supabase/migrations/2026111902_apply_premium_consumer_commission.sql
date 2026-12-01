-- Lock the consumer-sales commission at reservation time.
-- Premium fishers pay 5%; all other fishers pay 8%. Existing orders retain
-- the rate that was already stored for them.
create or replace function public.apply_consumer_order_commission()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_has_fisher_premium boolean := false;
begin
  if tg_op = 'INSERT' then
    select public.has_fisher_premium(new.seller_user_id)
      into v_has_fisher_premium;

    new.commission_rate := case
      when coalesce(v_has_fisher_premium, false) then 0.05
      else 0.08
    end;
  else
    new.commission_rate := old.commission_rate;
  end if;

  new.commission_amount := round(new.net_trade_value * new.commission_rate, 2);
  return new;
end;
$$;
