import { ITEM, LOTTERY_ITEMS, LUCK, STALL, drawLottery, drawRibbon, drawWheel } from './data.js';
import { nameOf, subOf, t } from './i18n.js';
import { closeSheet, h, icon, setBody, sheet } from './ui.js';

// 運だめしの3軒: 扉のくじ引き(los)、リボンひき(faden)、幸運の輪(rad)。確率は data.js の LUCK。
// app = { state(), icons, audio, fee(id), busyLine(id), round(), addCoins(n), award(グッズ) → はじめてか, onclose() }

const DOOR = ['#b3202c', '#2f7d4f', '#24508c', '#c9861a', '#7b2f6b'];
const RIBBON = ['#d4213d', '#f2b632', '#2f8fd0', '#2f9a5f', '#c65bd0', '#ff8f3f'];
const mix = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
// リボンと輪の中身は、開きなおしても変わらない(店が入れかわるか、引きおわると新しくなる)
const kept = {};

export function luckSheet(id, app) {
  const s = STALL[id];
  let due = null; // 絵が動いているあいだに閉じても、当たった物はかならずわたす
  const settle = () => {
    const f = due;
    due = null;
    f?.();
  };
  const box = sheet({ title: nameOf(s), sub: subOf(s), colors: s.colors, onclose: () => (settle(), app.onclose()) });
  const c = {
    app,
    fee: () => app.fee(id),
    poor: () => app.state().coins < app.fee(id),
    show: (...body) => setBody(box, app.busyLine(id), ...body),
    // ms 後に f を実行する。その前に閉じられたら、そのときに実行する
    later(ms, f) {
      due = f;
      setTimeout(() => due === f && settle(), ms);
    },
    note: (...x) => h('p', { class: 'center', role: 'status' }, ...x),
    end: () => h('button', { class: 'btn sub', onclick: closeSheet }, t('done')),
  };
  ({ los: doors, faden: ribbons, rad: wheel })[id](c);
}

// ---------- アドベントカレンダーの扉を1枚ひらく ----------
function doors(c) {
  const { app } = c;
  const { stats, got, have, coins } = app.state();
  // まだ見つけていない物を優先。全部見つけたあとは、交換で手ばなした物がまた当たる
  const unseen = LOTTERY_ITEMS.filter((id) => !got.includes(id));
  const left = unseen.length ? unseen : LOTTERY_ITEMS.filter((id) => !have[id]);
  const fee = c.fee();
  const poor = c.poor();
  const note = c.note(t(poor ? 'luckPoor' : 'lotFee', poor ? coins : fee, coins));
  const again = h('div', { class: 'row', hidden: true });
  const all = h('div', { class: 'doors' }, mix(Array.from({ length: 24 }, (_, i) => i + 1)).map((n, i) => h('button', { class: 'door', disabled: poor, style: { '--c': DOOR[(i * 3 + Math.floor(i / 6)) % 5] }, 'aria-label': t('door', n), onclick: (e) => open(e.currentTarget) }, String(n))));
  function open(d) {
    for (const b of all.children) b.disabled = true;
    const r = drawLottery(LOTTERY_ITEMS.filter((id) => !left.includes(id)), stats.dry);
    stats.dry = r.item ? 0 : stats.dry + 1;
    app.addCoins(-fee);
    d.classList.add('open');
    all.classList.add('done');
    if (r.item) {
      app.audio.fx('get');
      d.replaceChildren(h('img', { src: app.icons[r.item], alt: '' }));
      note.textContent = t('lotWin');
      return c.later(1100, () => {
        closeSheet();
        app.award(r.item);
      });
    }
    app.addCoins(r.coins);
    app.audio.fx('coin');
    d.textContent = `${r.coins}L`;
    note.textContent = t('lotCoins', r.coins, app.state().coins);
    again.append(h('button', { class: 'btn', disabled: c.poor(), onclick: () => doors(c) }, t('oneMore', c.fee())), c.end());
    again.hidden = false;
  }
  c.show(h('p', {}, left.length ? t('lotHow', left.length) : t('lotAll')), all, note, again);
}

// ---------- リボンを1本ひく。どの品につながっているかは、ひくまで分からない ----------
function ribbons(c, last) {
  const { app } = c;
  let k = kept.faden;
  if (k?.round !== app.round() || k.gone.size >= LUCK.faden.count) {
    const list = Array.from({ length: LUCK.faden.count }, () => drawRibbon());
    k = kept.faden = { round: app.round(), list, link: mix(list.map((_, i) => i)), gone: new Set() };
  }
  const poor = c.poor();
  const gifts = k.list.map((id, i) => h('span', { class: k.gone.has(i) ? 'gone' : '' }, h('img', { src: app.icons[id], alt: k.gone.has(i) ? '' : nameOf(ITEM[id]) })));
  const ends = k.link.map((to, n) => h('button', { class: k.gone.has(to) ? 'gone' : '', disabled: poor || k.gone.has(to), style: { '--c': RIBBON[(n * 5) % 6], '--h': `${58 + ((n * 7) % 5) * 6}px` }, 'aria-label': t('ribbon', n + 1), onclick: () => pull(to, n) }));
  function pull(to, n) {
    for (const b of ends) b.disabled = true;
    app.addCoins(-c.fee());
    note.textContent = t('ribbonFee', c.fee(), app.state().coins);
    app.audio.fx('tap');
    ends[n].classList.add('pulled');
    for (const [i, g] of gifts.entries()) g.classList.add(i === to ? 'up' : 'still');
    c.later(1250, () => {
      k.gone.add(to);
      const id = k.list[to];
      const first = app.award(id);
      if (!first && gifts[to].isConnected) ribbons(c, id);
    });
  }
  const { coins } = app.state();
  const note = c.note(last ? t('gotIt', nameOf(ITEM[last])) + ' ' : '', t(poor ? 'luckPoor' : 'ribbonFee', poor ? coins : c.fee(), coins));
  c.show(h('p', {}, t('ribbonHow')), h('div', { class: 'ribbons' }, h('div', { class: 'gifts' }, gifts), h('div', { class: 'beam' }), h('div', { class: 'ends' }, ends)),
    note, h('div', { class: 'row' }, c.end()));
}

// ---------- 輪をまわす。こまのならびと中身は毎回変わる ----------
const SLICE = ['#c22a36', '#fff4e2', '#2f7d4f', '#ffd978', '#24508c', '#fff4e2'];
function wheel(c, last) {
  const { app } = c;
  let k = kept.rad;
  if (k?.round !== app.round() || k.used) k = kept.rad = { round: app.round(), list: drawWheel(), free: k?.free && k.round === app.round() };
  const n = k.list.length;
  const step = 360 / n;
  const back = k.list.map((x, i) => `${x.top ? '#ffb400' : SLICE[i % 6]} ${i * step}deg ${(i + 1) * step}deg`).join(', ');
  const label = (x) => (x.item ? h('img', { src: app.icons[x.item], alt: nameOf(ITEM[x.item]) }) : x.again ? icon('again') : x.coins ? `${x.coins}L` : icon('flake'));
  const disc = h('div', { class: 'disc', style: { background: `conic-gradient(${back})` } }, k.list.map((x, i) => h('span', { class: !x.top && [0, 2, 4].includes(i % 6) ? 'dark' : '', style: { transform: `rotate(${(i + 0.5) * step}deg)` } }, h('b', {}, label(x)))));
  const fee = k.free ? 0 : c.fee();
  const poor = !k.free && c.poor();
  const { coins } = app.state();
  const go = h('button', { class: 'btn', disabled: poor, onclick: spin }, t(k.free ? 'wheelFree' : 'wheelGo', fee));
  function spin() {
    go.disabled = true;
    k.used = true;
    if (fee) app.addCoins(-fee);
    note.textContent = t('youHave', app.state().coins);
    const i = Math.floor(Math.random() * n);
    const x = k.list[i];
    k.free = !!x.again;
    // 上のしるしに i 番目のこまが来るまで、だんだんゆっくりまわる
    const end = 360 * 5 - (i + 0.5) * step + (Math.random() - 0.5) * step * 0.8;
    const t0 = performance.now();
    let tick = 0;
    const turn = (now) => {
      if (!disc.isConnected) return;
      const p = Math.min(1, (now - t0) / 3700);
      const a = end * (1 - (1 - p) ** 3);
      disc.style.transform = `rotate(${a}deg)`;
      if (Math.floor(a / step) !== tick) {
        tick = Math.floor(a / step);
        app.audio.fx('tick');
      }
      if (p < 1) requestAnimationFrame(turn);
      else disc.children[i].classList.add('hit');
    };
    requestAnimationFrame(turn);
    c.later(4100, () => {
      if (x.coins) app.addCoins(x.coins);
      const first = x.item && app.award(x.item);
      if (!x.item) app.audio.fx(x.coins ? 'buy' : x.again ? 'coin' : 'miss');
      if (!first && disc.isConnected) wheel(c, x);
    });
  }
  const note = c.note(t(poor ? 'luckPoor' : 'youHave', coins));
  const what = !last ? '' : last.item ? t('gotIt', nameOf(ITEM[last.item])) : last.again ? t('wheelAgain') : last.coins ? `+${last.coins}L!` : t('wheelNone');
  c.show(h('p', {}, t('wheelHow')), h('div', { class: 'wheel' }, disc, h('i')), what && h('p', { class: 'center won', role: 'status' }, what),
    h('div', { class: 'row' }, go, c.end()), note);
}
