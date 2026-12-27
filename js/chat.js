import * as THREE from '../vendor/three.min.js';
import { CHAT } from './data.js';
import { lang, t } from './i18n.js';
import { h } from './ui.js';
import { clamp } from './util.js';

// ペンギンのおしゃべり。頭の上の吹き出しと、書きこむ欄。

const GAP = 6;
// 書いているあいだの合図。おしゃべり(say)と同じ道で送る。ふつうの文には使えない文字なので、まちがわれない
export const TYPING = '\u0001';
export const QUIET = '\u0002';
const BEAT = 12; // 書いているあいだ、この秒数ごとに合図を送りなおす
export const LOST = 30; // この秒数のあいだ合図が来なければ、書くのをやめたとみなす
const IDLE = 60; // ひらいたまま、この秒数なにも書かなければ合図をやめる
const at = new THREE.Vector3();
export class Says {
  constructor() {
    this.layer = h('div', { class: 'says', role: 'log', 'aria-live': 'polite' });
    document.getElementById('ui').prepend(this.layer); // ボタンやパネルより奥
    this.list = new Map();
    this.writing = new Map(); // 書いている人 key → { p, left }
  }
  #put(key, p, text, left, kind = '') {
    this.#remove(key);
    const el = h('p', { class: `say ${kind}` }, text);
    this.layer.append(el);
    this.list.set(key, { p, el, left, w: el.offsetWidth, h: el.offsetHeight });
  }
  // p のペンギンに text をしゃべらせる。長い文ほど長く出しておく
  say(key, p, text) {
    this.writing.delete(key);
    this.#put(key, p, text, 4.5 + text.length * 0.13, key === 'me' ? 'mine' : '');
    p.talk = 0.5 + text.length * 0.06;
  }
  // だれかが写真のタイマーを押した。その人の上に、のこり秒数を出す
  count(key, p, sec) {
    this.#put(key, p, `📷 ${sec}`, sec, 'shot');
    this.list.get(key).count = true;
  }
  #remove(key) {
    this.list.get(key)?.el.remove();
    this.list.delete(key);
  }
  // 書いているあいだ「・・・」を出す。前の言葉がまだ出ていたら、読みおわるのを待ってから
  write(key, p, on) {
    if (on) this.writing.set(key, { p, left: LOST });
    else {
      this.writing.delete(key);
      if (this.list.get(key)?.dots) this.#remove(key);
    }
  }
  drop(key) {
    this.writing.delete(key);
    this.#remove(key);
  }
  clear() {
    for (const k of [...this.list.keys(), ...this.writing.keys()]) this.drop(k);
  }
  update(dt, camera, W, H, show) {
    this.layer.hidden = !show;
    for (const [key, w] of this.writing) {
      w.left -= dt;
      if (w.left <= 0 || !w.p.root.parent) this.write(key, w.p, false);
      else if (!this.list.has(key)) {
        this.#put(key, w.p, [0, 1, 2].map(() => h('i')), 1e6, key === 'me' ? 'dots mine' : 'dots');
        const s = this.list.get(key);
        s.dots = true;
        s.el.setAttribute('aria-hidden', 'true');
      }
    }
    const placed = [];
    const rows = [];
    for (const [key, s] of this.list) {
      s.left -= dt;
      if (s.left <= 0 || !s.p.root.parent) {
        this.#remove(key);
        continue;
      }
      if (s.count) s.el.textContent = `📷 ${Math.ceil(s.left)}`;
      s.d = camera.position.distanceTo(s.p.root.position);
      rows.push(s);
    }
    if (!show) return;
    // 近い人から順に置き、重なったら上へずらす
    for (const s of rows.sort((a, b) => a.d - b.d)) {
      const { p, el } = s;
      at.set(p.x, p.top + p.tag.scale.y * 0.42, p.z).project(camera);
      const px = (at.x * 0.5 + 0.5) * W;
      el.hidden = at.z > 1 || px < -40 || px > W + 40 || s.d > 24;
      if (el.hidden) continue;
      const k = clamp(9 / s.d, 0.72, 1);
      const [w, high] = [s.w * k, s.h * k];
      const x = clamp(px, w / 2 + 8, Math.max(w / 2 + 8, W - w / 2 - 8));
      let y = clamp((0.5 - at.y * 0.5) * H, high + 8, H - 8);
      for (let again = true; again; ) {
        again = false;
        for (const r of placed) {
          if (Math.abs(r.x - x) < (r.w + w) / 2 + GAP && y > r.y - r.h - GAP && y - high < r.y + GAP) {
            y = r.y - r.h - GAP - 8;
            again = true;
          }
        }
      }
      placed.push({ x, y, w, h: high });
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%) scale(${k})`;
      el.style.setProperty('--tail', `${clamp((px - x) / k, 20 - s.w / 2, s.w / 2 - 20)}px`);
      el.style.opacity = Math.min(1, s.left * 3);
    }
  }
}

// おしゃべりの記録。届いた言葉を、この端末の中だけに覚えておく(サーバーには残さないので、通信も保存もふえない)。
// 3分たつか、40をこえると、古い物から消える。画面に入りきらない分は、上にかくれる
export class Log {
  constructor() {
    this.list = []; // { id, uid, name, text, at, mine }
    this.el = h('div', { class: 'chatlog', role: 'log', 'aria-live': 'off', 'aria-label': t('chatLog') });
  }
  // at=話した時刻(サーバーの時計)。同じ言葉が2回届いても、1つだけ残す
  add({ uid, name, text, at, mine = false }, now) {
    const id = `${uid}:${at}`;
    const when = Math.min(Number(at) || now, now);
    if (now - when > CHAT.log * 1000 || this.list.some((m) => m.id === id)) return;
    this.list.push({ id, uid, name, text, at: when, mine });
    this.list.sort((a, b) => a.at - b.at);
    this.list.splice(0, this.list.length - CHAT.keep);
    this.#draw();
  }
  // 古くなった分を消す。1秒に1回呼ぶ
  prune(now) {
    const n = this.list.length;
    this.list = this.list.filter((m) => now - m.at <= CHAT.log * 1000);
    if (this.list.length !== n) this.#draw();
  }
  // 送れなかった言葉を取り消す
  drop(uid, at) {
    this.list = this.list.filter((m) => m.id !== `${uid}:${at}`);
    this.#draw();
  }
  clear() {
    this.list = [];
    this.#draw();
  }
  #draw() {
    const clock = (at) => new Date(at).toLocaleTimeString(lang, { hour: 'numeric', minute: '2-digit' });
    this.el.setAttribute('aria-label', t('chatLog'));
    this.el.replaceChildren(...this.list.map((m, i) => {
      const same = this.list[i - 1]?.uid === m.uid; // 続けて話しているあいだは、名前を1回だけ
      return h('div', { class: `line${m.mine ? ' mine' : ''}${same ? ' same' : ''}` }, !m.mine && !same && h('b', {}, m.name), h('p', {}, m.text), h('small', {}, clock(m.at)));
    }));
  }
}

// 書きこむ欄。log は上に出す記録。send(文) は、送れたら null、止めたらその理由を返す。
// touch=true(スマホ)では、送ったあとも開いたままにして、続けて書ける
// typing(on) は、書きはじめた・やめたの合図
export function chatBox({ log, send, onclose, touch, typing }) {
  let on = false;
  let key = performance.now(); // さいごに書いた時刻
  let sent = -1e9;
  const signal = (v, again) => {
    if (v === on && !again) return;
    on = v;
    typing(v);
  };
  const wrote = () => {
    key = performance.now();
    if (key - sent > 700) signal(true); // 送ったばかりの言葉を、合図で上書きしない
  };
  const beat = setInterval(() => {
    if (on && !document.hidden && performance.now() - key < IDLE * 1000) signal(true, true);
  }, BEAT * 1000);
  const left = h('p', { class: 'left', role: 'status' });
  const note = (text = '', warn = false) => {
    left.textContent = text;
    left.classList.toggle('warn', warn);
    left.hidden = !text;
  };
  const input = h('input', { type: 'text', maxLength: CHAT.text, placeholder: t('chatHolder', CHAT.text), 'aria-label': t('chat'), autocomplete: 'off', enterKeyHint: 'send', oninput: () => {
    wrote();
    note(input.value.length > CHAT.text - 11 ? t('charsLeft', CHAT.text - input.value.length) : '');
  } });
  const vv = window.visualViewport;
  // スマホのキーボードに隠れないよう、見えている範囲のすぐ下に置く
  const fit = () => vv && el.style.setProperty('--kb', `${Math.max(0, innerHeight - vv.height - vv.offsetTop)}px`);
  const close = () => {
    if (!el.isConnected) return;
    vv?.removeEventListener('resize', fit);
    vv?.removeEventListener('scroll', fit);
    el.remove();
    clearInterval(beat);
    signal(false);
    onclose();
  };
  const go = () => {
    const text = input.value.replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, CHAT.text);
    if (!text) return touch ? undefined : close();
    const stop = send(text);
    if (stop) return note(stop, true);
    input.value = '';
    on = false; // 言葉が届けば「・・・」は消える
    sent = performance.now();
    note();
    if (!touch) close();
  };
  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.isComposing || e.keyCode === 229) return; // 日本語の変換を決めるEnterでは送らない
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) go();
    } else if (e.key === 'Escape') close();
  });
  input.addEventListener('blur', () => setTimeout(() => document.activeElement !== input && !input.value && close(), 160));
  const keep = (e) => e.preventDefault(); // ボタンを押しても、キーボードが閉じないように
  const el = h('form', { class: 'chat', onsubmit: (e) => {
    e.preventDefault();
    go();
  } }, log.el, left, h('div', { class: 'write' }, input, h('button', { class: 'btn small', type: 'submit', onmousedown: keep }, t('send')), h('button', { class: 'close', type: 'button', 'aria-label': t('close'), onmousedown: keep, onclick: close }, '×')));
  note();
  vv?.addEventListener('resize', fit);
  vv?.addEventListener('scroll', fit);
  fit();
  signal(true);
  return { el, close, focus: () => input.focus() };
}
