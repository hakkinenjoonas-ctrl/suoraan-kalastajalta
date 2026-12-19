import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, beforeEach, afterAll, expect, it } from 'vitest';

let db;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create table buyer_offers(
    id int primary key, seller_user_id int, batch_id text, status text not null,
    species_summary text default 'Kuha', total_kilos numeric default 10,
    area text, spot text, fulfillment_status text);`);
  await db.exec(readFileSync(new URL('../../supabase/migrations/2026121902_atomic_wholesale_acceptance.sql', import.meta.url), 'utf8'));
}, 20000);
afterAll(async () => db.close());
beforeEach(async () => {
  await db.exec(`truncate buyer_offers;
    insert into buyer_offers(id,seller_user_id,batch_id,status) values
    (1,1,'A','reserved'),(2,1,'A','countered'),(3,1,' A ','sent'),(4,1,'A','viewed'),
    (5,2,'A','reserved'),(6,1,'B','reserved'),(7,1,null,'reserved'),(8,1,'','reserved');`);
});
const statuses = async () => (await db.query('select status from buyer_offers order by id')).rows.map(r => r.status);
const accept = id => db.query("update buyer_offers set status='accepted' where id=$1", [id]);

it('closes the lot atomically and leaves other batches and sellers alone', async () => {
  await accept(2);
  expect(await statuses()).toEqual(['sold','accepted','sold','sold','reserved','reserved','reserved','reserved']);
  await expect(accept(1)).rejects.toMatchObject({ code: 'PT409' });
  await accept(5);
  await accept(6);
  await accept(7);
  expect((await statuses()).slice(4)).toEqual(['accepted','accepted','accepted','sold']);
});

it('rolls back the entire sale if closing another offer fails', async () => {
  const before = await statuses();
  await db.exec("alter table buyer_offers add constraint simulate_failure check(id <> 2 or status <> 'sold')");
  try {
    await expect(accept(1)).rejects.toMatchObject({ code: '23514' });
    expect(await statuses()).toEqual(before);
  } finally {
    await db.exec('alter table buyer_offers drop constraint simulate_failure');
  }
});

it('rejects late buyer actions, skips a seller retry and permits fulfillment', async () => {
  await accept(1);
  for (const id of [1,2]) {
    for (const status of ['viewed','reserved','countered','rejected']) {
      await expect(db.query('update buyer_offers set status=$1 where id=$2', [status,id])).rejects.toMatchObject({ code: 'PT409' });
    }
  }
  expect((await db.query("update buyer_offers set status='accepted' where id=1 and status='reserved' returning id")).rows).toEqual([]);
  await db.exec("update buyer_offers set fulfillment_status='delivered' where id=1; update buyer_offers set status='cancelled' where id=2");
  expect((await statuses()).slice(0,2)).toEqual(['accepted','cancelled']);
});

it('prevents a second sale through a direct auction insert', async () => {
  await accept(1);
  await expect(db.exec("insert into buyer_offers(id,seller_user_id,batch_id,status) values(9,1,'A','accepted')")).rejects.toMatchObject({ code: '23505' });
});
