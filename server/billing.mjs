import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const minute = 60_000;
const day = 24 * 60 * minute;
const offlineLifetime = 3 * day;
const validStripeIds = /^[a-z]+_[A-Za-z0-9_]+$/;
const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const planKinds = ['monthly', 'annual', 'lifetime'];
const cookieName = 'xray_session';
const apiVersion = '2024-06-20';

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function invalid(text = '請檢查輸入內容。') {
  return new RequestError(400, text);
}

function secureToken() {
  return randomBytes(32).toString('hex');
}

function hash(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function json(response, body, status = 200, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  response.end(JSON.stringify(body));
}

function normalizeEmail(value) {
  if (typeof value !== 'string') throw invalid('請輸入有效的電子郵件。');
  const email = value.trim().toLowerCase();
  if (!validEmail.test(email) || email.length > 254) throw invalid('請輸入有效的電子郵件。');
  return email;
}

async function body(request, maximum) {
  const buffers = [];
  let used = 0;
  for await (const chunk of request) {
    used += chunk.length;
    if (used <= maximum) buffers.push(chunk);
  }
  if (used > maximum) throw new RequestError(413, '內容超過大小限制。');
  return Buffer.concat(buffers).toString('utf8');
}

async function readJson(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new RequestError(415, '請使用 JSON。');
  }
  try {
    const value = JSON.parse(await body(request, 4096));
    if (value && !Array.isArray(value) && typeof value === 'object') return value;
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw invalid();
  }
  throw invalid();
}

function sessionCookie(value, config, maximumAge = 30 * day / 1000) {
  return `${cookieName}=${value}; Max-Age=${maximumAge}; HttpOnly; Path=/; SameSite=Lax${config.secure ? '; Secure' : ''}`;
}

function readCookie(request) {
  const entry = (request.headers.cookie ?? '').split(';')
    .map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`));
  const token = entry?.slice(cookieName.length + 1) ?? '';
  return /^[a-f0-9]{64}$/.test(token) ? token : undefined;
}

function createDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      customer TEXT UNIQUE,
      had_pro INTEGER NOT NULL DEFAULT 0,
      checkout TEXT
    );
    CREATE TABLE IF NOT EXISTS email_tokens (
      hash TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      expires INTEGER NOT NULL
    );
  `);
  return db;
}

function validateWebhook(payload, signatureHeader, secret, now) {
  if (typeof signatureHeader !== 'string') return false;
  let timestamp;
  const signatures = [];
  for (const piece of signatureHeader.split(',')) {
    const [name, value] = piece.split('=');
    if (name === 't' && /^\d{10}$/.test(value ?? '')) timestamp = Number(value);
    if (name === 'v1' && /^[a-f0-9]{64}$/.test(value ?? '')) signatures.push(value);
  }
  if (!timestamp || Math.abs(timestamp * 1000 - now) > 5 * minute) return false;
  const expected = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest();
  return signatures.some((signature) => timingSafeEqual(Buffer.from(signature, 'hex'), expected));
}

export function billingConfig(env, fallbackOrigin, defaultPath) {
  const origin = new URL(env.APP_ORIGIN || fallbackOrigin);
  if (origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password) {
    throw new Error('APP_ORIGIN must be an origin without a path, query, or user information.');
  }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname);
  if (origin.protocol !== 'https:' && !(loopback && origin.protocol === 'http:')) {
    throw new Error('APP_ORIGIN must use HTTPS outside local development.');
  }
  const prices = {
    monthly: env.STRIPE_PRICE_MONTHLY || '',
    annual: env.STRIPE_PRICE_ANNUAL || '',
    lifetime: env.STRIPE_PRICE_LIFETIME || '',
  };
  return {
    origin: origin.origin,
    secure: origin.protocol === 'https:',
    prices,
    stripeKey: env.STRIPE_SECRET_KEY,
    stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
    resendKey: env.RESEND_API_KEY,
    sender: env.BILLING_FROM_EMAIL,
    path: env.BILLING_DB_PATH || defaultPath,
  };
}

export function createBilling(config, { fetcher = fetch, now = Date.now } = {}) {
  const configured = Boolean(config.stripeKey && config.stripeWebhookSecret && config.resendKey && config.sender
    && planKinds.every((plan) => /^price_[A-Za-z0-9_]+$/.test(config.prices[plan]))
    && new Set(Object.values(config.prices)).size === planKinds.length);
  const db = configured ? createDatabase(config.path) : undefined;
  const entitlements = new Map();
  const operations = new Map();
  let pricing;
  let pricesPromise;

  function limit(key, cap, window) {
    const time = now();
    const current = db.prepare(`
      INSERT INTO rate_limits (key, count, expires) VALUES (?, 1, ?)
      ON CONFLICT(key) DO UPDATE SET
        count = CASE WHEN expires <= ? THEN 1 ELSE MIN(count + 1, ?) END,
        expires = CASE WHEN expires <= ? THEN excluded.expires ELSE expires END
      RETURNING count
    `).get(key, time + window, time, cap + 1, time);
    if (current.count > cap) throw new RequestError(429, '操作過於頻繁，請稍後重試。');
  }

  function cleanExpired() {
    const time = now();
    db.prepare('DELETE FROM email_tokens WHERE expires < ?').run(time);
    db.prepare('DELETE FROM sessions WHERE expires < ?').run(time);
    db.prepare('DELETE FROM rate_limits WHERE expires < ?').run(time);
  }

  async function stripe(path, data, key) {
    const response = await fetcher(`https://api.stripe.com/v1/${path}`, {
      method: data ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${config.stripeKey}`,
        'Stripe-Version': apiVersion,
        ...(data ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
        ...(key ? { 'Idempotency-Key': key } : {}),
      },
      body: data ? new URLSearchParams(data) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(8500),
    });
    if (!response.ok) throw new RequestError(502, '付款服務暫時無法使用，請稍後重試。');
    return response.json();
  }

  function findUser(request) {
    const token = readCookie(request);
    if (!token) return undefined;
    return db.prepare(`
      SELECT users.* FROM sessions JOIN users ON sessions.user_id = users.id
      WHERE sessions.hash = ? AND sessions.expires >= ?
    `).get(hash(token), now());
  }

  async function priceList() {
    if (pricing?.until > now()) return pricing.prices;
    if (pricesPromise) return pricesPromise;
    pricesPromise = Promise.all(planKinds.map(async (plan) => {
      const price = await stripe(`prices/${encodeURIComponent(config.prices[plan])}`);
      const interval = plan === 'monthly' ? 'month' : 'year';
      const expectedType = plan === 'lifetime' ? 'one_time' : 'recurring';
      const matches = plan === 'lifetime'
        ? price.type === expectedType
        : price.type === expectedType && price.recurring?.interval === interval && price.recurring?.interval_count === 1;
      if (!price.active || !matches || !Number.isSafeInteger(price.unit_amount) || price.unit_amount <= 0
        || !/^[a-z]{3}$/.test(price.currency)) {
        throw new RequestError(503, '方案設定有誤，請聯絡服務提供者。');
      }
      const zeroDecimal = /^(bif|clp|djf|gnf|jpy|kmf|krw|mga|pyg|rwf|ugx|vnd|vuv|xaf|xof|xpf)$/.test(price.currency);
      return { plan, amount: price.unit_amount, currency: price.currency.toUpperCase(), decimals: zeroDecimal ? 0 : 2 };
    }));
    try {
      const prices = await pricesPromise;
      pricing = { prices, until: now() + 5 * minute };
      return prices;
    } finally {
      pricesPromise = undefined;
    }
  }

  function planForSubscription(subscription, user) {
    for (const item of subscription.items?.data ?? []) {
      const plan = planKinds.find((candidate) => candidate !== 'lifetime' && config.prices[candidate] === item.price?.id);
      if (plan) return plan;
    }
    const archivedPlan = subscription.metadata?.xray_plan;
    if (subscription.metadata?.xray_user === user.id && (archivedPlan === 'monthly' || archivedPlan === 'annual')) {
      return archivedPlan;
    }
    return undefined;
  }

  async function stripeList(path, fields) {
    const results = [];
    let cursor = '';
    for (let page = 0; page < 30; page += 1) {
      const params = new URLSearchParams({ ...fields, limit: '100' });
      if (cursor) params.set('starting_after', cursor);
      const result = await stripe(`${path}?${params}`);
      results.push(...result.data);
      if (!result.has_more) return results;
      cursor = result.data.at(-1)?.id;
      if (!cursor) break;
    }
    throw new RequestError(502, '有多筆付款紀錄，請聯絡服務提供者確認權限。');
  }

  async function verifyEntitlement(user) {
    if (!user.customer) return { status: 'free' };
    let previouslyPaid = Boolean(user.had_pro);
    // Subscriptions and settled one-time payments are reconciled directly with Stripe,
    // including changes such as cancellations and refunds.
    const [subscriptions, sessions] = await Promise.all([
      stripeList('subscriptions', { customer: user.customer, status: 'all' }),
      stripeList('checkout/sessions', { customer: user.customer, status: 'complete' }),
    ]);
    for (const session of sessions) {
      if (session.mode !== 'payment' || session.payment_status !== 'paid' || session.metadata?.xray_plan !== 'lifetime'
        || session.metadata?.xray_user !== user.id || !validStripeIds.test(session.payment_intent ?? '')) continue;
      previouslyPaid = true;
      const intent = await stripe(`payment_intents/${session.payment_intent}?expand%5B%5D=latest_charge`);
      const charge = intent.latest_charge;
      if (intent.status === 'succeeded' && charge?.paid && !charge.refunded && !charge.disputed) {
        return { status: 'active', plan: 'lifetime', validUntil: now() + offlineLifetime };
      }
    }
    for (const subscription of subscriptions) {
      const plan = planForSubscription(subscription, user);
      if (!plan) continue;
      if (!['incomplete', 'incomplete_expired'].includes(subscription.status)) previouslyPaid = true;
      if (!['active', 'trialing'].includes(subscription.status)) continue;
      const periodEnd = Number(subscription.current_period_end) * 1000;
      if (!Number.isFinite(periodEnd) || periodEnd <= now()) continue;
      return { status: 'active', plan, validUntil: Math.min(periodEnd, now() + offlineLifetime) };
    }
    return { status: previouslyPaid ? 'expired' : 'free' };
  }

  async function entitlement(user, fresh = false) {
    if (!user) return { status: 'free' };
    const cached = entitlements.get(user.id);
    // Bound cache size for installations that only use one Node process.
    if (entitlements.size >= 2500) {
      for (const [id, entry] of entitlements) if (entry.expires <= now()) entitlements.delete(id);
      if (entitlements.size >= 2500) entitlements.delete(entitlements.keys().next().value);
    }
    if (cached && cached.expires > now() && (!fresh || cached.expires > now() + 28_000)) {
      return cached.value;
    }
    const value = await verifyEntitlement(user);
    if (value.status !== 'free' && !user.had_pro) db.prepare('UPDATE users SET had_pro = 1 WHERE id = ?').run(user.id);
    entitlements.set(user.id, {
      expires: Math.min(value.validUntil ?? Infinity, now() + 30_000),
      value,
    });
    return value;
  }

  function requireUser(request) {
    const user = findUser(request);
    if (!user) throw new RequestError(401, '請先登入投照筆記。');
    return user;
  }

  async function emailLogin(request, response) {
    const { email: value } = await readJson(request);
    const email = normalizeEmail(value);
    cleanExpired();
    limit(`ip:${hash(request.socket.remoteAddress || 'local')}`, 30, 15 * minute);
    limit(`email:${hash(email)}`, 2, 15 * minute);
    const token = secureToken();
    db.prepare('INSERT INTO email_tokens (hash, email, expires) VALUES (?, ?, ?)').run(hash(token), email, now() + 20 * minute);
    const url = `${config.origin}/#billing-login=${token}`;
    try {
      const result = await fetcher('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: config.sender,
          to: [email],
          subject: '登入投照筆記',
          text: `開啟以下連結，並在瀏覽器中確認登入以同步投照筆記的購買紀錄。連結在 20 分鐘後失效。\n\n${url}\n\n如果你沒有要求登入，可以略過這封信。`,
        }),
        redirect: 'error',
        signal: AbortSignal.timeout(8500),
      });
      if (!result.ok) throw new Error('Email request failed.');
    } catch {
      db.prepare('DELETE FROM email_tokens WHERE hash = ?').run(hash(token));
      throw new RequestError(502, '登入郵件寄送失敗，請稍後重試。');
    }
    json(response, { sent: true });
  }

  async function verifyLogin(request, response) {
    const { token } = await readJson(request);
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw invalid('登入連結無效或已失效。');
    const record = db.prepare('DELETE FROM email_tokens WHERE hash = ? AND expires >= ? RETURNING email').get(hash(token), now());
    if (!record) throw invalid('登入連結無效或已失效。');
    db.prepare('INSERT OR IGNORE INTO users (id, email) VALUES (?, ?)').run(secureToken().slice(0, 32), record.email);
    const account = db.prepare('SELECT id FROM users WHERE email = ?').get(record.email);
    const previous = readCookie(request);
    if (previous) db.prepare('DELETE FROM sessions WHERE hash = ?').run(hash(previous));
    const session = secureToken();
    db.prepare('INSERT INTO sessions (hash, user_id, expires) VALUES (?, ?, ?)').run(hash(session), account.id, now() + 30 * day);
    json(response, { signedIn: true }, 200, { 'Set-Cookie': sessionCookie(session, config) });
  }

  async function customerFor(user) {
    if (user.customer) return user.customer;
    const customer = await stripe('customers', { email: user.email, 'metadata[xray_user]': user.id }, `xray-customer-${user.id}`);
    if (!validStripeIds.test(customer.id)) throw new RequestError(502, '無法建立付款帳戶。');
    db.prepare('UPDATE users SET customer = ? WHERE id = ?').run(customer.id, user.id);
    entitlements.delete(user.id);
    return customer.id;
  }

  async function serialize(user, callback) {
    if (operations.has(user.id)) throw new RequestError(409, '正在準備付款頁，請稍候。');
    operations.set(user.id, true);
    try {
      return await callback();
    } finally {
      operations.delete(user.id);
    }
  }

  async function checkout(request, response) {
    const user = requireUser(request);
    const { plan } = await readJson(request);
    if (!planKinds.includes(plan)) throw invalid('請選擇有效的付款方案。');
    limit(`checkout:${user.id}`, 10, minute);

    const session = await serialize(user, async () => {
      const current = await entitlement(user, true);
      if (current.status === 'active') throw new RequestError(409, '你的 Pro 權限已啟用，請使用方案管理。');
      await priceList();
      if (validStripeIds.test(user.checkout ?? '')) {
        const pending = await stripe(`checkout/sessions/${user.checkout}`);
        if (pending.status === 'open' && pending.metadata?.xray_plan === plan) return pending;
        if (pending.status === 'open') await stripe(`checkout/sessions/${user.checkout}/expire`, {});
        if (pending.status === 'complete' && (pending.payment_status === 'paid' || pending.mode === 'subscription')) {
          entitlements.delete(user.id);
          const verified = await entitlement(user, true);
          if (verified.status === 'active') throw new RequestError(409, '你的 Pro 權限已啟用，請使用方案管理。');
        }
      }
      const customer = await customerFor(user);
      const created = await stripe('checkout/sessions', {
        mode: plan === 'lifetime' ? 'payment' : 'subscription',
        customer,
        'line_items[0][price]': config.prices[plan],
        'line_items[0][quantity]': '1',
        'metadata[xray_plan]': plan,
        'metadata[xray_user]': user.id,
        ...(plan === 'lifetime'
          ? { 'payment_intent_data[metadata][xray_user]': user.id, 'payment_intent_data[metadata][xray_plan]': plan }
          : { 'subscription_data[metadata][xray_user]': user.id, 'subscription_data[metadata][xray_plan]': plan }),
        locale: 'zh-TW',
        success_url: `${config.origin}/?billing=success`,
        cancel_url: `${config.origin}/?billing=cancel`,
      }, `xray-checkout-${user.id}-${plan}-${secureToken()}`);
      db.prepare('UPDATE users SET checkout = ? WHERE id = ?').run(created.id, user.id);
      return created;
    });
    json(response, { url: session.url });
  }

  async function portal(request, response) {
    const user = requireUser(request);
    if (!user.customer) throw new RequestError(404, '此帳戶尚無付款紀錄。');
    limit(`portal:${user.id}`, 10, minute);
    await readJson(request);
    const session = await stripe('billing_portal/sessions', {
      customer: user.customer,
      return_url: `${config.origin}/?billing=portal`,
    });
    json(response, { url: session.url });
  }

  async function webhook(request, response) {
    const payload = await body(request, 512_000);
    if (!validateWebhook(payload, request.headers['stripe-signature'], config.stripeWebhookSecret, now())) {
      throw new RequestError(400, 'Webhook 簽章驗證失敗。');
    }
    let event;
    try {
      event = JSON.parse(payload);
    } catch {
      throw invalid();
    }
    const customer = event?.data?.object?.customer;
    if (typeof customer === 'string') {
      const user = db.prepare('SELECT id FROM users WHERE customer = ?').get(customer);
      if (user) entitlements.delete(user.id);
    }
    json(response, { received: true });
  }

  async function route(request, response, url, proCases) {
    const path = url.pathname;
    const method = request.method;
    const isBilling = path.startsWith('/api/billing/');
    if (!isBilling && path !== '/api/content/pro') return false;
    if (method === 'GET' && path === '/api/billing/plans') {
      json(response, configured ? { configured, prices: await priceList() } : { configured, prices: [] });
      return true;
    }
    if (method === 'GET' && path === '/api/billing/state') {
      const user = configured ? findUser(request) : undefined;
      const fresh = url.searchParams.get('fresh') === '1';
      if (fresh && user) limit(`refresh:${user.id}`, 12, minute);
      json(response, { ...(await entitlement(user, fresh)), ...(user ? { email: user.email, scope: hash(`xray-entitlement:${user.id}`).slice(0, 32) } : {}), configured });
      return true;
    }
    if (method === 'GET' && path === '/api/content/pro') {
      const user = configured ? findUser(request) : undefined;
      if ((await entitlement(user)).status !== 'active') throw new RequestError(403, '此內容適用於已啟用的 Pro 帳戶。');
      json(response, { cases: await proCases() });
      return true;
    }
    if (!configured) throw new RequestError(503, '付款服務目前無法使用。');
    if (method !== 'POST') throw new RequestError(405, '此操作需要 POST。');
    if (path === '/api/billing/webhook') {
      await webhook(request, response);
      return true;
    }
    if (request.headers.origin !== config.origin || request.headers['sec-fetch-site'] === 'cross-site') {
      throw new RequestError(403, '請從投照筆記頁面發起此操作。');
    }
    if (path === '/api/billing/login') await emailLogin(request, response);
    else if (path === '/api/billing/verify') await verifyLogin(request, response);
    else if (path === '/api/billing/checkout') await checkout(request, response);
    else if (path === '/api/billing/portal') await portal(request, response);
    else if (path === '/api/billing/logout') {
      const token = readCookie(request);
      if (token) db.prepare('DELETE FROM sessions WHERE hash = ?').run(hash(token));
      json(response, { signedOut: true }, 200, { 'Set-Cookie': sessionCookie('', config, 0) });
    } else throw new RequestError(404, '找不到服務。');
    return true;
  }

  return { route, close: () => db?.close() };
}
