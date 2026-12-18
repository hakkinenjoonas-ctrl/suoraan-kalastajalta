import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, beforeEach, afterEach, afterAll, describe, expect, it } from 'vitest';
const sql = name => readFileSync(new URL(`../../supabase/migrations/${name}`, import.meta.url), 'utf8');
const id = n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
let db;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $f$;
    grant usage on schema public, auth to authenticated;
    create table profiles(id uuid primary key);
    create table consumer_listings(id uuid primary key, seller_user_id uuid,status text,order_deadline timestamptz,product_name text,updated_at timestamptz);
    create table consumer_listing_variants(id uuid primary key,listing_id uuid,available_units integer,updated_at timestamptz);
    create table consumer_orders(id uuid primary key,reservation_group_id uuid,listing_id uuid,variant_id uuid,consumer_user_id uuid,consumer_name text,cancellation_token_hash text,status text,unit_count integer,created_at timestamptz,updated_at timestamptz);
    insert into profiles values('${id(90)}'),('${id(91)}');`);
  await db.exec(sql('2026120801_consumer_product_templates.sql'));
  // Reproduce production's cancellation function, then apply the fix under test.
  const old = sql('2026121401_consumer_seller_basket.sql');
  await db.exec(old.slice(old.indexOf('create or replace function public.internal_cancel')));
  await db.exec(`revoke all on function internal_cancel_consumer_reservation(uuid,text,uuid) from public; grant execute on function internal_cancel_consumer_reservation(uuid,text,uuid) to service_role;`);
  await db.exec(sql('2026121701_secure_consumer_cancellation.sql'));
}, 30000);
beforeEach(async () => {
  await db.exec(`begin;
    insert into consumer_listings values ('${id(1)}','${id(90)}','sold_out',now()+interval '1 day','Mäti',now()),('${id(2)}','${id(90)}','sold_out',now()+interval '1 day','Muikku',now());
    insert into consumer_listing_variants values ('${id(11)}','${id(1)}',0,now()),('${id(12)}','${id(2)}',0,now());
    insert into consumer_orders values ('${id(21)}','${id(30)}','${id(1)}','${id(11)}',null,'Testi',repeat('a',64),'reserved',2,now(),now()),('${id(22)}','${id(30)}','${id(2)}','${id(12)}',null,'Testi',repeat('a',64),'reserved',3,now(),now());`);
});
afterEach(async () => { await db.exec('rollback'); });
afterAll(async () => { await db.close(); });
const cancel = (hash = null, user = null) => db.query('select internal_cancel_consumer_reservation($1,$2,$3)', [id(30), hash, user]);
describe('consumer cancellation SQL authorization and inventory', () => {
  it('reproduces the guest identity bypass in the previous SQL function', async () => {
    const old = sql('2026121401_consumer_seller_basket.sql');
    await db.exec(old.slice(old.indexOf('create or replace function public.internal_cancel')));
    await cancel(null,id(91));
    expect((await db.query("select count(*)::int as n from consumer_orders where status='cancelled'")).rows[0].n).toBe(2);
    // afterEach rolls the historical function back to the fixed version.
  });
  it('revokes direct reservation RPC access while preserving service access', async () => {
    await db.exec(`create function reserve_consumer_listing_multiple_with_terms() returns jsonb language sql as $f$ select '{}'::jsonb $f$;
      grant execute on function reserve_consumer_listing_multiple_with_terms() to anon,authenticated;`);
    await db.exec(sql('2026121701_secure_consumer_cancellation.sql'));
    const result = await db.query(`select has_function_privilege('anon','reserve_consumer_listing_multiple_with_terms()','EXECUTE') as anon,
      has_function_privilege('authenticated','reserve_consumer_listing_multiple_with_terms()','EXECUTE') as authenticated,
      has_function_privilege('service_role','reserve_consumer_listing_multiple_with_terms()','EXECUTE') as service`);
    expect(result.rows[0]).toEqual({anon:false,authenticated:false,service:true});
  });
  it('rejects a logged-in stranger cancelling a guest reservation without its token', async () => {
    await expect(cancel(null,id(91))).rejects.toThrow('ei kelpaa');
  });
  it('rejects a logged-in stranger even with a wrong token', async () => {
    await expect(cancel('b'.repeat(64),id(91))).rejects.toThrow('ei kelpaa');
  });
  it('rejects an anonymous caller with a wrong token', async () => {
    await expect(cancel('b'.repeat(64))).rejects.toThrow('ei kelpaa');
  });
  it('does not treat a missing stored token as a match', async () => {
    await db.exec('update consumer_orders set cancellation_token_hash=null');
    await expect(cancel('b'.repeat(64))).rejects.toThrow('ei kelpaa');
  });
  it('allows the valid guest token and restores all product stocks and sale states', async () => {
    await cancel('a'.repeat(64));
    expect((await db.query('select available_units from consumer_listing_variants order by id')).rows.map(x=>x.available_units)).toEqual([2,3]);
    expect((await db.query("select count(*)::int as n from consumer_listings where status='published'")).rows[0].n).toBe(2);
    await expect(cancel('a'.repeat(64))).rejects.toThrow('ei kelpaa');
  });
  it('allows the reservation owner without a guest token', async () => {
    await db.query('update consumer_orders set consumer_user_id=$1',[id(90)]);
    await cancel(null,id(90));
    expect((await db.query("select count(*)::int as n from consumer_orders where status='cancelled'")).rows[0].n).toBe(2);
  });
  it('rejects the whole cancellation if any product deadline has passed', async () => {
    await db.query("update consumer_listings set order_deadline=now()-interval '1 minute' where id=$1",[id(2)]);
    await expect(cancel('a'.repeat(64))).rejects.toThrow('tilausajan');
  });
  it('does not allow authenticated clients to invoke the internal cancellation RPC', async () => {
    await db.exec('set local role authenticated');
    await expect(cancel('a'.repeat(64))).rejects.toThrow('permission denied');
  });
});
describe('seller product template RLS', () => {
  const asSeller = async user => {
    await db.exec('set local role authenticated');
    await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user]);
  };
  it('allows reading an own template but hides it from another seller', async () => {
    await db.query("insert into consumer_product_templates(owner_user_id,name,data) values($1,'Mäti','{}')",[id(90)]);
    await asSeller(id(91));
    expect((await db.query('select * from consumer_product_templates')).rows).toHaveLength(0);
    await db.query("select set_config('request.jwt.claim.sub',$1,true)",[id(90)]);
    expect((await db.query('select * from consumer_product_templates')).rows).toHaveLength(1);
  });
  it('blocks saving a template as another seller', async () => {
    await asSeller(id(91));
    await expect(db.query("insert into consumer_product_templates(owner_user_id,name,data) values($1,'Mäti','{}')",[id(90)])).rejects.toThrow('row-level security');
  });
});

describe('consumer basket, VAT and Premium commission SQL', () => {
  beforeEach(async () => {
    await db.exec(`
      alter table profiles add role text, add is_active boolean, add fisher_premium_admin_enabled boolean,
        add fisher_premium_pilot_expires_at timestamptz, add apple_subscription_status text,
        add apple_subscription_expires_at timestamptz, add google_play_subscription_status text,
        add google_play_subscription_expires_at timestamptz;
      alter table consumer_listings add vat_rate numeric default 0.135;
      alter table consumer_listing_variants add sale_unit_type text default 'piece', add label text default '300 g',
        add unit_price_including_vat numeric default 113.50, add price_per_kg_including_vat numeric,
        add min_weight_kg numeric, add max_weight_kg numeric, add package_size_kg numeric;
      alter table consumer_orders alter id set default gen_random_uuid(), alter status set default 'reserved',
        alter created_at set default now(), add seller_user_id uuid, add consumer_email text, add consumer_phone text,
        add consumer_note text, add sale_unit_type text, add variant_label text, add package_count integer,
        add package_price_including_vat numeric, add estimated_weight_kg numeric, add total_including_vat numeric,
        add vat_rate numeric, add net_trade_value numeric, add vat_amount numeric, add commission_rate numeric, add commission_amount numeric;
      update consumer_listings set status='published';
      update consumer_listing_variants set available_units=2;
    `);
    const premium = sql('2026081501_add_apple_fisher_premium.sql');
    await db.exec(premium.slice(premium.indexOf('create or replace function public.has_fisher_premium')));
    await db.exec(sql('2026111902_apply_premium_consumer_commission.sql'));
    await db.exec('create trigger commission before insert or update on consumer_orders for each row execute function apply_consumer_order_commission()');
    const reserve = sql('2026091701_add_consumer_crayfish_piece_sales.sql');
    await db.exec(reserve.slice(reserve.indexOf('create or replace function public.reserve_consumer_listing_multiple('),
      reserve.indexOf('create or replace function public.consumer_listing_committed_pieces(')));
    await db.exec(sql('2026112201_record_consumer_reservation_terms.sql'));
    const basket = sql('2026121401_consumer_seller_basket.sql');
    await db.exec(basket.slice(0, basket.indexOf('create or replace function public.internal_cancel')));
  });
  const reserve = (count = 1, terms = '2026-12-18') => db.query(
    "select reserve_consumer_seller_basket_with_terms($1,$2,null,'Testi','test@example.invalid','0400000000','',$3,now()) as result",
    [id(1), JSON.stringify([1, 2].map(n => ({ listingId: id(n), variantId: id(n + 10), unitCount: n === 1 ? 1 : count }))), terms]);
  const stock = async () => (await db.query('select available_units from consumer_listing_variants order by id')).rows.map(row => row.available_units);

  it.each([
    ["apple_subscription_status='ACTIVE', apple_subscription_expires_at=now()+interval '1 day'", 5],
    ["google_play_subscription_status='SUBSCRIPTION_STATE_ACTIVE', google_play_subscription_expires_at=now()+interval '1 day'", 5],
    ["fisher_premium_pilot_expires_at=now()-interval '1 day'", 8],
    ["apple_subscription_status='ACTIVE', apple_subscription_expires_at=now()-interval '1 day'", 8],
  ])('locks commission on both lines for %s', async (profile, commission) => {
    await db.exec('update profiles set ' + profile);
    const { reservationGroupId, orders } = (await reserve()).rows[0].result;
    expect(orders).toHaveLength(2);
    for (const order of orders) expect(order).toMatchObject({
      reservation_group_id: reservationGroupId, consumer_terms_version: '2026-12-18',
      net_trade_value: 100, vat_amount: 13.5, total_including_vat: 113.5, commission_amount: commission,
    });
    expect(await stock()).toEqual([1, 1]);
    await db.exec("update profiles set apple_subscription_status=null, google_play_subscription_status=null, fisher_premium_admin_enabled=" + (commission === 8));
    const updated = await db.query("update consumer_orders set cancellation_token_hash=repeat('b',64) where reservation_group_id=$1 returning commission_amount::int as amount", [reservationGroupId]);
    expect(updated.rows.map(r => r.amount)).toEqual([commission, commission]);
    await db.query('select internal_cancel_consumer_reservation($1,$2,null)', [reservationGroupId, 'b'.repeat(64)]);
    expect(await stock()).toEqual([2, 2]);
  });
  it('rejects different sellers', async () => {
    await db.query('update consumer_listings set seller_user_id=$1 where id=$2', [id(91), id(2)]);
    await expect(reserve()).rejects.toThrow('saman kalastajan');
  });
  it('rolls back the first line when the second has insufficient stock', async () => {
    await db.exec('savepoint checkout');
    await expect(reserve(3)).rejects.toThrow('riittävästi');
    await db.exec('rollback to checkout');
    expect(await stock()).toEqual([2, 2]);
    expect((await db.query('select * from consumer_orders')).rows).toHaveLength(2);
  });
  it('rejects missing terms', async () => {
    await expect(reserve(1, '')).rejects.toThrow('hyväksyntä puuttuu');
  });
});
