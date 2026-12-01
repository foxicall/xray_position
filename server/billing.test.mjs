import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { makeServer } from './index.mjs';

const appOrigin = 'https://learning.example.test';
const webhookSecret = 'whsec_fixture';

test('authenticated checkout, purchase restoration, portal, and Pro revocation', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'xray-billing-test-'));
  const checkoutRequests = [];
  const checkoutSessions = new Map();
  const mail = [];
  const proCases = [{ id: 'pro-test-case' }];
  let monthlyStatus;
  let stripeUser;
  let fullRefund = false;
  let timestamp = Date.parse('2026-12-01T12:00:00Z');

  await writeFile(join(directory, 'index.html'), '<!doctype html><title>投照筆記</title>');
  const { server } = await makeServer({
    staticDir: directory,
    proCases: async () => proCases,
    now: () => timestamp,
    env: {
      APP_ORIGIN: appOrigin,
      BILLING_DB_PATH: ':memory:',
      STRIPE_SECRET_KEY: 'sk_fixture',
      STRIPE_WEBHOOK_SECRET: webhookSecret,
      STRIPE_PRICE_MONTHLY: 'price_month',
      STRIPE_PRICE_ANNUAL: 'price_year',
      STRIPE_PRICE_LIFETIME: 'price_life',
      RESEND_API_KEY: 're_fixture',
      BILLING_FROM_EMAIL: 'signin@learn.example.test',
    },
    fetcher: async (input, options) => {
      const url = new URL(input);
      const params = options.body ?? new URLSearchParams();
      if (url.hostname === 'api.resend.com') {
        mail.push(JSON.parse(options.body));
        return Response.json({ id: 'mail_fixture' });
      }
      assert.equal(url.hostname, 'api.stripe.com');
      assert.equal(options.headers.Authorization, 'Bearer sk_fixture');
      const path = url.pathname.replace('/v1/', '');
      if (path.startsWith('prices/')) {
        const id = path.split('/')[1];
        return Response.json({
          active: true, currency: 'twd', unit_amount: id === 'price_month' ? 24900 : 199900,
          type: id === 'price_life' ? 'one_time' : 'recurring',
          recurring: { interval: id === 'price_month' ? 'month' : 'year', interval_count: 1 },
        });
      }
      if (path === 'customers') {
        assert.equal(params.get('email'), 'learner@example.test');
        stripeUser = params.get('metadata[xray_user]');
        assert.ok(stripeUser);
        return Response.json({ id: 'cus_fixture' });
      }
      if (path === 'subscriptions') {
        assert.equal(url.searchParams.get('customer'), 'cus_fixture');
        return Response.json({
          data: monthlyStatus ? [{
            id: 'sub_fixture', status: monthlyStatus, current_period_end: timestamp / 1000 + 10800,
            items: { data: [{ price: { id: 'price_month' } }] },
          }] : [],
          has_more: false,
        });
      }
      if (path === 'checkout/sessions' && options.method === 'GET') {
        return Response.json({ data: [...checkoutSessions.values()].filter((entry) => entry.status === 'complete'), has_more: false });
      }
      if (path === 'checkout/sessions') {
        assert.equal(params.get('customer'), 'cus_fixture');
        assert.equal(params.get('metadata[xray_user]'), stripeUser);
        assert.equal(params.get('line_items[0][quantity]'), '1');
        assert.equal(params.get('locale'), 'zh-TW');
        checkoutRequests.push(Object.fromEntries(params));
        const id = `cs_test_${checkoutSessions.size + 1}`;
        const session = {
          id, mode: params.get('mode'), status: 'open',
          url: `https://checkout.stripe.com/c/pay/${id}`,
          metadata: { xray_user: stripeUser, xray_plan: params.get('metadata[xray_plan]') },
        };
        checkoutSessions.set(id, session);
        return Response.json(session);
      }
      if (path.startsWith('checkout/sessions/')) {
        const [, , id, action] = path.split('/');
        const entry = checkoutSessions.get(id);
        if (action === 'expire') entry.status = 'expired';
        return Response.json(entry);
      }
      if (path.startsWith('payment_intents/')) {
        return Response.json({
          status: 'succeeded',
          latest_charge: { paid: true, refunded: fullRefund, disputed: false },
        });
      }
      if (path === 'billing_portal/sessions') {
        assert.equal(params.get('customer'), 'cus_fixture');
        assert.equal(params.get('return_url'), appOrigin + '/?billing=portal');
        return Response.json({ url: 'https://billing.stripe.com/p/session/123' });
      }
      assert.fail(`Unexpected Stripe request ${options.method} ${url.pathname}`);
    },
    onError: (error) => console.error(error),
  });

  server.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    let cookie;
    const request = (path, { data, headers = {}, authenticated = true } = {}) => fetch(base + path, {
      method: data ? 'POST' : 'GET',
      headers: {
        ...(authenticated && cookie ? { Cookie: cookie } : {}),
        ...(data ? { Origin: appOrigin, 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    async function signedWebhook(event) {
      const payload = JSON.stringify({ type: event, data: { object: { customer: 'cus_fixture' } } });
      const time = Math.floor(timestamp / 1000);
      const signature = createHmac('sha256', webhookSecret).update(`${time}.${payload}`).digest('hex');
      return fetch(base + '/api/billing/webhook', {
        method: 'POST',
        body: payload,
        headers: { 'Stripe-Signature': `t=${time},v1=${signature}` },
      });
    }
    async function state() {
      const response = await request('/api/billing/state');
      assert.equal(response.status, 200);
      assert.match(response.headers.get('cache-control'), /no-store/);
      return response.json();
    }
    async function login() {
      const sent = await request('/api/billing/login', { data: { email: 'Learner@EXAMPLE.test' } });
      assert.equal(sent.status, 200);
      const token = mail.at(-1).text.match(/#billing-login=([a-f0-9]{64})/)[1];
      assert.equal(mail.at(-1).to[0], 'learner@example.test');
      const verified = await request('/api/billing/verify', { data: { token } });
      assert.equal(verified.status, 200);
      const setCookie = verified.headers.get('set-cookie');
      assert.match(setCookie, /HttpOnly/);
      assert.match(setCookie, /SameSite=Lax/);
      assert.match(setCookie, /Secure/);
      cookie = setCookie.split(';')[0];
      assert.equal((await request('/api/billing/verify', { data: { token } })).status, 400);
    }

    assert.match(await (await request('/')).text(), /投照筆記/);
    assert.equal((await request('/api/content/pro')).status, 403);
    assert.equal((await request('/api/billing/checkout', { data: { plan: 'monthly' } })).status, 401);
    assert.equal((await request('/api/billing/login', { data: { email: 'learner@example.test' }, headers: { Origin: 'https://other.test' } })).status, 403);
    const plans = await (await request('/api/billing/plans')).json();
    assert.equal(plans.configured, true);
    assert.deepEqual(plans.prices[0], { plan: 'monthly', currency: 'TWD', decimals: 2, amount: 24900 });
    await login();
    const initial = await state();
    assert.equal(initial.status, 'free');
    assert.match(initial.scope, /^[a-f0-9]{32}$/);

    const buying = await request('/api/billing/checkout', { data: { plan: 'monthly', amount: 1 } });
    assert.equal(buying.status, 200);
    assert.match((await buying.json()).url, /^https:\/\/checkout.stripe.com\//);
    const resumed = await request('/api/billing/checkout', { data: { plan: 'monthly' } });
    assert.match((await resumed.json()).url, /cs_test_1$/);
    assert.equal(checkoutRequests.length, 1);
    assert.equal(checkoutRequests[0]['line_items[0][price]'], 'price_month');
    assert.equal(checkoutRequests[0].amount, undefined);
    assert.equal((await request('/api/content/pro')).status, 403);

    checkoutSessions.get('cs_test_1').status = 'complete';
    monthlyStatus = 'active';
    assert.equal((await signedWebhook('customer.subscription.updated')).status, 200);
    assert.equal((await state()).plan, 'monthly');
    const unlocked = await request('/api/content/pro');
    assert.equal(unlocked.status, 200);
    assert.match(unlocked.headers.get('cache-control'), /no-store/);
    assert.deepEqual(await unlocked.json(), { cases: proCases });
    assert.equal((await request('/api/content/pro', { authenticated: false })).status, 403);
    assert.equal((await request('/api/billing/checkout', { data: { plan: 'annual' } })).status, 409);
    const management = await request('/api/billing/portal', { data: {} });
    assert.match((await management.json()).url, /^https:\/\/billing.stripe.com\//);

    assert.equal((await request('/api/billing/logout', { data: {} })).status, 200);
    assert.equal((await request('/api/content/pro')).status, 403);
    await login();
    assert.equal((await state()).status, 'active');
    assert.equal((await state()).scope, initial.scope);

    monthlyStatus = 'canceled';
    await signedWebhook('customer.subscription.deleted');
    assert.equal((await state()).status, 'expired');
    assert.equal((await request('/api/content/pro')).status, 403);
    assert.equal((await request('/api/billing/checkout', { data: { plan: 'lifetime' } })).status, 200);
    Object.assign(checkoutSessions.get('cs_test_2'), { status: 'complete', payment_status: 'paid', payment_intent: 'pi_fixture' });
    await signedWebhook('checkout.session.completed');
    assert.equal((await state()).plan, 'lifetime');

    fullRefund = true;
    const staleWebhook = await request('/api/billing/webhook', { data: {}, headers: { 'Stripe-Signature': 't=1720000000,v1=0000' } });
    assert.equal(staleWebhook.status, 400);
    assert.equal((await signedWebhook('charge.refunded')).status, 200);
    assert.equal((await state()).status, 'expired');
    assert.equal((await request('/api/content/pro')).status, 403);
    timestamp += 31_000;
    assert.equal((await request('/api/content/pro')).status, 403);
    assert.equal((await request('/server/private/billing.sqlite')).status, 404);
    assert.equal((await request('/%2F..%2Fserver%2Fbilling.mjs')).status, 404);
  } finally {
    await new Promise((done) => server.close(done));
    await rm(directory, { recursive: true, force: true });
  }
});

test('free edition stays readable when billing is unconfigured', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'xray-free-test-'));
  await writeFile(join(directory, 'index.html'), '<title>投照筆記</title>');
  const { server } = await makeServer({ staticDir: directory, env: {} });
  server.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(base)).status, 200);
    assert.deepEqual(await (await fetch(base + '/api/billing/state')).json(), { status: 'free', configured: false });
    assert.deepEqual(await (await fetch(base + '/api/billing/plans')).json(), { configured: false, prices: [] });
    assert.equal((await fetch(base + '/api/content/pro')).status, 403);
  } finally {
    await new Promise((done) => server.close(done));
    await rm(directory, { recursive: true, force: true });
  }
});
