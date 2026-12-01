import '../styles/billing.css';

type Plan = 'monthly' | 'annual' | 'lifetime';
type Status = 'free' | 'active' | 'expired';

export interface Entitlement {
  status: Status;
  plan?: Plan;
  qa: boolean;
  scope?: string;
}

interface Account extends Omit<Entitlement, 'qa'> {
  email?: string;
  validUntil?: number;
  verifiedAt?: number;
  configured?: boolean;
}

interface Price {
  plan: Plan;
  currency: string;
  amount: number;
  decimals: number;
}

interface PlanList {
  configured: boolean;
  prices: Price[];
}

const planNames: Record<Plan, string> = { monthly: '月繳', annual: '年繳', lifetime: '終身方案' };
const planUnits: Record<Plan, string> = { monthly: '／月', annual: '／年', lifetime: '一次付款' };
const planOrder: Plan[] = ['monthly', 'annual', 'lifetime'];
const accountKey = 'xray/billing/account-v1';
const qaKey = 'xray/billing/qa-v1';
const threeDays = 3 * 24 * 60 * 60 * 1000;
const qaEnabled = import.meta.env.DEV || import.meta.env.VITE_BILLING_QA === '1';

function storageRead(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageWrite(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable in privacy mode.
  }
}

function isStatus(value: unknown): value is Status {
  return value === 'free' || value === 'active' || value === 'expired';
}

function isPlan(value: unknown): value is Plan {
  return value === 'monthly' || value === 'annual' || value === 'lifetime';
}

function readCachedAccount(): Account {
  try {
    const parsed = JSON.parse(storageRead(accountKey) ?? '{}') as Account;
    if (isStatus(parsed.status) && typeof parsed.verifiedAt === 'number' && Number.isFinite(parsed.verifiedAt)) {
      return {
        status: parsed.status,
        ...(isPlan(parsed.plan) ? { plan: parsed.plan } : {}),
        ...(typeof parsed.validUntil === 'number' && Number.isFinite(parsed.validUntil) ? { validUntil: parsed.validUntil } : {}),
        ...(typeof parsed.scope === 'string' && /^[a-f0-9]{32}$/.test(parsed.scope) ? { scope: parsed.scope } : {}),
        verifiedAt: parsed.verifiedAt,
      };
    }
  } catch {
    return { status: 'free' };
  }
  return { status: 'free' };
}

async function api<T>(path: string, options: { signal?: AbortSignal; body?: Record<string, unknown> } = {}): Promise<T> {
  const response = await fetch(`/api/billing/${path}`, {
    method: options.body ? 'POST' : 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    signal: options.signal ?? AbortSignal.timeout(16_000),
    ...(options.body ? {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options.body),
    } : {}),
  });
  const isJson = response.headers.get('content-type')?.includes('application/json');
  if (!isJson) throw new Error('目前無法連線至付款服務。');
  const data = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(data.error || '操作未完成，請稍後重試。');
  return data;
}

function escapeText(value: string): string {
  const span = document.createElement('span');
  span.textContent = value;
  return span.innerHTML;
}

function currencyText(price: Price): string {
  const formatter = new Intl.NumberFormat('zh-TW', { style: 'currency', currency: price.currency });
  return formatter.format(price.amount / 10 ** price.decimals);
}

export function createBilling(onEntitlementChange: () => void) {
  let account = readCachedAccount();
  const storedQa = qaEnabled ? storageRead(qaKey) : null;
  let qa: Status | null = isStatus(storedQa) ? storedQa : null;
  let plans: PlanList | undefined;
  let mode: 'plans' | 'signin' | 'confirm' = 'plans';
  let trigger: HTMLElement | undefined;
  let loginToken = '';
  let message = '';
  let pending = false;
  let expirationTimer: number | undefined;

  const dialog = document.createElement('dialog');
  dialog.className = 'billing-dialog';
  dialog.setAttribute('aria-labelledby', 'billing-title');
  document.body.append(dialog);

  function entitlement(): Entitlement {
    if (qa) return { status: qa, ...(qa === 'active' ? { plan: 'annual' } : {}), qa: true };
    const elapsed = Date.now() - (account.verifiedAt ?? 0);
    const stale = elapsed < 0 || elapsed >= threeDays || Date.now() >= (account.validUntil ?? Infinity);
    const status = account.status === 'active' && stale ? 'expired' : account.status;
    return {
      status,
      ...(account.plan ? { plan: account.plan } : {}),
      ...(account.scope ? { scope: account.scope } : {}),
      qa: false,
    };
  }

  function scheduleExpiry() {
    window.clearTimeout(expirationTimer);
    if (entitlement().status !== 'active' || qa) return;
    const expires = Math.min((account.verifiedAt ?? 0) + threeDays, account.validUntil ?? Infinity);
    expirationTimer = window.setTimeout(() => {
      onEntitlementChange();
      if (dialog.open && mode === 'plans') render();
    }, Math.max(0, expires - Date.now()));
  }

  function applyAccount(next: Account) {
    const before = entitlement();
    account = next;
    scheduleExpiry();
    const after = entitlement();
    if (before.status !== after.status || before.plan !== after.plan || before.scope !== after.scope) {
      onEntitlementChange();
    }
  }

  function commit(next: Account) {
    const verifiedAt = Date.now();
    const { status, plan, validUntil, scope } = next;
    storageWrite(accountKey, JSON.stringify({ status, plan, validUntil, scope, verifiedAt }));
    applyAccount({ ...next, verifiedAt });
  }

  async function refresh(fresh = false) {
    const next = await api<Account>(fresh ? 'state?fresh=1' : 'state');
    if (!isStatus(next.status)) throw new Error('會員狀態格式錯誤。');
    // A static deployment or unavailable provider should preserve the time-bounded offline view.
    if (next.configured === false) return;
    commit(next);
  }

  async function loadPrices() {
    try {
      plans = await api<PlanList>('plans');
    } catch {
      plans = { configured: false, prices: [] };
    }
  }

  function planCards(): string {
    if (!plans) return '<p class="billing-note">正在取得方案與費用…</p>';
    if (!plans.configured) {
      return '<p class="billing-note">目前無法取得方案與費用。免費教材可繼續使用。</p>';
    }
    return `<div class="billing-prices">${planOrder.map((plan) => {
      const price = plans?.prices.find((entry) => entry.plan === plan);
      if (!price) return '';
      return `
        <section class="billing-price">
          <h3>${planNames[plan]}</h3>
          <p><strong>${escapeText(currencyText(price))}</strong> <span>${planUnits[plan]}</span></p>
          <button type="button" class="button" data-billing-action="checkout" data-plan="${plan}" ${pending ? 'disabled' : ''}>選擇${planNames[plan]}</button>
        </section>`;
    }).join('')}</div><p class="billing-note">月繳與年繳依選擇的週期自動續約，可在方案管理取消。終身方案採一次付款。</p>`;
  }

  function plansView(): string {
    const current = entitlement();
    const active = current.status === 'active';
    const status = active
      ? `Pro 使用中${current.plan ? ` · ${planNames[current.plan]}` : ''}`
      : current.status === 'expired' ? 'Pro 權限已到期' : '免費核心教材';
    return `
      <div class="billing-status">
        <div><strong>${current.qa ? `本機測試 · ${status}` : status}</strong>${account.email ? `<small>${escapeText(account.email)}</small>` : ''}</div>
        ${account.email ? '<button type="button" class="button" data-billing-action="signout">登出</button>' : ''}
      </div>
      <dl class="billing-compare">
        <div><dt>免費核心</dt><dd>胸部 PA、膝關節 AP、重點與隨堂測驗</dd></div>
        <div><dt>投照筆記 Pro</dt><dd>全身分區教材、進階影像練習與離線教材</dd></div>
      </dl>
      ${active ? '' : planCards()}
      <div class="billing-actions">
        ${account.email && account.status !== 'free'
          ? '<button type="button" class="button" data-billing-action="portal">管理方案與付款</button>'
          : ''}
        <button type="button" class="button" data-billing-action="restore" ${pending ? 'disabled' : ''}>${account.email ? '同步購買狀態' : '登入或恢復購買'}</button>
      </div>
      ${qaEnabled ? `
      <details class="billing-qa" ${qa ? 'open' : ''}>
        <summary>開發測試控制</summary>
        <label>本機測試權限
          <select data-billing-qa>
            <option value="" ${qa === null ? 'selected' : ''}>使用實際帳戶狀態</option>
            <option value="free" ${qa === 'free' ? 'selected' : ''}>免費</option>
            <option value="active" ${qa === 'active' ? 'selected' : ''}>Pro 使用中</option>
            <option value="expired" ${qa === 'expired' ? 'selected' : ''}>Pro 已到期</option>
          </select>
        </label>
        <p>測試設定僅影響此瀏覽器的畫面與開發教材。</p>
      </details>` : ''}`;
  }

  function modeView(): string {
    if (mode === 'signin') {
      return `
        <p>輸入購買時使用的電子郵件以登入或恢復權限。若你是第一次購買，請輸入想用來接收付款通知的地址。</p>
        <form class="billing-form" data-email-form>
          <label for="billing-email">電子郵件</label>
          <input id="billing-email" type="email" name="email" autocomplete="email" required maxlength="254">
          <div class="billing-actions">
            <button type="submit" class="button primary" ${pending ? 'disabled' : ''}>寄送登入連結</button>
            <button type="button" class="button" data-billing-action="back">返回方案</button>
          </div>
        </form>`;
    }
    if (mode === 'confirm') {
      return `
        <p>確認登入，連結將在這台裝置開啟你的投照筆記帳戶與購買紀錄。</p>
        <div class="billing-actions">
          <button type="button" class="button primary" data-billing-action="confirm" ${pending ? 'disabled' : ''}>確認登入</button>
          <button type="button" class="button" data-billing-action="back">返回方案</button>
        </div>`;
    }
    return plansView();
  }

  function render() {
    const title = mode === 'plans' ? '投照筆記 Pro' : '登入與恢復購買';
    const focusedAction = dialog.contains(document.activeElement)
      ? (document.activeElement as HTMLElement).dataset.billingAction
      : undefined;
    dialog.innerHTML = `
      <header class="billing-header">
        <h2 id="billing-title">${title}</h2>
        <button type="button" class="button billing-close" data-billing-action="close" aria-label="關閉" autofocus>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>
        </button>
      </header>
      <div class="billing-body">${modeView()}
        <p class="billing-message" role="status">${escapeText(message)}</p>
      </div>`;
    if (dialog.open && focusedAction) {
      dialog.querySelector<HTMLElement>(`[data-billing-action="${focusedAction}"]`)?.focus();
    }
  }

  function setMessage(value: string) {
    message = value;
    const region = dialog.querySelector('.billing-message');
    if (region) region.textContent = value;
  }

  function show(view: typeof mode, opener?: HTMLElement) {
    if (!dialog.open) trigger = opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : undefined);
    mode = view;
    render();
    if (!dialog.open) dialog.showModal();
    if (mode === 'signin') dialog.querySelector<HTMLInputElement>('input')?.focus();
  }

  function open(opener?: HTMLElement) {
    if (!dialog.open) message = '';
    show('plans', opener);
    void loadPrices().then(() => {
      if (dialog.open && mode === 'plans') render();
    });
  }

  async function withPending(work: () => Promise<void>, control: HTMLButtonElement | null) {
    if (pending) return;
    pending = true;
    if (control) control.disabled = true;
    setMessage('');
    try {
      await work();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '操作未完成，請稍後重試。');
    } finally {
      pending = false;
      if (control) control.disabled = false;
      dialog.querySelectorAll<HTMLButtonElement>('button[disabled]').forEach((button) => { button.disabled = false; });
    }
  }

  async function redirectToStripe(path: 'checkout' | 'portal', body: Record<string, unknown>) {
    const { url } = await api<{ url: string }>(path, { body });
    const target = new URL(url);
    if (!['https://checkout.stripe.com', 'https://billing.stripe.com'].includes(target.origin) || target.username || target.password) {
      throw new Error('付款連結無效。');
    }
    window.location.assign(target.href);
  }

  dialog.addEventListener('click', (event) => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-billing-action]');
    if (!button) return;
    const action = button.dataset.billingAction;
    if (action === 'close') {
      dialog.close();
    } else if (action === 'back') {
      message = '';
      loginToken = '';
      show('plans');
      void loadPrices().then(() => { if (dialog.open && mode === 'plans') render(); });
    } else if (action === 'restore' && !account.email) {
      message = '';
      show('signin');
    } else if (action === 'restore') {
      void withPending(async () => {
        await refresh(true);
        open();
        setMessage('已同步購買狀態。');
      }, button);
    } else if (action === 'checkout' && isPlan(button.dataset.plan)) {
      const plan = button.dataset.plan;
      if (account.email) {
        void withPending(() => redirectToStripe('checkout', { plan }), button);
      } else {
        message = '';
        show('signin');
      }
    } else if (action === 'portal') {
      void withPending(() => redirectToStripe('portal', {}), button);
    } else if (action === 'signout') {
      void withPending(async () => {
        await api('logout', { body: {} });
        commit({ status: 'free' });
        open();
      }, button);
    } else if (action === 'confirm' && loginToken) {
      void withPending(async () => {
        await api('verify', { body: { token: loginToken } });
        loginToken = '';
        await refresh(true);
        open();
        setMessage('已登入並同步購買狀態。');
      }, button);
    }
  });

  dialog.addEventListener('submit', (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches('[data-email-form]')) return;
    event.preventDefault();
    const email = new FormData(form).get('email');
    void withPending(async () => {
      await api('login', { body: { email } });
      setMessage('登入連結已寄出。請在電子郵件中開啟連結，然後確認登入。');
    }, form.querySelector('button[type="submit"]'));
  });

  dialog.addEventListener('change', (event) => {
    if (!(event.target instanceof HTMLSelectElement) || !event.target.matches('[data-billing-qa]')) return;
    qa = isStatus(event.target.value) ? event.target.value : null;
    storageWrite(qaKey, qa);
    scheduleExpiry();
    onEntitlementChange();
    render();
    dialog.querySelector<HTMLElement>('[data-billing-qa]')?.focus();
  });

  dialog.addEventListener('close', () => {
    if (trigger?.isConnected) trigger.focus();
    trigger = undefined;
  });

  function readLoginLink() {
    const url = new URL(location.href);
    const match = /^#billing-login=([a-f0-9]{64})$/.exec(url.hash);
    if (!match?.[1]) return;
    loginToken = match[1];
    url.hash = '';
    history.replaceState(null, '', url);
    setMessage('');
    show('confirm');
  }

  async function init() {
    scheduleExpiry();
    readLoginLink();
    const url = new URL(location.href);
    const returning = url.searchParams.get('billing');
    if (returning) {
      url.searchParams.delete('billing');
      history.replaceState(null, '', url);
    }

    try {
      await refresh(returning === 'success' || returning === 'portal');
    } catch {
      // Keep the bounded offline view when the billing provider is unavailable.
    }
    if (returning === 'success' || returning === 'cancel' || returning === 'portal') {
      open();
      if (returning === 'success') {
        setMessage(account.email && account.status === 'active'
          ? '購買已確認，Pro 權限已啟用。'
          : '付款狀態正在確認。可稍後使用「同步購買狀態」查詢。');
      } else if (returning === 'cancel') {
        setMessage('已返回方案頁。');
      }
    }
  }

  window.addEventListener('hashchange', readLoginLink);
  window.addEventListener('online', () => { void refresh().catch(() => {}); });
  window.addEventListener('storage', (event) => {
    if (event.key !== accountKey) return;
    const cached = readCachedAccount();
    applyAccount(cached.scope && cached.scope === account.scope && account.email ? { ...cached, email: account.email } : cached);
    if (dialog.open && mode === 'plans') render();
  });
  return { open, init, entitlement };
}
