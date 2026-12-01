const paths = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  book: '<path d="M12 7a6 6 0 0 0-5-2H3v14h4a6 6 0 0 1 5 2 6 6 0 0 1 5-2h4V5h-4a6 6 0 0 0-5 2Zm0 0v14"/>',
  bookmark: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  scan: '<path d="M8 4H4v4m12-4h4v4m0 8v4h-4m-8 0H4v-4M4 12h16"/>',
  pose: '<circle cx="12" cy="5" r="2"/><path d="m4 8 8 3 8-3m-8 3v4m0 0-4 6m4-6 4 6"/>',
  warning: '<path d="M12 4 2.8 19h18.4L12 4Zm0 5v4m0 3h.01"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m3 17 5-4 4 3 4-5 5 5"/>',
  box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm-8 4.5 8 4.5 8-4.5m-8 4.5v9"/>',
  rotate: '<path d="M5 9a8 8 0 1 1 0 6m0-11v5h5"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5m0 6v5h-5m-6 0H4v-5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  link: '<path d="M13 5h6v6m0-6-9 9m7 0v5H5V7h5"/>',
};

export function icon(name: keyof typeof paths) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}
