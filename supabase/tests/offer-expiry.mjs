// Run: node supabase/tests/offer-expiry.mjs /path/to/@electric-sql/pglite/dist/index.js
// Isolated PostgreSQL harness: stub only auth and scheduling, execute real triggers.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const { PGlite } = await import(process.argv[2]);
const db = new PGlite();
const migration = readFileSync(new URL("../migrations/2026100501_expire_unanswered_buyer_offers.sql", import.meta.url), "utf8");
const fields = [...new Set([...migration.matchAll(/(?:new|old)\.([a-z_]+)/g)].map((m) => m[1]))];
const columns = fields.map((name) => `${name} ${["created_at", "updated_at"].includes(name) ? "timestamptz" : "text"}`).join(",");
await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema auth;
  create function auth.uid() returns text language sql as $$ select nullif(current_setting('test.uid', true), '') $$;
  create function public.is_owner() returns boolean language sql as $$ select auth.uid() = 'owner' $$;
  create function public.current_user_email() returns text language sql as $$ select 'buyer@example.com'::text $$;
  create function public.current_profile_buyer_id() returns text language sql as $$ select 'buyer'::text $$;
  create table public.buyer_offers (id text primary key, ${columns});
  insert into buyer_offers(id,status,sale_method,created_at,seller_user_id,buyer_id,buyer_email)
  select status,status,'fixed_price',now()-interval '49 hours','seller','buyer','buyer@example.com'
  from unnest(array['sent','viewed','countered','reserved','accepted','sold']) status;
  insert into buyer_offers(id,status,sale_method,created_at,seller_user_id,buyer_id,buyer_email)
  values ('fresh','sent','fixed_price',now()-interval '47 hours','seller','buyer','buyer@example.com'),
         ('auction','sent','auction',now()-interval '49 hours','seller','buyer','buyer@example.com');
`);
// Install the original authorization trigger before applying the migration.
await db.exec(readFileSync(new URL("../migrations/2026061501_fix_buyer_offer_timestamp_trigger.sql", import.meta.url), "utf8"));
await db.exec(`create trigger buyer_offer_update_guard before update on buyer_offers for each row execute function guard_buyer_offer_updates()`);
await db.exec(migration.replace(/create extension if not exists pg_cron;[\s\S]*?commit;/, "commit;"));
await db.exec(readFileSync(new URL("../migrations/2026100502_prevent_closed_offer_reopening.sql", import.meta.url), "utf8"));
let states = Object.fromEntries((await db.query("select id,status from buyer_offers")).rows.map((r) => [r.id,r.status]));
assert.equal(states.sent, "expired"); assert.equal(states.viewed, "expired");
for (const status of ["countered","reserved","accepted","sold"]) assert.equal(states[status],status);
assert.equal(states.fresh,"sent"); assert.equal(states.auction,"sent");
await db.exec("set test.uid = 'buyer'");
for (const status of ["viewed","countered","reserved","accepted","sent"]) {
  await assert.rejects(db.exec(`update buyer_offers set status='${status}' where id='sent'`), /vanhentunut/);
}
await assert.rejects(db.exec("update buyer_offers set created_at=now() where id='fresh'"), /lähetysaikaa/);
await assert.rejects(db.exec("update buyer_offers set sale_method='auction' where id='sent'"), /myyntitapaa/);
await db.exec("update buyer_offers set status='reserved' where id='fresh'");
await db.exec("set test.uid = 'seller'; update buyer_offers set status='accepted' where id='reserved'");
await assert.rejects(db.exec("update buyer_offers set status='accepted' where id='sent'"), /vanhentunut/);
await db.exec("update buyer_offers set status='rejected' where id='sent'");
await assert.rejects(db.exec("update buyer_offers set status='reserved' where id='sent'"), /vanhentunut/);
// A stale open row before the next cron run must also reject purchases.
await db.exec("alter table buyer_offers disable trigger aaa_enforce_buyer_offer_deadline");
await db.exec("insert into buyer_offers(id,status,sale_method,created_at,seller_user_id,buyer_id,buyer_email) values ('overdue','viewed','fixed_price',now()-interval '49 hours','seller','buyer','buyer@example.com')");
await db.exec("alter table buyer_offers enable trigger aaa_enforce_buyer_offer_deadline; set test.uid = 'buyer'");
await assert.rejects(db.exec("update buyer_offers set status='reserved' where id='overdue'"), /vanhentunut/);
await db.exec("set test.uid = ''; select expire_unanswered_buyer_offers()");
assert.equal((await db.query("select status from buyer_offers where id='overdue'")).rows[0].status,"expired");
await db.exec("insert into buyer_offers(id,status,sale_method,created_at) values ('new','sent','fixed_price',now()+interval '1 year')");
assert.equal((await db.query("select abs(extract(epoch from created_at-now())) < 5 as correct from buyer_offers where id='new'")).rows[0].correct,true);
await db.close();
console.log("PASS: backfill, preserved trades, valid purchases, stale purchases, reopening, timestamp protection, scheduled expiry and insert clock");
