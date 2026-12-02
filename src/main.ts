import './styles/app.css';
import { icon } from './components/icons';
import { esc, imageSource, link, required } from './components/html';
import { dialog } from './components/dialog';
import { createBilling } from './components/billing';
import { contentFixture, publicPreview, readOnly } from './data/release';
import { bookmark, renderStudy, title, toggle, layerLabels, viewLabels } from './components/study';
import { connectRadiograph, radiographMarkup } from './components/radiograph';
import type { Layer, View, PoseViewer } from './components/pose';
import { core } from './data/core';
import generated from './data/catalog.generated.json';
import { anatomyAssets, anatomyFor, imageAssets, mediaFor, radiographFor, resourceURL } from './data/assets';
import { loadPro, offlineLessons, cacheContentPack, clearContentPacks, supportsContentPack, type ContentEntitlement } from './data/access';
import { catalogSchema, lessonsSchema, regions, regionSchema, type AssetAudit, type CatalogEntry, type Lesson, type RadiographRecord } from './data/schema';
import { study } from './state';
import { installApp, offlinePackStatus, onPwaStateChange, pwaState, registerPwa, saveOfflinePack } from './pwa';

const catalog = catalogSchema.parse(generated);
const available = new Map(catalog.map((item) => [item.id, item]));
const coreById = new Map(lessonsSchema.parse(core).map((item) => [item.id, item]));
const main = required('#main');
const nav = required('#lesson-nav');
const search = required<HTMLInputElement>('#lesson-search');
const regionFilter = required<HTMLSelectElement>('#region-filter');
const progressFilter = required<HTMLSelectElement>('#progress-filter');
const announcement = required('#announcement');
const billing = readOnly ? undefined : createBilling(() => { void updateEntitlement(); });
const state = (): ContentEntitlement => {
  if (billing) return billing.entitlement();
  if (publicPreview) return { status: 'active', qa: false, publicPreview: true, scope: 'public-preview' };
  return contentFixture ? { status: 'active', qa: true } : { status: 'free', qa: false };
};

let entry = catalog[0];
let filter = 'all';
let catalogExpanded = false;
let proLessons = new Map<string, Lesson>();
let proState: 'idle' | 'loading' | 'live' | 'offline' | 'denied' = 'idle';
let lastEntitlement = state();
let entitlementVersion = 0;
let renderVersion = 0;
let activeKey = '';
let viewer: PoseViewer | undefined;
let xrayZoom: ReturnType<typeof connectRadiograph> | undefined;
let retryQuiz = false;

const lesson = () => entry.pro ? proLessons.get(entry.id) : coreById.get(entry.id);
const proActive = () => state().status === 'active';
const announce = (text: string) => { announcement.textContent = text; };

required('#search-icon').innerHTML = icon('search');
required('.top-action[data-action="credits"]').innerHTML = `${icon('book')}<span>來源與授權</span>`;
required('.top-action[data-action="offline"]').innerHTML = `${icon('scan')}<span>離線</span>`;
regionFilter.innerHTML = '<option value="all">全部區域</option>' +
  Object.entries(regions).map(([id, label]) => `<option value="${id}">${label}</option>`).join('');

function updateBillingButton() {
  const label = proActive() ? '管理 Pro' : state().status === 'expired' ? '恢復 Pro' : '探索 Pro';
  const button = required('.topbar-actions [data-action="billing"]');
  button.hidden = readOnly;
  button.textContent = label;
}

const searchable = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function renderLibrary() {
  const query = searchable(search.value);
  const compact = !query && regionFilter.value === 'all' && progressFilter.value === 'all' && filter === 'all';
  nav.classList.toggle('compact-default', compact && !catalogExpanded);
  const indexToggle = required<HTMLButtonElement>('[data-action="catalog-expand"]');
  indexToggle.hidden = !compact;
  indexToggle.setAttribute('aria-expanded', String(catalogExpanded));
  indexToggle.textContent = catalogExpanded ? '收合索引' : '展開索引';
  const filtered = catalog.filter((item) => {
    if (filter === 'saved' && !study.favorite(item.id)) return false;
    if (filter === 'recent' && !study.recent.includes(item.id)) return false;
    if (regionFilter.value !== 'all' && regionFilter.value !== item.region) return false;
    const progress = study.answer(item.id);
    if (progressFilter.value === 'complete' && !progress?.correct) return false;
    if (progressFilter.value === 'review' && (!progress || progress.correct)) return false;
    if (progressFilter.value === 'new' && progress) return false;
    const descriptors: Record<string, string> = { LAT: '側位 lateral', OBL: '斜位 oblique', AP: '前後位 anteroposterior', PA: '後前位 posteroanterior', DP: '背蹠位' };
    const text = searchable([item.name, item.projection, item.code, descriptors[item.code], item.english, ...item.keywords].join(' '));
    return query.split(' ').every((word) => /^(ap|pa|lat|obl|dp|opg)$/.test(word)
      ? searchable(item.code).split(' ').includes(word)
      : text.includes(word));
  });
  required('#lesson-count').textContent = `${filtered.length} 個投照${publicPreview ? '・開放試閱' : ''}`;
  const row = (item: CatalogEntry) => {
    const progress = study.answer(item.id);
    const extra = item.pro && !proActive() ? ' · Pro' : progress?.correct ? ' · 已完成' : progress ? ' · 需複習' : '';
    return `<a class="lesson-link" href="#${item.id}" ${item.id === entry.id ? 'aria-current="page"' : ''}>
      <span class="lesson-code">${esc(item.code)}</span>
      <span class="lesson-link-title"><strong>${esc(item.name)}</strong><small>${esc(item.projection)}${extra}</small></span>
      ${icon('chevron')}
    </a>`;
  };
  if (filter === 'recent') {
    nav.innerHTML = study.recent.flatMap((id) => filtered.filter((item) => item.id === id)).map(row).join('');
  } else if (query || regionFilter.value !== 'all') {
    nav.innerHTML = filtered.map(row).join('');
  } else {
    nav.innerHTML = [
      ['免費核心', filtered.filter((item) => !item.pro)] as const,
      ...Object.entries(regions).map(([key, label]) => [label, filtered.filter((item) => item.pro && item.region === key)] as const),
    ].filter(([, items]) => items.length).map(([label, items]) =>
      `<div class="nav-group"><h3>${label}</h3>${items.map(row).join('')}</div>`).join('');
  }
  if (!filtered.length) nav.innerHTML = `<p class="empty">${query ? '找不到符合條件的投照。' : '此篩選沒有教材。'}</p>`;
}

function updatePoseMode(host: HTMLElement, active: boolean) {
  const stage = host.closest<HTMLElement>('.pose-stage');
  if (!stage) return;
  host.classList.toggle('rendered', active);
  required('.pose-controls', stage).hidden = !active;
  required('.pose-hint', stage).hidden = !active;
  const status = required('.pose-status', stage);
  status.hidden = active;
  if (!active) status.textContent = '2D 擺位示意';
  const angle = stage.closest('.plate')?.querySelector<HTMLElement>('.angle-control');
  if (angle) angle.hidden = !active;
}

async function renderPose(value: Lesson, version: number) {
  const host = required('.pose-viewer', main);
  const bone = anatomyFor(value.id);
  if (!bone) return;
  const active = () => renderVersion === version;
  try {
    const { createPoseViewer, initialAngle } = await import('./components/pose');
    if (!active()) return;
    const next = await createPoseViewer(host, value, bone, {
      onContext(isActive) { if (active()) updatePoseMode(host, isActive); },
      onRotate() {
        if (active()) main.querySelectorAll('[data-view]').forEach((button) => button.setAttribute('aria-pressed', 'false'));
      },
    });
    if (!active()) { next.destroy(); return; }
    viewer = next;
    const initial = initialAngle(value);
    const slider = main.querySelector<HTMLInputElement>('[data-angle]');
    if (slider) {
      slider.value = String(initial);
      const output = slider.parentElement?.querySelector('output');
      if (output) output.value = `${initial}°`;
    }
    for (const key of Object.keys(layerLabels) as Layer[]) {
      const button = main.querySelector(`[data-action="${key}"]`);
      if (button) viewer.setLayer(key, button.getAttribute('aria-checked') === 'true');
    }
    updatePoseMode(host, true);
  } catch {
    if (active()) updatePoseMode(host, false);
  }
}

function renderLocked() {
  let message = '這個投照包含在 Pro 全身圖譜。免費胸部 PA 與膝關節 AP 隨時可以查閱。';
  let action = '<button class="button primary" data-action="billing">比較方案</button>';
  if (proActive()) {
    const loading = proState === 'loading' || proState === 'idle';
    message = loading ? '正在讀取這個投照。' : proState === 'denied'
      ? '請到會員方案頁同步購買狀態，再查閱這個投照。'
      : '這個投照未儲存在此裝置。重新連線後即可讀取。';
    action = loading ? '' : '<button class="button primary" data-action="retry-load">重新整理權限與教材</button>';
  } else if (state().status === 'expired') {
    message = '目前 Pro 權限已到期或需要驗證。同步購買狀態後可恢復查閱。';
    action = '<button class="button primary" data-action="billing">恢復或續訂</button>';
  }
  if (readOnly && !contentFixture && !publicPreview) {
    message = '公開版提供胸部 PA 與膝關節 AP。這個投照可在全身索引中查找。';
    action = '';
  }
  main.innerHTML = title(entry, '') + `
    <section class="access-panel"><div class="access-illustration">${icon('book')}</div><h2>${proActive() ? '讀取教材' : 'Pro 全身圖譜'}</h2>
      <p role="status">${message}</p><div>${action}<a class="button" href="#chest-pa">查閱免費胸部 PA</a></div></section>`;
}

function renderCurrent(force = false) {
  const value = lesson();
  const key = `${entry.id}:${value ? 'lesson' : proState}:${state().status}`;
  if (!force && key === activeKey) return;
  activeKey = key;
  const version = ++renderVersion;
  viewer?.destroy();
  viewer = undefined;
  if (!value) { renderLocked(); return; }
  const sameRegion = catalog.filter((item) => item.region === entry.region && (proActive() || !item.pro));
  const pool = entry.pro ? sameRegion : catalog.filter((item) => !item.pro);
  const next = pool.length > 1 ? pool[(pool.findIndex((item) => item.id === entry.id) + 1) % pool.length] : undefined;
  main.innerHTML = renderStudy(value, entry, anatomyFor(entry.id), radiographFor(entry.id), {
    labels: study.labels, saved: study.favorite(entry.id), hasAnswer: Boolean(study.answer(entry.id)), next,
  });
  void renderPose(value, version);
}

async function updateEntitlement() {
  const version = ++entitlementVersion;
  const before = lastEntitlement;
  const next = state();
  lastEntitlement = next;
  updateBillingButton();
  renderLibrary();
  if (before.scope && !before.qa && !next.qa && (before.scope !== next.scope || next.status === 'free')) {
    clearContentPacks(before);
  }
  if (next.status !== 'active') {
    proLessons = new Map();
    proState = 'idle';
    renderCurrent();
    return;
  }
  if (before.qa !== next.qa || before.scope !== next.scope) proLessons.clear();
  proState = 'loading';
  renderCurrent();
  try {
    const lessons = await loadPro(next);
    if (version !== entitlementVersion) return;
    proLessons = new Map(lessons.map((item) => [item.id, item]));
    proState = 'live';
  } catch (error) {
    if (version !== entitlementVersion) return;
    const denied = error instanceof Error && error.message === 'access';
    if (denied) clearContentPacks(next);
    const cached = denied ? [] : offlineLessons(next);
    proLessons = new Map(cached.map((item) => [item.id, item]));
    proState = denied ? 'denied' : 'offline';
  }
  if (entry.pro && lesson()) study.visit(entry.id);
  renderLibrary();
  renderCurrent();
}

function navigate(initial = false) {
  const id = location.hash.slice(1);
  if (id === 'main' || (!readOnly && id.startsWith('billing-login='))) return;
  const next = available.get(id) ?? catalog[0];
  if (!initial && next.id === entry.id) return;
  dialog.close(false);
  entry = next;
  if (!entry.pro || lesson()) study.visit(entry.id);
  renderLibrary();
  renderCurrent();
  document.title = `${entry.projection}｜投照筆記`;
  if (!initial) {
    main.scrollIntoView({ block: 'start' });
    main.focus({ preventScroll: true });
    announce(`已開啟${entry.projection}`);
  }
}

function showStep(tab: HTMLElement) {
  Array.from(tab.parentElement?.children ?? []).forEach((node) => {
    const option = node as HTMLElement;
    const panel = document.getElementById(option.getAttribute('aria-controls') ?? '');
    option.tabIndex = option === tab ? 0 : -1;
    option.setAttribute('aria-selected', String(option === tab));
    if (panel) panel.hidden = option !== tab;
  });
}

function renderQuiz(value: Lesson, trigger?: HTMLElement) {
  const recorded = retryQuiz ? undefined : study.answer(value.id);
  const test = value.quiz;
  dialog.open(`${value.name} ${value.code} · 隨堂測驗`, `<div class="dialog-body">
    <form id="quiz-form"><fieldset ${recorded ? 'disabled' : ''}>
      <legend>${esc(test.prompt)}</legend>
      ${test.options.map((option, i) => `<label class="quiz-option ${recorded && i === test.correct ? 'correct-answer' : ''}">
        <input type="radio" name="answer" value="${i}" required ${i === recorded?.answer ? 'checked' : ''}>${esc(option)}</label>`).join('')}
    </fieldset>
    ${recorded ? `<div id="quiz-result" class="answer-result" tabindex="-1"><strong>${recorded.answer === test.correct ? '答對了' : '再看看影像判準'}</strong>
      <p>${esc(test.explanation)}</p></div><button type="button" class="button" data-action="retry-quiz">再練習一次</button>`
      : '<button class="button primary" type="submit">確認答案</button>'}</form>
    </div>`, 'quiz', trigger);
}

function auditMarkup(record: AssetAudit, title: string, notes: string[] = []) {
  return `<li><strong>${esc(title)}</strong><small>${esc(record.author)} · ${record.license_url ? link(record.license_url, record.license) : esc(record.license)}
    · ${link(record.source_url, '原始素材')}<br>${esc(record.modification_note)}<br>查核日期 <time datetime="${record.reviewed_date}">${record.reviewed_date}</time>${notes.map(note => `<br>${esc(note)}`).join('')}</small></li>`;
}

function radiographAudit(record: RadiographRecord, title: string) {
  const notes = record.projection_verification ? [record.projection_verification] : [];
  if (record.subject_type === 'phantom') notes.push('實體模體攝影，供擺位幾何與照野練習。');
  if (record.landmarks?.length) notes.push(record.label_review_status === 'reviewed' ? '解剖標示已由放射師覆核。' : '解剖標示待放射師覆核。');
  return auditMarkup(record, title, notes);
}

function openCredits(trigger: HTMLElement) {
  const current = lesson();
  const bone = anatomyFor(entry.id);
  const image = radiographFor(entry.id);
  const fullAudit = [
    ...Object.entries(anatomyAssets).flatMap(([, asset]) => asset ? [
      auditMarkup(asset.modelAudit, `${asset.title} · 3D`),
      ...(asset.posterAudit ? [auditMarkup(asset.posterAudit, `${asset.title} · 2D`)] : []),
      ...(asset.illustrationAudit ? [auditMarkup(asset.illustrationAudit, asset.illustrationTitle ?? asset.title)] : []),
    ] : []),
    ...Object.entries(imageAssets).flatMap(([id, asset]) => asset ? [radiographAudit(asset, available.get(id)?.projection ?? id)] : []),
  ].join('');
  dialog.open('教材來源與授權', `<div class="dialog-body credits">
    <h3>${esc(entry.projection)}</h3>
    <p>繁中教材為教學草稿，放射師審閱待完成。模型用於理解相對位置。完整操作依投照重點及院內規範。</p>
    <ul>${current?.sources.map((source) => `<li>${link(source.url, source.name)}<small>${esc(source.note)}${source.reviewed_date ? `<br>查閱日期 <time datetime="${source.reviewed_date}">${source.reviewed_date}</time>` : ''}</small></li>`).join('') ?? ''}
      ${bone ? auditMarkup(bone.modelAudit, `${bone.title} · 3D`) : ''}
      ${bone?.posterAudit ? auditMarkup(bone.posterAudit, `${bone.title} · 2D`) : ''}
      ${bone?.illustrationAudit ? auditMarkup(bone.illustrationAudit, bone.illustrationTitle ?? bone.title) : ''}
      ${image ? radiographAudit(image, '真實 X 光參考影像') : ''}</ul>
    <details class="full-audit"><summary>全部圖像與模型授權</summary><ul>${fullAudit}</ul></details>
    </div>`, 'credits', trigger);
}

function openComparison(value: Lesson, trigger: HTMLElement) {
  const image = radiographFor(value.id);
  dialog.open('影像品質對照', `<div class="dialog-body comparison-dialog">
    ${image ? `<div class="xray-stage">${radiographMarkup(image, value.projection, study.labels)}</div>
      <p>同一張參考影像用於逐項比對。${esc(image.quality_note ?? '')}</p>` : ''}
    <div class="review-pair">${value.steps.slice(3).map(({ title: heading, text: body }) =>
      `<section><h3>${esc(heading)}</h3><p>${esc(body)}</p></section>`).join('')}</div>
    <button class="button primary" data-action="quiz">開始自我測驗</button>
    </div>`, 'quality', trigger);
}

function openAnatomy(trigger: HTMLElement) {
  const bone = anatomyFor(entry.id);
  if (!bone?.illustration || !bone.illustrationAudit) return;
  const record = bone.illustrationAudit;
  const title = bone.illustrationTitle ?? bone.title;
  dialog.open(title, `<div class="dialog-body anatomy"><img src="${esc(resourceURL(bone.illustration))}" alt="${esc(title)}">
    <p>${link(record.source_url, record.author)} · ${record.license_url ? link(record.license_url, record.license) : esc(record.license)}</p></div>`,
  'anatomy', trigger);
}

function openImage(trigger: HTMLElement) {
  const image = radiographFor(entry.id);
  if (!image) return;
  dialog.open(`${entry.name} ${entry.code} · X 光片`, `<div class="dialog-body xray-dialog">
    <div class="xray-dialog-tools">
      <div class="zoom-buttons" aria-label="縮放影像">
        <button class="button icon-only" data-zoom="-0.25" aria-label="縮小影像">−</button>
        <button class="button zoom-level" data-zoom="0" aria-label="回到原尺寸">100%</button>
        <button class="button icon-only" data-zoom="0.25" aria-label="放大影像">＋</button>
      </div>
      ${image.landmarks?.length ? toggle('labels', '解剖標示', study.labels) : ''}
    </div>
    <div class="xray-stage">${radiographMarkup(image, entry.projection, study.labels, true)}</div>
    <p>${image.subject_type === 'phantom' ? '實體模體攝影' : '參考影像'} · ${link(image.source_url, imageSource(image.source_url))}</p>
  </div>`, 'xray', trigger);
  xrayZoom = connectRadiograph(required('.radiograph-inspect', dialog.node), (zoom) => {
    required('.zoom-level', dialog.node).textContent = `${Math.round(zoom * 100)}%`;
  });
}

function installInstructions() {
  const pwa = pwaState();
  if (pwa.installed) return '<p>已安裝「投照筆記」。可從主畫面或應用程式清單開啟。</p>';
  return `${pwa.canInstall ? '<button class="button primary" data-action="install">安裝 App</button>' : ''}
    <ul class="install-steps">
      <li><strong>Android Chrome</strong> 選單 ⋮ →「安裝應用程式」或「加到主畫面」。</li>
      <li><strong>iPhone／iPad Safari</strong> 點「分享」→「加入主畫面」，再點「加入」。</li>
      <li><strong>桌機 Chrome／Edge</strong> 點網址列的安裝圖示，或在瀏覽器選單選擇安裝。</li>
    </ul>`;
}

function packButtons(trigger: HTMLElement, selected = entry.region) {
  const pwa = pwaState();
  const entitlement = state();
  const allowed = proState === 'live' && supportsContentPack(entitlement);
  dialog.open('離線與安裝', `<div class="dialog-body offline-dialog">
    <h3>安裝「投照筆記」</h3>
    <div id="install-guide">${installInstructions()}</div>
    <h3>離線教材</h3>
    <p id="offline-availability">${pwa.ready ? '已啟用離線功能。兩個免費核心投照可離線查閱。' : '連線載入一次後，可保存兩個免費核心投照。'}</p>
    ${!readOnly || contentFixture || publicPreview ? `<form id="offline-pack">
      <label>${publicPreview ? '分區教材' : 'Pro 區域教材'}<select name="region" aria-label="離線教材區域">
      ${Object.entries(regions).map(([id, label]) => `<option value="${id}" ${id === selected ? 'selected' : ''}>${label}</option>`).join('')}
      </select></label>
      ${allowed && pwa.ready && pwa.online ? '<button class="button primary" type="submit">儲存此區域</button>' : ''}
    </form>
    ${publicPreview ? '<p>全身教材目前開放試閱。可選擇區域儲存，方便離線查閱。</p>' :
      proActive() ? '<p>離線 Pro 教材可用到權限期限或需要重新上線驗證為止。</p>' :
      '<button class="button" data-action="billing">比較 Pro 離線方案</button>'}` : ''}
    <p class="pack-result" aria-live="polite"></p>
  </div>`, 'offline', trigger);
  void updatePackStatus();
}

async function updatePackStatus() {
  const form = dialog.node.querySelector<HTMLFormElement>('#offline-pack');
  if (!form || !pwaState().ready || !proActive()) return;
  const region = regionSchema.safeParse(new FormData(form).get('region'));
  if (!region.success) return;
  const list = catalog.filter((item) => item.region === region.data && item.pro);
  try {
    const { cached, total } = await offlinePackStatus(list.flatMap(({ id }) => mediaFor(id)));
    const stored = offlineLessons(state()).filter((item) => item.region === region.data).length;
    if (form.isConnected && new FormData(form).get('region') === region.data) {
      required('.pack-result', dialog.node).textContent = `此裝置已儲存 ${stored} 個教材、${cached}／${total} 個素材。`;
    }
  } catch {
    if (form.isConnected) required('.pack-result', dialog.node).textContent = '此瀏覽器目前無法查詢儲存空間。';
  }
}

async function savePack(form: HTMLFormElement) {
  const entitlement = state();
  const region = regionSchema.safeParse(new FormData(form).get('region'));
  if (!region.success || entitlement.status !== 'active' || proState !== 'live') return;
  const button = required<HTMLButtonElement>('button[type="submit"]', form);
  const select = required<HTMLSelectElement>('select', form);
  const result = required('.pack-result', dialog.node);
  const contents = [...proLessons.values()].filter((item) => item.region === region.data);
  button.disabled = true;
  select.disabled = true;
  result.textContent = '正在儲存此區域…';
  try {
    await saveOfflinePack(contents.flatMap(({ id }) => mediaFor(id)), ({ cached, total }) => {
      result.textContent = `正在儲存素材 ${cached}／${total}…`;
    });
    const now = state();
    if (now.status !== 'active' || now.scope !== entitlement.scope || now.qa !== entitlement.qa) {
      result.textContent = '會員權限已變更。重新同步後可儲存教材。';
    } else if (cacheContentPack(region.data, contents, now)) {
      result.textContent = `此區域已儲存，共 ${contents.length} 個投照。`;
    } else {
      result.textContent = '裝置空間不足或瀏覽器無法寫入教材。';
    }
  } catch {
    result.textContent = '部分素材無法儲存，請確認網路與裝置空間後再試。';
  } finally {
    select.disabled = false;
    button.disabled = false;
  }
}

search.addEventListener('input', renderLibrary);
regionFilter.addEventListener('change', renderLibrary);
progressFilter.addEventListener('change', renderLibrary);
window.addEventListener('hashchange', () => navigate());
window.addEventListener('online', () => { if (proActive()) void updateEntitlement(); });
window.addEventListener('offline', () => { if (proActive()) void updateEntitlement(); });
onPwaStateChange((pwa) => {
  const button = required('[data-action="offline"]');
  button.classList.toggle('is-offline', !pwa.online);
  button.setAttribute('aria-label', pwa.online ? '離線與安裝' : '離線與安裝（目前離線）');
  if (dialog.node.open) {
    const guide = dialog.node.querySelector('#install-guide');
    if (guide) guide.innerHTML = installInstructions();
    const notice = dialog.node.querySelector('#offline-availability');
    if (notice && pwa.ready) notice.textContent = '已啟用離線功能。兩個免費核心投照可離線查閱。';
  }
});

required('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
  main.scrollIntoView();
});
document.addEventListener('keydown', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (event.key === '/' && !event.altKey && !event.ctrlKey && !event.metaKey &&
      !document.querySelector('dialog[open]') && !target.matches('input, select, textarea, [contenteditable]')) {
    event.preventDefault();
    search.focus();
    return;
  }
  const tab = target.closest<HTMLElement>('[role="tab"]');
  if (!tab) return;
  const tabs = Array.from(tab.parentElement?.querySelectorAll<HTMLElement>('[role="tab"]') ?? []);
  const index = tabs.indexOf(tab);
  const moves = new Map([
    ['ArrowLeft', (index - 1 + tabs.length) % tabs.length], ['ArrowRight', (index + 1) % tabs.length],
    ['Home', 0], ['End', tabs.length - 1],
  ]);
  const nextIndex = moves.get(event.key);
  if (nextIndex === undefined) return;
  event.preventDefault();
  const next = tabs[nextIndex];
  showStep(next);
  next.focus();
});

dialog.node.addEventListener('change', (event) => {
  if (event.target instanceof HTMLSelectElement && event.target.name === 'region') void updatePackStatus();
});
dialog.node.addEventListener('submit', (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  event.preventDefault();
  if (form.id === 'offline-pack') { void savePack(form); return; }
  const value = lesson();
  if (form.id !== 'quiz-form' || !value) return;
  const data = new FormData(form).get('answer');
  if (typeof data !== 'string') return;
  const choice = Number(data);
  if (!Number.isInteger(choice) || choice < 0 || choice >= value.quiz.options.length) return;
  study.submit(value.id, choice, choice === value.quiz.correct);
  retryQuiz = false;
  renderLibrary();
  required('[data-action="quiz"]', main).innerHTML = `${icon('check')}複習測驗`;
  renderQuiz(value);
  required('#quiz-result', dialog.node).focus();
});
dialog.node.addEventListener('close', () => {
  retryQuiz = false;
  xrayZoom = undefined;
});
main.addEventListener('input', (event) => {
  if (!(event.target instanceof HTMLInputElement) || !event.target.hasAttribute('data-angle')) return;
  const input = event.target;
  const value = Number(input.value);
  viewer?.setAngle(value);
  const output = input.parentElement?.querySelector('output');
  if (output) output.value = `${value}°`;
});

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLButtonElement>('button');
  if (!button) return;
  if (button.getAttribute('role') === 'tab') { showStep(button); return; }
  if (button.dataset.filter) {
    filter = button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach((option) => option.setAttribute('aria-pressed', String(option === button)));
    renderLibrary();
    return;
  }
  const view = button.dataset.view;
  if (view && Object.hasOwn(viewLabels, view)) {
    viewer?.setView(view as View);
    main.querySelectorAll('[data-view]').forEach((option) => option.setAttribute('aria-pressed', String(option === button)));
    return;
  }
  if (button.dataset.zoom) { xrayZoom?.zoom(Number(button.dataset.zoom)); return; }
  const action = button.dataset.action;
  if (action && Object.hasOwn(layerLabels, action)) {
    const visible = button.getAttribute('aria-checked') !== 'true';
    button.setAttribute('aria-checked', String(visible));
    viewer?.setLayer(action as Layer, visible);
    required('.pose-fallback', main).classList.toggle(`hide-${action}`, !visible);
    return;
  }
  const value = lesson();
  switch (action) {
    case 'catalog-expand':
      catalogExpanded = !catalogExpanded;
      renderLibrary();
      break;
    case 'bookmark': {
      const { active, persisted } = study.toggleFavorite(entry.id);
      button.innerHTML = bookmark(active);
      button.setAttribute('aria-pressed', String(active));
      renderLibrary();
      announce(persisted ? (active ? '已收藏' : '已取消收藏') : '瀏覽器目前無法儲存收藏。');
      break;
    }
    case 'quiz':
      if (value) { retryQuiz = false; renderQuiz(value, button); }
      break;
    case 'retry-quiz':
      if (value) { retryQuiz = true; renderQuiz(value); required<HTMLInputElement>('[name="answer"]', dialog.node).focus(); }
      break;
    case 'compare':
      if (value) openComparison(value, button);
      break;
    case 'show-quality': {
      const tab = required('#step-tab-3');
      showStep(tab);
      tab.focus();
      break;
    }
    case 'credits': openCredits(button); break;
    case 'anatomy': openAnatomy(button); break;
    case 'expand': openImage(button); break;
    case 'offline': packButtons(button); break;
    case 'install': void installApp().then((installed) => {
      const result = dialog.node.querySelector('.pack-result');
      if (result) result.textContent = installed ? '已接受安裝。' : '可隨時從瀏覽器選單安裝。';
    }); break;
    case 'billing':
      dialog.close(false);
      billing?.open(button.isConnected && !button.closest('dialog') ? button : required('.topbar-actions [data-action="billing"]'));
      break;
    case 'retry-load': void (billing?.init() ?? Promise.resolve()).then(updateEntitlement); break;
    case 'close': dialog.close(); break;
    case 'labels': {
      const visible = study.toggleLabels();
      document.querySelectorAll<HTMLElement>('.landmarks').forEach((element) => { element.hidden = !visible; });
      document.querySelectorAll('[data-action="labels"]').forEach((element) => element.setAttribute('aria-checked', String(visible)));
      break;
    }
  }
});

updateBillingButton();
const billingReturn = !readOnly && location.hash.startsWith('#billing-login=');
if (billingReturn) {
  renderLibrary();
  renderCurrent();
} else {
  navigate(true);
}
void (billing?.init() ?? Promise.resolve()).then(updateEntitlement);
void registerPwa();
