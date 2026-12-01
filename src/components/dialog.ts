import { icon } from './icons';
import { esc, required } from './html';

const node = required<HTMLDialogElement>('#dialog');
let restore: HTMLElement | undefined;

node.addEventListener('close', () => {
  if (restore?.isConnected) restore.focus();
  restore = undefined;
});
node.addEventListener('click', (event) => {
  if (event.target !== node) return;
  const { left, right, top, bottom } = node.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) node.close();
});

export const dialog = {
  node,
  open(title: string, body: string, kind: string, trigger?: HTMLElement) {
    const wasOpen = node.open;
    if (!wasOpen) restore = trigger;
    node.className = `dialog-${kind}`;
    node.innerHTML = `<header class="dialog-header">
      <h2 id="dialog-title">${esc(title)}</h2>
      <button autofocus class="button icon-only" data-action="close" aria-label="關閉">${icon('close')}</button>
    </header>${body}`;
    if (!wasOpen) node.showModal();
  },
  close(restoreFocus = true) {
    if (!restoreFocus) restore = undefined;
    if (node.open) node.close();
  },
};
