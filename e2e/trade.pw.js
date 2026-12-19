import { offersShareSameLot } from '../src/lib/offerLogic.js';
import { auctionDb } from './auctionDb.js';
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import {
  buildBuyerOfferActionUpdate,
  canBuyerAccessOffer,
  canManageFulfillment,
} from '../supabase/functions/_shared/buyerOfferAction.js';
import { buildBuyerReport } from '../supabase/functions/_shared/buyerReport.js';

const id = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const storageKey =
  'sb-' +
  readFileSync('src/lib/supabase.js', 'utf8').match(/https:\/\/([a-z]+)\.supabase/)[1] +
  '-auth-token';
const people = ['Testikalastaja', 'Tukku A', 'Tukku B'].map((name, i) => ({
  id: id(i + 1),
  role: i ? 'buyer' : 'member',
  is_active: true,
  display_name: name,
  company_name: name,
  email: 'test' + i + '@example.invalid',
  business_id: '1234567-' + i,
  phone: '0400000000',
  city: 'Imatra',
  postcode: '55100',
  address: 'Tori 1',
  commercial_fishing_id: 'TEST',
  delivery_city: 'Imatra',
  delivery_postcode: '55100',
  delivery_address: 'Tori 1',
  billing_city: 'Imatra',
  billing_postcode: '55100',
  billing_address: 'Tori 1',
  billing_email: 'invoice' + i + '@example.invalid',
  bank_account_iban: 'FI2112345600000785',
  bank_bic: 'NDEAFIHH',
  fisher_premium_admin_enabled: !i,
  buyer_id: i ? id(10 + i) : null,
}));
const buyers = people
  .slice(1)
  .map((p) => ({ ...p, id: p.buyer_id, user_id: p.id, contact_name: p.display_name }));
function initialOffers() {
  return buyers.map((buyer, i) => ({
    id: id(21 + i),
    buyer_id: buyer.id,
    buyer_email: buyer.email,
    buyer_name: buyer.company_name,
    seller_user_id: people[0].id,
    seller_name: people[0].display_name,
    batch_id: 'TEST-42',
    status: 'sent',
    total_kilos: 10,
    price_per_kg: 6,
    sale_method: 'fixed_price',
    species_summary: 'Kuha: 10 kg · Hinta ALV 0 % 6 € / kg',
    created_at: new Date().toISOString(),
    delivery_method: 'Nouto',
    area: 'Saimaa',
    gear: 'Verkko',
  }));
}
test.use({ locale: 'fi' });
// These pages have independent sessions, so Playwright's page fixture does not own them.
// Stop background requests before the next scenario or closing its PGlite database.
async function closeSessions(browser) {
  await Promise.all(browser.contexts().map(context => context.close()));
}
test.afterEach(async ({ browser }) => closeSessions(browser));

async function login(browser, baseURL, i, state) {
  const { viewport, isMobile, hasTouch } = test.info().project.use;
  const page = await browser.newPage({ locale: 'fi', serviceWorkers: 'block', viewport, isMobile, hasTouch });
  expect(page.viewportSize()).toEqual(viewport);
  const p = { ...people[i], ...state.profile };
  await page.context().routeWebSocket('**/*', () => {});
  await page.addInitScript(
    ({ key, user }) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          user,
          access_token: 'test.local.session',
          refresh_token: 'local',
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          token_type: 'bearer',
        }),
      ),
    {
      key: storageKey,
      user: { id: p.id, email: p.email, user_metadata: {}, app_metadata: {}, role: 'authenticated' },
    },
  );
  page.on('dialog', (d) => d.accept());
  await page.exposeFunction('recordUnhandled', (message) => state.errors.push(message));
  await page.addInitScript(() => {
    window.addEventListener('unhandledrejection', (event) => window.recordUnhandled(event.reason?.stack || String(event.reason)));
    window.addEventListener('error', (event) => window.recordUnhandled(event.error?.stack || event.message));
  });
  // As in the consumer tests, still fail on unhandled errors when Firefox
  // reports a caught Supabase session refresh lock attempt.
  page.on('pageerror', (e) => {
    if (
      !/^Acquiring an exclusive Navigator LockManager lock "lock:sb-[a-z]+-auth-token" immediately failed$/.test(
        e.message,
      )
    )
      state.errors.push(e.stack || e.message);
  });
  await page.context().route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname,
      name = path.split('/').pop();
    if (url.origin === baseURL && req.method() === 'GET') return route.continue();
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS,HEAD,PUT',
      'access-control-allow-headers': req.headers()['access-control-request-headers'] || '*',
    };
    const reply = (json, status = 200) => route.fulfill({ headers, json, status });
    if (req.method() === 'OPTIONS') return reply({});
    const body = req.postData() ? req.postDataJSON() : {};
    if (state.db && ['list_visible_auctions', 'place_auction_bid', 'finalize-auctions'].includes(name)) {
      try {
        const result = await state.db.call(p, name, body);
        if (result?.finalizedCount) state.offers = await state.db.trades();
        return reply(result);
      } catch (e) {
        if (!e.message.includes('minimihinnan')) state.errors.push(e.message);
        return reply({ message: e.message }, 400);
      }
    }
    if (name === 'buyer-offer-action') {
      const offer = state.offers.find((o) => o.id === body.offerId);
      const buyer = buyers[i - 1];
      if (
        !offer ||
        !(body.action === 'update_fulfillment'
          ? canManageFulfillment(offer, p, buyer)
          : canBuyerAccessOffer(offer, buyer, p))
      )
        return reply({ error: 'Forbidden' }, 403);
      Object.assign(offer, buildBuyerOfferActionUpdate(body.action, offer, body));
      return reply({ ok: true, offer });
    }
    if (name === 'buyer-report') {
      const report = buildBuyerReport(
        state.offers.filter((o) => o.buyer_id === p.buyer_id),
        buyers[i - 1],
      );
      return reply({ ok: true, report });
    }
    if (name === 'send-push-notification') {
      if (body.eventType === 'offer_accepted') state.notices = (state.notices || 0) + 1;
      if (body.eventType === 'shipment_marked') state.shipment = body;
      return reply({ ok: true });
    }
    if (name === 'send-seller-invoice-email') {
      if (body.emailMode === 'buyer') state.invoices.push(body);
      return reply({ ok: true });
    }

    if (path === '/auth/v1/user') return reply(p);
    const single = req.headers().accept?.includes('object');
    let rows = [];
    if (name === 'profiles') rows = url.searchParams.get('id')?.startsWith('in.') ? [people[0]] : [p];
    if (name === 'buyers')
      rows = (i ? [buyers[i - 1]] : buyers).filter(
        (b) => !url.searchParams.has('id') || url.searchParams.get('id').includes(b.id),
      );
    if (name === 'buyer_offers') rows = state.offers.filter((o) => !i || o.buyer_id === p.buyer_id);
    if (name === 'buyer_offers') {
      const match = url.searchParams.get('id');
      if (match) rows = rows.filter((o) => match.includes(o.id));
      const status = url.searchParams.get('status');
      if (status) rows = rows.filter((o) => status.includes(o.status));
      if (req.method() === 'PATCH') {
        for (const row of rows) {
          Object.assign(row, body);
          if (body.status === 'accepted') {
            // Mirror the database trigger before the HTTP response is delivered.
            for (const other of state.offers) {
              if (other !== row && offersShareSameLot(row, other)
                && ['sent', 'viewed', 'countered', 'reserved'].includes(other.status)) other.status = 'sold';
            }
            if (state.dropAcceptance) {
              state.dropAcceptance = false;
              return route.abort('failed');
            }
          }
        }
        if (body.status === 'accepted' && !rows.length) state.staleAcceptance = true;
      }
    }
    return reply(single ? (rows[0] ?? null) : rows);
  });
  await page.goto(baseURL + '/sovellus');
  return page;
}
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' }).first();
async function open(page) {
  await button(page, 'Älä näytä enää').click();
}
async function sessions(browser, baseURL, state) {
  return Promise.all(
    [0, 1, 2].map(async (i) => {
      const page = await login(browser, baseURL, i, state);
      await open(page);
      return page;
    }),
  );
}
async function auctions(page) {
  await button(page, 'Avaa huutokaupat').click();
}
async function bid(page, value) {
  await page.getByLabel(/Huutosi ALV/).fill(value);
  await button(page, 'Tee sitova huuto').click();
}
for (const reserve of [6, 9])
  test('auction reserve ' + reserve, async ({ browser, baseURL }) => {
    const state = { offers: [], errors: [], db: await auctionDb(people, buyers, reserve) };
    try {
      const [seller, a, b] = await sessions(browser, baseURL, state);
      await Promise.all([auctions(a), auctions(b)]);
      await expect(b.getByLabel(/Huutosi ALV/)).toBeVisible();
      // The two browsers submit the same price from the same initial screen.
      await Promise.all([bid(a, '5,50'), bid(b, '5,50')]);
      const pages = [a, b];
      await expect
        .poll(async () => (await state.db.call(people[1], 'list_visible_auctions'))[0].bid_count)
        .toBe(1);
      const [lot] = await state.db.call(people[1], 'list_visible_auctions');
      const winnerIndex = lot.my_is_leading ? 1 : 0;
      const winner = pages[winnerIndex],
        loser = pages[1 - winnerIndex];
      await expect(loser.getByText('Olet tällä hetkellä johdossa.')).toBeVisible();
      expect(Date.parse(lot.effective_end_at)).toBeGreaterThan(Date.parse(lot.ends_at));
      await expect(winner.getByRole('alert')).toContainText('minimihinnan');
      await bid(winner, '6,50');
      await expect(winner.getByText('Olet tällä hetkellä johdossa.')).toBeVisible();
      await state.db.expire();
      await auctions(seller);
      await expect
        .poll(async () => (await state.db.call(people[0], 'list_visible_auctions'))[0].status)
        .toBe(reserve === 6 ? 'sold' : 'unsold');
      await Promise.all(
        [a, b].map(async (page) => {
          await page.reload();
          await auctions(page);
        }),
      );
      const trades = await state.db.trades();
      if (reserve === 6) {
        expect(trades).toMatchObject([
          {
            buyer_id: buyers[winnerIndex].id,
            price_per_kg: '6.50',
            status: 'accepted',
            sale_method: 'auction',
          },
        ]);
        await expect(
          seller.getByText('Yritys: ' + buyers[winnerIndex].company_name, { exact: true }),
        ).toBeVisible();
        await expect(winner.getByText(/Voitit huutokaupan/)).toBeVisible();
        await expect(loser.getByText(/Et voittanut/)).toBeVisible();
        await expect(loser.getByText(/Yritys: Testikalastaja/)).toHaveCount(0);
      } else {
        expect(trades).toHaveLength(0);
        await expect(winner.getByText(/Korkein huutosi ei saavuttanut/)).toBeVisible();
      }
      expect(state.errors).toEqual([]);
    } finally {
      await closeSessions(browser);
      await state.db.close();
    }
  });
async function responses(seller) {
  await seller.reload();
  await button(seller, 'Avaa tukkumyynti').click();
}
test('competing reservations', async ({ browser, baseURL }) => {
  const state = { offers: initialOffers(), errors: [] };
  const [seller, a, b] = await sessions(browser, baseURL, state);
  await Promise.all([a, b].map((page) => button(page, 'Osta erä').click()));
  // A reservation is a request. Only the fisher's acceptance completes the sale.
  await expect.poll(() => state.offers.map((o) => o.status)).toEqual(['reserved', 'reserved']);
  await responses(seller);
  await expect(seller.getByRole('button', { name: 'Hyväksy varaus' })).toHaveCount(2);
  await button(seller, 'Hyväksy varaus').click();
  await expect.poll(() => state.offers.map((o) => o.status).sort()).toEqual(['accepted', 'sold']);
  await expect(seller.getByRole('button', { name: 'Hyväksy varaus' })).toHaveCount(0);
  const [winner, other] = state.offers[0].status === 'accepted' ? [a, b] : [b, a];
  await Promise.all([winner.reload(), other.reload()]);
  await expect(button(winner, /^Ostetut/)).toContainText('(1)');
  await expect(button(other, /^Ostetut/)).toContainText('(0)');
  expect(state.errors).toEqual([]);
});
for (const dropAcceptance of [false, true]) {
  test('stale seller window after acceptance, lost response ' + dropAcceptance, async ({ browser, baseURL }) => {
    const state = { offers: initialOffers(), errors: [], dropAcceptance };
    const [seller, other] = await Promise.all([0, 0].map(async () => {
      const page = await login(browser, baseURL, 0, state);
      await open(page);
      return page;
    }));
    for (const offer of state.offers) Object.assign(offer, { status: 'reserved', reserved_kilos: 10 });
    await Promise.all([responses(seller), responses(other)]);
    const buttons = (page) => page.getByRole('button', { name: 'Hyväksy varaus' });
    await expect(buttons(other)).toHaveCount(2);
    await buttons(seller).first().click();
    await expect.poll(() => state.offers.map(o => o.status).sort()).toEqual(['accepted', 'sold']);
    await expect(buttons(seller)).toHaveCount(0);
    const winner = state.offers.find(o => o.status === 'accepted').id;
    await buttons(other).last().click();
    await expect.poll(() => state.staleAcceptance).toBe(true);
    await expect(buttons(other)).toHaveCount(0);
    expect(state.offers.filter(o => o.status === 'accepted').map(o => o.id)).toEqual([winner]);
    expect(state.notices || 0).toBeLessThanOrEqual(1);
    expect(state.errors).toEqual([]);
  });
}

test('counter and invoice', async ({ browser, baseURL }) => {
  const state = { offers: initialOffers(), errors: [] };
  state.invoices = [];
  const [seller, a, b] = await sessions(browser, baseURL, state);
  await button(a, 'Tee vastatarjous').click();
  await expect.poll(() => state.offers[0].status).toBe('viewed');
  await a.getByPlaceholder('Esim. 5,80').fill('5,50');
  await button(a, 'Lähetä vastatarjous').click();
  await expect.poll(() => state.offers[0].status).toBe('countered');
  await responses(seller);
  expect(state.offers[0].counter_price_per_kg).toBe(5.5);
  await button(seller, /Hyväksy vastatarjous/).click();
  await expect.poll(() => state.offers[0].status).toBe('accepted');
  await expect.poll(() => state.offers[1].status).toBe('sold');
  await button(seller, 'Merkitse lähetetyksi').click();
  await expect.poll(() => state.offers[0].shipment_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await expect
    .poll(() => state.shipment)
    .toMatchObject({
      targetBuyerId: buyers[0].id,
      data: { offerId: state.offers[0].id },
      body: expect.stringMatching(/lähetetyksi \d+\.\d+\.\d{4}/),
    });
  await a.reload();
  await button(a, /^Ostetut/).click();
  await expect(a.locator('body')).toContainText('5,50 € / kg');
  await button(a, 'Kuittaa vastaanotetuksi').click();
  await expect.poll(() => state.offers[0].fulfillment_status).toBe('delivered');
  await seller.reload();
  await button(seller, 'Laskutus').click();
  const invoice = seller.locator('body');
  for (const line of ['55,00 € veroton', 'ALV 13,5 % 7,43 €', '62,43 € lasku', 'invoice1@example.invalid'])
    await expect(invoice).toContainText(line);
  await button(seller, 'Lähetä lasku sähköpostilla').click();
  await expect.poll(() => state.offers[0].billing_status).toBe('invoiced');
  expect(state.invoices).toHaveLength(1);
  expect(state.invoices[0]).toMatchObject({
    invoiceEmail: buyers[0].billing_email,
    offerIds: [state.offers[0].id],
    totalAmount: expect.stringMatching(/62,43\s*€/),
    pdfBase64: expect.stringMatching(/^JVBER/),
  });
  await button(a, 'Raportit').click();
  await expect(a.locator('body')).toContainText('Kuha · 10 kg · Keskihinta: ALV 0 % 5,5 €/kg');
  const reportLoaded = b.waitForResponse(
    (r) => r.url().endsWith('/buyer-report') && r.request().method() === 'POST',
  );
  await button(b, 'Raportit').click();
  await reportLoaded;
  await expect(button(b, 'Päivitä raportti')).toBeVisible();
  await expect(b.locator('body')).not.toContainText('Kuha · 10 kg');
  expect(state.errors).toEqual([]);
});

test('Premium management on the web with overlapping pilot and store access', async ({ browser, baseURL }) => {
  const end = new Date(Date.now() + 86400000).toISOString();
  const state = {
    offers: [], errors: [],
    profile: {
      fisher_premium_admin_enabled: false,
      fisher_premium_pilot_expires_at: end,
      google_play_subscription_status: 'SUBSCRIPTION_STATE_ACTIVE',
      google_play_subscription_expires_at: end,
      apple_subscription_status: 'ACTIVE',
      apple_subscription_expires_at: end,
    },
  };
  const page = await login(browser, baseURL, 0, state);
  await open(page);
  await button(page, 'Omat tiedot').click();
  const card = page.getByRole('region', { name: 'Kalastajan Premium' });
  await expect(card).toContainText('Maksuton pilottijakso');
  await expect(card.getByRole('link', { name: /Google Play/ })).toHaveAttribute('href', /^https:\/\/play\.google\.com\/store\/account\/subscriptions/);
  await expect(card.getByRole('link', { name: /App Store/ })).toHaveAttribute('href', 'https://apps.apple.com/account/subscriptions');
  expect(await card.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  expect(state.errors).toEqual([]);
});
