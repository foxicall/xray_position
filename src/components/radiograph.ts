import { type RadiographRecord } from '../data/schema';
import { resourceURL } from '../data/assets';
import { esc, required } from './html';

export function radiographMarkup(image: RadiographRecord, projection: string, labels: boolean, expanded = false) {
  const subject = image.subject_type === 'phantom' ? '模體 X 光影像' : '真實 X 光參考影像';
  return `
    <div class="radiograph-frame ${expanded ? 'radiograph-inspect' : ''}" style="--image-ratio:${image.width / image.height}"
      ${expanded ? 'tabindex="0" role="group" aria-label="影像檢視。放大後可拖曳，或按方向鍵移動。"' : ''}>
      <div class="radiograph-photo">
        <img draggable="false" src="${esc(resourceURL(image.file))}" width="${image.width}" height="${image.height}" alt="${esc(projection)}${subject}">
        <ul class="landmarks" ${labels ? '' : 'hidden'}>
          ${(image.landmarks ?? []).map(({ x, y, label, side }) => `<li class="landmark ${side}" style="--x:${x}%;--y:${y}%"><span>${esc(label)}</span></li>`).join('')}
        </ul>
      </div>
    </div>`;
}

export function connectRadiograph(frame: HTMLElement, onZoom: (value: number) => void) {
  const photo = required<HTMLElement>('.radiograph-photo', frame);
  let scale = 1;
  let x = 0;
  let y = 0;
  const active = new Map<number, { x: number; y: number }>();
  let pinchDistance = 0;
  const measure = () => {
    const [a, b] = active.values();
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  function draw() {
    const maxX = Math.max(0, (photo.offsetWidth * scale - frame.clientWidth) / 2);
    const maxY = Math.max(0, (photo.offsetHeight * scale - frame.clientHeight) / 2);
    x = Math.max(-maxX, Math.min(maxX, x));
    y = Math.max(-maxY, Math.min(maxY, y));
    photo.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    frame.classList.toggle('is-zoomed', scale > 1);
    onZoom(scale);
  }
  function zoomTo(value: number) {
    const next = Math.min(4, Math.max(1, value));
    if (next === 1) { x = 0; y = 0; }
    scale = next;
    draw();
  }
  frame.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || active.size >= 2) return;
    active.set(event.pointerId, { x: event.clientX, y: event.clientY });
    frame.setPointerCapture(event.pointerId);
    pinchDistance = measure();
  });
  frame.addEventListener('pointermove', (event) => {
    const old = active.get(event.pointerId);
    if (!old) return;
    active.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (active.size === 2) {
      const distance = measure();
      if (pinchDistance > 0) zoomTo(scale * distance / pinchDistance);
      pinchDistance = distance;
    } else if (scale > 1) {
      x += event.clientX - old.x;
      y += event.clientY - old.y;
      draw();
    }
  });
  frame.addEventListener('lostpointercapture', (event) => {
    active.delete(event.pointerId);
    pinchDistance = measure();
  });
  frame.addEventListener('dblclick', () => zoomTo(scale > 1 ? 1 : 2));
  frame.addEventListener('wheel', (event) => {
    if (!event.ctrlKey && !event.altKey) return;
    event.preventDefault();
    zoomTo(scale - event.deltaY * 0.006);
  }, { passive: false });
  frame.addEventListener('keydown', (event) => {
    const moves = new Map([['ArrowLeft', [30, 0]], ['ArrowRight', [-30, 0]], ['ArrowUp', [0, 30]], ['ArrowDown', [0, -30]]]);
    const move = moves.get(event.key);
    if (move && scale > 1) {
      event.preventDefault();
      x += move[0]; y += move[1]; draw();
    } else if (event.key === '+' || event.key === '=' || event.key === '-' || event.key === '0') {
      event.preventDefault();
      zoomTo(event.key === '0' ? 1 : scale + (event.key === '-' ? -0.25 : 0.25));
    }
  });
  return { zoom: (delta: number) => zoomTo(delta ? scale + delta : 1) };
}
