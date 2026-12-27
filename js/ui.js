import { t } from './i18n.js';

// 画面部品。文字はすべて textContent で入れるので、名前やメッセージに HTML を書かれても安全。

export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'style') for (const [n, x] of Object.entries(v)) e.style.setProperty(n, x);
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}

const PATHS = {
  bag: 'M5 8h14l1 12H4L5 8zM9 8V6a3 3 0 0 1 6 0v2',
  sound: 'M4 9v6h4l5 4V5L8 9H4zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11',
  mute: 'M4 9v6h4l5 4V5L8 9H4zM17 9.500l5 5M22 9.500l-5 5',
  shield: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3zM9 12l2 2 4-4',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  stall: 'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM9 20v-6h6v6',
  again: 'M19 12a7 7 0 1 1-2.200-5.100M19 3v5h-5',
  flake: 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M12 7l-2-2M12 7l2-2M12 17l-2 2M12 17l2 2',
  star: 'M12 3.200l2.700 5.500 6 .9-4.300 4.200 1 6-5.400-2.800-5.400 2.800 1-6-4.300-4.200 6-.9z',
  chat: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z',
  tag: 'M3 7h18v10H3zM7 12h10',
  eye: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  timer: 'M12 6a7.500 7.500 0 1 0 0 15 7.500 7.500 0 0 0 0-15zM12 10v4l3 1.500M9 2.500h6',
  smile: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 14c2 3 6 3 8 0M9 9v1M15 9v1',
  exit: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
};
export function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', PATHS[name]);
  s.append(p);
  return s;
}

const root = document.getElementById('ui');
export const mount = (e) => (root.append(e), e);

const toasts = h('div', { class: 'toasts', role: 'status' });
export const clearToasts = () => toasts.replaceChildren();
export function toast({ title, text, img, button, onclick, ms = 3200 }) {
  if (!toasts.isConnected) root.append(toasts);
  root.append(toasts);
  while (toasts.children.length > 1) toasts.firstChild.remove();
  const e = h('div', { class: 'toast' }, img && h('img', { src: img, alt: '' }), h('div', {}, title && h('b', {}, title), text && h('span', {}, text)),
    button && h('button', { class: 'btn small', onclick: () => (e.remove(), onclick()) }, button));
  toasts.append(e);
  setTimeout(() => e.remove(), button ? ms + 3000 : ms);
}

let current = null;
export const sheetOpen = () => !!current;
// ひらいたまま、しばらく見えなくする(花火のあいだ)
export const hideSheet = (on) => current && (current.el.hidden = on);
export function closeSheet() {
  if (!current) return;
  const c = current;
  current = null;
  c.el.remove();
  c.onclose?.();
}
// 下から出るパネル。colors を渡すとお店の日よけ柄が付く。
export function sheet({ title, sub, colors, onclose }, ...body) {
  closeSheet();
  clearToasts();
  const box = h('div', { class: 'sheet', role: 'dialog', 'aria-label': title },
    colors && h('div', { class: 'awning', style: { '--a': colors[0], '--b': colors[1] } }),
    h('header', {}, h('h2', {}, title, sub && h('small', {}, sub)), h('button', { class: 'close', 'aria-label': t('close'), onclick: closeSheet }, '×')),
    h('div', { class: 'body' }, ...body));
  const el = h('div', { class: 'shade', onclick: (e) => e.target === el && closeSheet() }, box);
  current = { el, onclose };
  root.append(el);
  return box;
}

export function setBody(box, ...body) {
  const b = box.querySelector('.body');
  const y = b.scrollTop;
  b.replaceChildren(...body.flat().filter(Boolean));
  b.scrollTop = y;
}

export const choice = (name, label, list, value, onpick, dot) =>
  h('fieldset', {}, h('legend', {}, label), h('div', { class: 'chips' }, list.map((x, i) =>
    h('label', {}, h('input', { type: 'radio', name, value: i, checked: i === value, onchange: () => onpick(i), 'aria-label': dot ? `${label} ${i + 1}` : x }),
      dot ? h('i', { class: 'dot', style: { '--k': x } }) : h('i', {}, x)))));
