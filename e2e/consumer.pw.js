import { test, expect } from '@playwright/test';

function product(id, name, price, seller = '1111111-1') {
  return {
    id, seller_name: 'Testikala', seller_business_id: seller, product_name: name,
    species: 'Elintarvike', product_category: 'food', municipality: 'Imatra',
    pickup_location: 'Testitori', status: 'published', order_deadline: '2099-12-20T08:00:00Z',
    pickup_start: '2099-12-20T13:00:00Z', pickup_end: '2099-12-20T13:30:00Z',
    payment_methods: ['Käteinen'], vat_rate: 0.135,
    variants: [{ id: 'v-' + id, sale_unit_type: 'piece', label: '300 g', unit_price_including_vat: price, available_units: 9 }],
  };
}

async function setup(page, baseURL, count = 0) {
  const listings = [product('roe', 'Muikun mäti', 14), product('salmon', 'Kylmäsavulohi', 14.9),
    product('other', 'Vieraan tuote', 5, '2222222-2')];
  for (let i = 0; i < count; i++) listings.push(product('extra' + i, 'Tuote ' + i, 10, 'seller' + i));
  const state = { actions: [], views: [], errors: [], fail: false };
  await page.exposeFunction('recordUnhandled', message => state.errors.push(message));
  await page.addInitScript(() => {
    window.addEventListener('unhandledrejection', event => window.recordUnhandled(event.reason?.stack || String(event.reason)));
    window.addEventListener('error', event => window.recordUnhandled(event.error?.stack || event.message));
  });
  page.on('pageerror', e => {
    // Firefox reports the SDK's caught, non-blocking refresh lock attempt.
    // The window listeners above still fail the test on any unhandled errors.
    if (page.context().browser().browserType().name() === 'firefox' &&
        /^Acquiring an exclusive Navigator LockManager lock "lock:sb-[a-z]+-auth-token" immediately failed$/.test(e.message)) {
      test.info().annotations.push({ type: 'Supabase refresh lock', description: e.message });
    } else state.errors.push(e.stack || e.message);
  });
  await page.context().route('**/*', route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === baseURL && req.method() === 'GET') return route.continue();
    if (req.method() === 'OPTIONS') return route.fulfill({ headers: {
      'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST',
      'access-control-allow-headers': req.headers()['access-control-request-headers'] || '*',
    } });
    const reply = json => route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
    if (url.pathname.endsWith('/public-consumer-marketplace')) return reply({ listings });
    if (url.pathname.endsWith('/public-consumer-sold-listings')) return reply({ listings: [] });
    if (url.pathname.endsWith('/rpc/record_consumer_listing_view')) {
      state.views.push(req.postDataJSON().p_listing_id);
      return reply(null);
    }
    if (url.pathname.endsWith('/consumer-order-action')) {
      const body = req.postDataJSON();
      state.actions.push(body);
      if (state.fail === 'invalid') return reply({});
      if (state.fail === 'stock') return route.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*' }, json: { error: 'Valittua määrää ei ole riittävästi jäljellä' } });
      if (state.fail === 'network') return route.abort('internetdisconnected');
      if (body.action === 'consumer_cancel_reservation') return reply({ ok: true });
      return reply({ ok: true, reservationGroupId: 'test-group', confirmationEmailSent: !state.noMail, replayed: state.actions.slice(0, -1).some(a => a.requestId === body.requestId),
        orders: body.items.map(item => ({ variant_id: item.variantId,
          total_including_vat: listings.find(x => x.id === item.listingId).variants[0].unit_price_including_vat * item.unitCount })) });
    }
    return route.abort();
  });
  return state;
}

async function basket(page) {
  await page.goto('/kuluttaja/era/roe');
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('.consumer-related-product')).toHaveCount(1);
  await expect(dialog.locator('.consumer-related')).toContainText('Kylmäsavulohi');
  await expect(dialog).not.toContainText('Vieraan tuote');
  await expect(dialog).not.toContainText('Ei sulatettu');
  for (const input of await dialog.locator('input[type=number]').all()) await input.fill('1');
  await expect(dialog.locator('.consumer-total')).toContainText('28,90');
  await dialog.locator('[autocomplete=name]').fill('Testi Asiakas');
  await dialog.locator('[type=email]').fill('test@example.invalid');
  await dialog.locator('[type=tel]').fill('0400000000');
  return dialog;
}

for (const [locale, title] of Object.entries({ fi: 'Varaus meni perille', sv: 'Reservationen har skickats', en: 'Reservation received' })) {
  test.describe(locale, () => {
    test.use({ locale });
    test('two products, terms, confirmation and cancellation', async ({ page, baseURL }) => {
      const state = await setup(page, baseURL);
      const dialog = await basket(page);
      const submit = dialog.locator('.consumer-reserve-button');
      await submit.click();
      await expect(dialog.getByRole('alert')).toBeVisible();
      expect(state.actions).toHaveLength(0);
      await dialog.getByRole('checkbox').check();
      await submit.click();
      await expect(dialog.getByRole('heading', { name: title })).toBeVisible();
      for (const text of ['Muikun mäti', 'Kylmäsavulohi', '28,90', 'TEST-GRO']) await expect(dialog.locator('.consumer-summary')).toContainText(text);
      expect(state.actions).toEqual([expect.objectContaining({ action: 'reserve_seller_basket',
        consumerTermsVersion: expect.stringMatching(/^\d{4}-/), consumerTermsAcceptedAt: expect.any(String),
        items: [{ listingId: 'roe', variantId: 'v-roe', unitCount: 1 }, { listingId: 'salmon', variantId: 'v-salmon', unitCount: 1 }] })]);
      page.once('dialog', d => d.accept());
      await page.goto('/kuluttaja?cancelReservation=test-group&cancelToken=test-secret');
      await expect(page).not.toHaveURL(/cancelToken/);
      expect(state.actions.slice(1)).toEqual([{ action: 'consumer_cancel_reservation', reservationGroupId: 'test-group', cancellationToken: 'test-secret' }]);
      expect(state.errors).toEqual([]);
    });
  });
}

test.describe('Facebook-style link with delayed confirmation', () => {
  test.use({ locale: 'en', userAgent: 'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/500]' });
  test('records one opening and submits only once while waiting', async ({ page, baseURL }) => {
    const state = await setup(page, baseURL);
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route('**/consumer-order-action*', async route => {
      if (route.request().method() === 'POST') await gate;
      await route.fallback();
    });
    const dialog = await basket(page);
    await expect.poll(() => state.views).toEqual(['roe']);
    await dialog.getByRole('checkbox').check();
    const submit = dialog.locator('.consumer-reserve-button');
    try {
      await submit.click();
      await expect(submit).toBeDisabled();
      await expect(dialog.locator('.consumer-total')).toContainText('28,90');
    } finally { release(); }
    await expect(dialog.getByRole('heading', { name: 'Reservation received' })).toBeVisible();
    await expect(dialog.locator('.consumer-summary')).toContainText('28,90');
    expect(state.actions).toHaveLength(1);
    expect(state.views).toEqual(['roe']);
    expect(state.errors).toEqual([]);
  });
});

test('lost response survives reload, confirmed checkout releases the request ID', async ({ page, baseURL }) => {
  const state = await setup(page, baseURL);
  const send = async () => {
    const dialog = await basket(page);
    await dialog.getByRole('checkbox').check();
    await dialog.locator('.consumer-reserve-button').click();
    return dialog;
  };
  state.fail = 'network';
  await expect((await send()).getByRole('alert')).toBeVisible();
  const first = state.actions[0].requestId;
  expect(first).toMatch(/^[a-f0-9-]{36}$/);
  state.fail = false;
  await expect((await send()).locator('.consumer-summary').filter({ hasText: 'TEST-GRO' })).toBeVisible();
  expect(state.actions[1].requestId).toBe(first);
  await expect(page.getByText(/No new reservation|Uutta varausta|Ingen ny reservation/)).toBeVisible();
  await expect((await send()).locator('.consumer-summary').filter({ hasText: 'TEST-GRO' })).toBeVisible();
  expect(state.actions[2].requestId).not.toBe(first);
  expect(state.actions).toHaveLength(3);
});

test('connection failure keeps basket and shows error inside dialog', async ({ page, baseURL }) => {
  const state = await setup(page, baseURL);
  const dialog = await basket(page);
  await dialog.getByRole('checkbox').check();
  state.fail = 'network';
  await dialog.locator('.consumer-reserve-button').click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(dialog.locator('.consumer-total')).toContainText('28,90');
  expect(state.actions).toHaveLength(1);
  state.fail = false;
  await dialog.locator('.consumer-reserve-button').click();
  await expect(dialog.locator('.consumer-summary').filter({ hasText: 'TEST-GRO' })).toBeVisible();
  expect(state.actions[1].requestId).toBe(state.actions[0].requestId);
  expect(state.errors).toEqual([]);
});

test('large catalogue and narrow screen', async ({ page, baseURL, browserName }) => {
  const state = await setup(page, baseURL, 150);
  await page.goto('/kuluttaja');
  await expect(page.locator('article.consumer-card')).toHaveCount(153);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  console.log(browserName, '153 listings ms', Math.round(await page.evaluate(() => performance.now())));
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    console.log('JS heap bytes', (await cdp.send('Runtime.getHeapUsage')).usedSize);
  }
  await page.locator('input[type=search]').fill('Tuote 149');
  await expect(page.locator('article.consumer-card')).toHaveCount(1);
  expect(state.errors).toEqual([]);
});

test.describe('registration', () => {
  test.use({ locale: 'fi' });
  test('buyer link and separate voluntary consent for both roles', async ({ page, baseURL }) => {
    const state = await setup(page, baseURL);
    await page.goto('/sovellus?role=buyer');
    await page.getByRole('button', { name: 'Rekisteröidy', exact: true }).first().click();
    const role = page.locator('select').filter({ has: page.locator('option[value=buyer]') });
    await expect(role).toHaveValue('buyer');
    const boxes = page.getByRole('checkbox');
    await expect(boxes).toHaveCount(2);
    await boxes.first().check();
    await expect(boxes.last()).not.toBeChecked();
    await boxes.last().check();
    await page.locator('input[type=email]').fill('new@example.invalid');
    await expect(boxes.last()).not.toBeChecked();
    await role.selectOption('member');
    await expect(boxes.last()).not.toBeChecked();
    expect(state.actions).toEqual([]);
    expect(state.errors).toEqual([]);
  });
});

test.describe('reservation responses', () => {
  test.use({ locale: 'fi' });
  test('invalid response and stock rejection never show success', async ({ page, baseURL }) => {
    const state = await setup(page, baseURL);
    const dialog = await basket(page);
    await dialog.getByRole('checkbox').check();
    state.fail = 'invalid';
    await dialog.locator('.consumer-reserve-button').click();
    await expect(dialog.getByRole('alert')).toContainText('ei voitu varmistaa');
    state.fail = 'stock';
    await dialog.locator('.consumer-reserve-button').click();
    await expect(dialog.getByRole('alert')).toContainText('riittävästi');
    expect(state.errors).toEqual([]);
  });
  test('saved order without email does not promise a confirmation email', async ({ page, baseURL }) => {
    const state = await setup(page, baseURL);
    state.noMail = true;
    const dialog = await basket(page);
    await dialog.getByRole('checkbox').check();
    await dialog.locator('.consumer-reserve-button').click();
    await expect(dialog).toContainText('Tallenna varaustunnus');
    await expect(page.locator('body')).not.toContainText('Saat varausvahvistuksen sähköpostiisi');
    expect(state.errors).toEqual([]);
  });
});
