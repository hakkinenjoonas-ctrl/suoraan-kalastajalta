import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

const migration = (name) => readFileSync('supabase/migrations/' + name + '.sql', 'utf8');
function routine(sql, name) {
  const start = sql.indexOf('create or replace function public.' + name + '(');
  const end = sql.indexOf('$$;', start);
  if (start < 0 || end < 0) throw new Error('Missing function ' + name);
  return sql.slice(start, end + 3);
}

// Minimal local tables. The bid, extension, visibility and closing decisions all run in project SQL.
export async function auctionDb(people, buyers, reserve) {
  const db = new PGlite();
  await db.exec(`
    create schema auth;
    create function auth.uid() returns uuid language sql as $$ select current_setting('fixture.uid')::uuid $$;
    create function is_owner() returns boolean language sql as $$ select false $$;
    create table profiles(id uuid, company_name text, display_name text, email text, business_id text, address text,
      postcode text, city text, contact_email text, phone text, commercial_fishing_id text, bank_account_iban text, bank_bic text);
    create table buyers(id uuid, user_id uuid, is_active boolean, company_name text, contact_name text, email text,
      phone text, business_id text, delivery_address text, delivery_postcode text, delivery_city text,
      billing_address text, billing_postcode text, billing_city text, billing_email text);
    create function current_auction_buyer_id() returns uuid language sql as $$ select id from buyers where user_id=auth.uid() $$;
    create table auctions(id uuid primary key, seller_user_id uuid, batch_id text, status text, starts_at timestamptz,
      ends_at timestamptz, effective_end_at timestamptz, updated_at timestamptz, finalized_at timestamptz,
      starting_price_per_kg numeric, current_price_per_kg numeric, minimum_increment numeric, reserve_price_per_kg numeric,
      highest_bid_id uuid, winning_buyer_id uuid, resulting_buyer_offer_id uuid, species text, total_kilos numeric,
      total_quantity numeric, quantity_unit text, catch_date date, area text, municipality text, spot text, gear text,
      notes text, image_path text, delivery_method text, delivery_area text, delivery_destinations jsonb,
      earliest_delivery_date date, delivery_cost numeric, delivery_possible boolean, transport_mode text,
      origin_point_id uuid, transport_company_id uuid, cold_transport boolean);
    create table auction_bids(id uuid default gen_random_uuid(), auction_id uuid, buyer_id uuid,
      bidder_user_id uuid, amount_per_kg numeric, request_id uuid, unique(bidder_user_id, request_id));
    create table buyer_offers(id uuid default gen_random_uuid(), batch_id text, buyer_id uuid, buyer_email text,
      seller_user_id uuid, seller_name text, total_kilos numeric, price_per_kg numeric, sale_method text,
      species_summary text, area text, spot text, gear text, delivery_possible boolean, delivery_method text, transport_mode text,
      origin_point_id uuid, transport_company_id uuid, delivery_destinations text[], delivery_area text, delivery_cost numeric,
      delivery_destination_city text, earliest_delivery_date date, cold_transport boolean, notes text, status text,
      reserved_kilos numeric, fulfillment_status text, billing_status text, owner_commission_status text,
      buyer_delivery_address text, buyer_delivery_postcode text, buyer_delivery_city text, buyer_billing_address text,
      buyer_billing_postcode text, buyer_billing_city text, buyer_billing_email text, buyer_business_id text,
      seller_business_id text, seller_address text, seller_postcode text, seller_city text, seller_contact_email text,
      seller_email text, seller_phone text, seller_commercial_fishing_id text, seller_bank_account_iban text, seller_bank_bic text);
  `);
  const eligibility = migration('2026072202_restrict_auctions_by_delivery_city');
  await db.exec(routine(eligibility, 'auction_buyer_is_eligible'));
  await db.exec(routine(eligibility, 'place_auction_bid'));
  await db.exec(routine(migration('2026072211_support_crayfish_auction_units'), 'finalize_due_auctions'));
  await db.exec(
    routine(migration('2026072301_show_auction_delivery_date_and_cost'), 'list_visible_auctions'),
  );
  await db.query('insert into profiles select * from jsonb_populate_recordset(null::profiles,$1)', [
    JSON.stringify(people),
  ]);
  await db.query('insert into buyers select * from jsonb_populate_recordset(null::buyers,$1)', [
    JSON.stringify(buyers),
  ]);
  await db.query(
    `insert into auctions(id,seller_user_id,batch_id,status,starts_at,ends_at,effective_end_at,
    starting_price_per_kg,current_price_per_kg,minimum_increment,reserve_price_per_kg,species,total_kilos,total_quantity,
    quantity_unit,catch_date,area,gear,delivery_method,delivery_destinations)
    values(gen_random_uuid(),$1,'BID-42','open',now()-interval '1 hour',now()+interval '2 minutes',now()+interval '2 minutes',
      5,5,0.5,$2,'Kuha',10,10,'kg',current_date,'Saimaa','Verkko','Nouto','[]')`,
    [people[0].id, reserve],
  );
  return {
    close: () => db.close(),
    expire: () => db.exec("update auctions set effective_end_at=now()-interval '1 second'"),
    trades: async () => (await db.query('select * from buyer_offers')).rows,
    call: (user, name, args) =>
      db.transaction(async (tx) => {
        await tx.query("select set_config('fixture.uid',$1,true)", [user.id]);
        if (name === 'place_auction_bid')
          return (
            await tx.query('select place_auction_bid($1,$2,$3) as bid', [
              args.p_auction_id,
              args.p_amount_per_kg,
              args.p_request_id,
            ])
          ).rows[0].bid;
        if (name === 'finalize-auctions')
          return (await tx.query('select finalize_due_auctions() as "finalizedCount"')).rows[0];
        if (name === 'list_visible_auctions')
          return (await tx.query('select list_visible_auctions() as auctions')).rows[0].auctions;
        throw new Error(name);
      }),
  };
}
