import { icon } from './icons';
import { esc, imageSource, link } from './html';
import { radiographMarkup } from './radiograph';
import { resourceURL } from '../data/assets';
import type { AnatomyRecord, CatalogEntry, Lesson, RadiographRecord } from '../data/schema';

const stepIcons = ['pose', 'target', 'scan', 'check', 'warning'] as const;
export const layerLabels = { tube: 'X 光管球', ray: '中心射線', field: '準直範圍', detector: '偵測板' } as const;
export const viewLabels = { overview: '總覽', frontal: '正面', side: '側面', oblique: '斜看' } as const;

export function toggle(action: string, label: string, checked: boolean, disabled = false) {
  return `<button class="switch-button" data-action="${action}" role="switch" aria-checked="${checked}" ${disabled ? 'disabled' : ''}>
    <span>${esc(label)}</span><span class="switch-track" aria-hidden="true"></span>
  </button>`;
}

export function title(entry: CatalogEntry, controls: string) {
  return `<div class="lesson-header">
    <div><h1>${esc(entry.name)} <span>${esc(entry.code)}</span></h1>
      <p class="lesson-subtitle">${esc(entry.projection)} <span>·</span> <span lang="en">${esc(entry.english)}</span></p>
    </div><div class="lesson-actions">${controls}</div>
  </div>`;
}

export function bookmark(active: boolean) {
  return `${icon('bookmark')}<span>${active ? '已收藏' : '收藏'}</span>`;
}

export function renderStudy(lesson: Lesson, entry: CatalogEntry, bone: AnatomyRecord | undefined, image: RadiographRecord | undefined,
  options: { labels: boolean; saved: boolean; hasAnswer: boolean; next?: CatalogEntry }) {
  const angle = lesson.angle ?? '見中心射線指引';
  const sid = lesson.sid ?? '見中心射線指引';
  const dynamic = lesson.code === 'OPG';
  const horizontal = /^(foot-(ap|oblique)|calcaneus-axial)$/.test(lesson.id) || (!/LAT|OBL/.test(lesson.code) &&
    !/standing|upright|chest-|skull-|cspine-|sinuses-|face-|tspine-|clavicle|shoulder-|ac-|ribs-/.test(lesson.id));
  const hasLabels = Boolean(image?.landmarks?.length);
  const fallback = bone?.poster ? `<img class="pose-poster" src="${esc(resourceURL(bone.poster))}" alt="${esc(bone.title)}靜態解剖圖">` : '';
  return `
    ${title(entry, `<button class="button bookmark-button" data-action="bookmark" aria-pressed="${options.saved}">${bookmark(options.saved)}</button>
      <button class="button primary" data-action="quiz">${icon('check')}${options.hasAnswer ? '複習測驗' : '隨堂測驗'}</button>`)}
    <section class="comparison" aria-label="擺位與實片對照">
      <figure class="plate">
        <div class="plate-header">
          <h2>${icon('box')}擺位示意</h2>
          ${!dynamic ? toggle('ray', '中心射線', true) : ''}
        </div>
        <div class="stage pose-stage" data-geometry="${dynamic ? 'dynamic' : 'standard'}">
          <div class="pose-viewer" role="group" aria-label="${esc(lesson.projection)}骨骼與設備示意">
            <div class="pose-fallback ${horizontal ? 'fb-horizontal' : ''}" aria-hidden="true">
              ${fallback}
              ${!dynamic ? '<i class="fb-tube"></i><i class="fb-ray"></i><i class="fb-field"></i><i class="fb-detector"></i>' : ''}
            </div>
          </div>
          <span class="pose-status" role="status">${bone ? '正在載入 3D…' : '投照幾何示意'}</span>
          <span class="pose-hint" hidden>拖曳旋轉骨骼</span>
          <div class="pose-legend" aria-hidden="true">${dynamic ? '旋轉式掃描 · 依機型定位' :
            '<span class="legend-beam">中心射線</span><span class="legend-detector">偵測板</span>'}</div>
          <div class="pose-controls" aria-label="模型視角" hidden>
            ${Object.entries(viewLabels).map(([value, label]) => `<button class="stage-button" data-view="${value}" aria-pressed="${value === 'overview'}">${label}</button>`).join('')}
          </div>
        </div>
        <figcaption class="plate-caption"><span>${icon('target')} ${esc(lesson.direction)} <span class="caption-divider"></span> ${esc(lesson.center)}</span>
          ${bone?.illustration ? `<button class="text-button anatomy-link" data-action="anatomy">解剖圖 ${icon('chevron')}</button>` : ''}
        </figcaption>
        <details class="plate-details">
          <summary>${icon('scan')} 設備圖層與投照參數</summary>
          <div class="layer-controls">
            ${!dynamic ? Object.entries(layerLabels).filter(([key]) => key !== 'ray').map(([key, value]) => toggle(key, value, true)).join('') : ''}
          </div>
          <dl><div><dt>中心射線</dt><dd>${esc(lesson.center)}</dd></div><div><dt>角度</dt><dd>${esc(angle)}</dd></div><div><dt>SID</dt><dd>${esc(sid)}</dd></div></dl>
          <p>${esc(lesson.steps[1].text)}</p>
          ${entry.pro && !dynamic ? '<label class="angle-control" hidden>示意角度 <input type="range" min="-45" max="45" step="1" value="0" data-angle><output>0°</output></label>' : ''}
        </details>
      </figure>
      <figure class="plate">
        <div class="plate-header">
          <h2>${icon('image')}${image?.subject_type === 'phantom' ? '模體 X 光片' : '實際 X 光片'}</h2>
          ${hasLabels ? toggle('labels', '解剖標示', options.labels) : ''}
        </div>
        ${image ? `<div class="stage xray-stage">
          ${radiographMarkup(image, lesson.projection, options.labels)}
          <button class="stage-button icon-only xray-expand" data-action="expand" aria-label="放大 X 光片">${icon('expand')}</button>
        </div>` : `<div class="stage missing-visual"><div>${icon('image')}<strong>本投照暫無授權核對的實片</strong><p>可用下方的影像判準練習自我檢查。</p></div></div>`}
        <figcaption class="plate-caption"><span>參考影像 <span class="caption-divider"></span> ${esc(lesson.code)} 投照</span>
          ${image ? link(image.source_url, imageSource(image.source_url)) : ''}
        </figcaption>
        <details class="plate-details">
          <summary>${icon('check')} 影像判讀與使用說明</summary>
          <p>診斷上未見異常與擺位合格是兩個判斷。請依涵蓋、旋轉、動作與曝光逐項評估。</p>
          ${image?.quality_note ? `<p>${esc(image.quality_note)}</p>` : ''}
          ${image?.projection_verification ? `<p>${esc(image.projection_verification)}</p>` : ''}
          ${hasLabels ? `<p>解剖標示${image?.label_review_status === 'reviewed' ? '已由放射師覆核' : '待放射師覆核'}。</p>` : ''}
          <button class="text-button" data-action="${entry.pro ? 'compare' : 'show-quality'}">${entry.pro ? '開啟合格與錯誤對照' : '看這個案例的影像判準'} ${icon('arrow')}</button>
        </details>
      </figure>
    </section>
    <section class="study" aria-labelledby="study-heading">
      <div class="study-heading"><h2 id="study-heading">投照重點</h2><p>${esc(lesson.description)}</p></div>
      <div class="steps">
        <div class="step-tabs" role="tablist" aria-label="五項投照重點">
          ${lesson.steps.map(({ title: name }, i) => `<button role="tab" id="step-tab-${i}" aria-controls="step-panel-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
            ${icon(stepIcons[i])}<span>${esc(name)}</span></button>`).join('')}
        </div>
        ${lesson.steps.map(({ text }, i) => `<div role="tabpanel" id="step-panel-${i}" aria-labelledby="step-tab-${i}" tabindex="0" ${i === 0 ? '' : 'hidden'}><p>${esc(text)}</p></div>`).join('')}
      </div>
      ${lesson.clinicalValue ? `<details class="plate-details clinical-value"><summary>何時用這個投照</summary><p>${esc(lesson.clinicalValue)}</p></details>` : ''}
    </section>
    <footer class="lesson-footer">
      <span>成人常規投照教學 · 臨床操作請依院內規範</span>
      ${options.next ? `<a href="#${esc(options.next.id)}">下一個投照 <span>${esc(options.next.name)} ${esc(options.next.code)}</span>${icon('arrow')}</a>` : ''}
    </footer>`;
}
