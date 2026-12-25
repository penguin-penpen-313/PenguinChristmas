import * as THREE from '../vendor/three.min.js';
import { adminSheet } from './admin.js';
import { Audio } from './audio.js';
import { Board } from './board.js';
import { CARDS_FULL, GAMES, GOALS, GROUND, ITEM, ITEMS, LOTTERY_ITEMS, MAX_PLAYERS, STALL, START_COINS, TOTAL, drawLottery } from './data.js';
import { RingToss, Shooting } from './games.js';
import { itemModel, makeIcons } from './items3d.js';
import { MAX_CARDS, SEND, STEP, connect } from './net.js';
import { hasNg } from './ngwords.js';
import { COLORS, Ornaments, TYPES } from './ornaments.js';
import { EMOTES, Penguin, SPECIES, emoteIcons } from './penguin.js';
import { Trader } from './trade.js';
import { choice, clearToasts, closeSheet, h, icon, mount, setBody, sheet, sheetOpen, toast } from './ui.js';
import { Batch, G, Sparks, angleDiff, clamp, ease } from './util.js';
import { SPAWN, buildWorld, walkable } from './world.js';

const SAVE = 'penguin-market-save';
const WALK_SPEED = 2.6;

// ---------- 描画の準備 ----------
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, 2);
const world = buildWorld();
const { scene } = world;
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 140);
const sparks = new Sparks();
scene.add(sparks.points);
const board = new Board(sparks);
board.group.position.set(world.boardAt.x, 0, world.boardAt.z);
board.group.rotation.y = world.boardAt.a + Math.PI;
scene.add(board.group);
const ornaments = new Ornaments(scene);
const audio = new Audio();
const icons = makeIcons(ITEMS.map((i) => i.id));

let W = 1;
let H = 1;
function resize() {
  W = innerWidth;
  H = innerHeight;
  renderer.setPixelRatio(ratio);
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.fov = W < H ? 58 : 46;
  camera.updateProjectionMatrix();
  world.resize(H * ratio);
  sparks.points.material.uniforms.h.value = H * ratio;
  ornaments.resize(H * ratio);
  game?.stage.resize(W / H);
}

// ---------- ゲームの状態 ----------
let game = null; // 遊んでいるミニゲーム
let mode = 'title'; // title / pick / play / board / tree / game
let me = null; // 自分のペンギン
let net = null;
let hud = null;
let bar = null; // 掲示板・ツリーを見ているときの下のボタン
const others = new Map();
let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE));
    if (s && s.name && SPECIES[s.sp]) return { gift: {}, trade: null, ...s };
  } catch {}
  return null;
}
const save = () => localStorage.setItem(SAVE, JSON.stringify(state));
const fresh = (name, sp) => ({ name, sp, coins: START_COINS, got: [], have: {}, gift: {}, trade: null, eq: {}, stats: { hits: 0, rings: 0, dry: 0 }, done: false });

// ---------- 入力 ----------
const keys = new Set();
const stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
const look = { id: null, x: 0, y: 0, moved: 0, at: -9 };
const coarse = matchMedia('(pointer: coarse)');
const typing = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
const KEY = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
addEventListener('keydown', (e) => {
  if (typing()) return;
  if (KEY[e.code]) {
    keys.add(KEY[e.code]);
    if (mode === 'play' && !sheetOpen()) e.preventDefault();
  }
  if (e.repeat) return;
  if (e.code === 'Escape') {
    if (sheetOpen()) closeSheet();
    else if (mode === 'board' || mode === 'tree') back();
  }
  if ((e.code === 'KeyE' || e.code === 'Space') && mode === 'play' && !sheetOpen() && spot && document.activeElement?.tagName !== 'BUTTON') {
    e.preventDefault();
    interact();
  }
  if (mode === 'play' && !sheetOpen()) {
    const n = /^Digit([1-4])$/.exec(e.code);
    if (n) emote(EMOTES[n[1] - 1][0]);
    if (e.code === 'KeyQ' && buddy) trader.ask(buddy.info);
  }
});
addEventListener('keyup', (e) => KEY[e.code] && keys.delete(KEY[e.code]));
addEventListener('blur', () => keys.clear());

const ndc = (e) => [(e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2];
canvas.addEventListener('pointerdown', (e) => {
  audio.start();
  if (typing()) document.activeElement.blur();
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {}
  if (mode === 'game') return game.stage.down(...ndc(e));
  if (mode === 'play' && e.pointerType !== 'mouse' && stick.id === null && e.clientX < W * 0.5 && e.clientY > H * 0.3) {
    Object.assign(stick, { id: e.pointerId, x: 0, y: 0, ox: e.clientX, oy: e.clientY });
    drawStick();
  } else if (look.id === null) Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 });
});
canvas.addEventListener('pointermove', (e) => {
  if (mode === 'game') return game.stage.move(...ndc(e));
  if (e.pointerId === stick.id) {
    const dx = (e.clientX - stick.ox) / 48;
    const dy = (e.clientY - stick.oy) / 48;
    const k = Math.max(1, Math.hypot(dx, dy));
    stick.x = dx / k;
    stick.y = -dy / k;
    drawStick();
  } else if (e.pointerId === look.id) {
    const dx = e.clientX - look.x;
    const dy = e.clientY - look.y;
    Object.assign(look, { x: e.clientX, y: e.clientY, moved: look.moved + Math.abs(dx) + Math.abs(dy) });
    if (mode === 'play') {
      cam.yaw -= dx * 0.006;
      cam.pitch = clamp(cam.pitch + dy * 0.004, 0.16, 1.05);
      look.at = clock;
    } else if (mode === 'tree') {
      cam.treeYaw -= dx * 0.007;
      cam.treeY = clamp(cam.treeY + dy * 0.014, 1.7, 8.6);
    }
  }
});
const release = (e) => {
  if (mode === 'game') game.stage.up(...ndc(e));
  if (e.pointerId === stick.id) {
    Object.assign(stick, { id: null, x: 0, y: 0 });
    drawStick();
  }
  if (e.pointerId === look.id) {
    look.id = null;
    if (mode === 'tree' && look.moved < 10 && e.type === 'pointerup') tapTree(e.clientX, e.clientY);
  }
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function drawStick() {
  if (!hud) return;
  const s = hud.stick;
  const on = stick.id !== null;
  s.hidden = !on && !coarse.matches;
  s.classList.toggle('idle', !on);
  s.style.left = on ? `${stick.ox}px` : 'calc(env(safe-area-inset-left, 0px) + 92px)';
  s.style.top = on ? `${stick.oy}px` : 'calc(100% - env(safe-area-inset-bottom, 0px) - 98px)';
  s.firstChild.style.transform = `translate(${stick.x * 42}px, ${-stick.y * 42}px)`;
}

// ---------- カメラ ----------
const cam = { yaw: 0, pitch: 0.42, treeYaw: 0.5, treeY: 3.6, pos: new THREE.Vector3(0, 3, 11), look: new THREE.Vector3(0, 4, 0), snap: true };
const wantPos = new THREE.Vector3();
const wantLook = new THREE.Vector3();
function moveCamera(dt) {
  let rate = 5;
  if (mode === 'title') {
    const a = clock * 0.05 + 0.35;
    wantPos.set(Math.sin(a) * 10.4, 2.5, Math.cos(a) * 10.4);
    wantLook.set(0, W < H ? 4.4 : 3.9, 0);
  } else if (mode === 'pick') {
    const d = W < H ? 3.4 : 4.4;
    const wide = H <= 500 && W > H; // 横向きスマホではカードが右に来るので、ペンギンを左へ寄せる
    const x = wide ? 0.95 : 0;
    wantPos.set(x, 1.35, SPAWN.z + (wide ? 3 : d));
    wantLook.set(x, W < H ? 0.35 : wide ? 0.6 : 0.28, SPAWN.z);
  } else if (mode === 'board') {
    const half = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    const d = Math.max(3.4, 2.15 / half);
    const { x, z, a } = world.boardAt;
    wantPos.set(x - Math.sin(a) * d, 1.95, z - Math.cos(a) * d);
    wantLook.set(x, W < H ? 1.5 : 1.7, z);
  } else if (mode === 'tree') {
    const d = W < H ? 8.4 : 7.6;
    wantPos.set(Math.sin(cam.treeYaw) * d, cam.treeY + 0.6, Math.cos(cam.treeYaw) * d);
    wantLook.set(0, cam.treeY - (W < H ? 0.8 : 0.3), 0);
  } else if (me) {
    const D = W < H ? 6.6 : 6.2;
    const dx = Math.sin(cam.yaw);
    const dz = Math.cos(cam.yaw);
    let dh = Math.cos(cam.pitch) * D;
    // 店の中にカメラがめり込まないよう、広場のふちで止めて上へ逃がす
    const inGate = me.z > 4 && Math.abs(me.x + dx * dh) < 2.2 && dz > 0;
    if (!inGate && Math.hypot(me.x, me.z) < 11.4) {
      const pd = me.x * dx + me.z * dz;
      dh = Math.min(dh, -pd + Math.sqrt(Math.max(0, pd * pd - (me.x ** 2 + me.z ** 2 - 11.6 ** 2))));
    }
    const up = Math.min(5.4, Math.sqrt(Math.max(0.2, D * D - dh * dh)));
    wantPos.set(me.x + dx * dh, 0.7 + up, me.z + dz * dh);
    wantLook.set(me.x, 0.95, me.z);
    rate = 9;
  }
  const k = cam.snap ? 1 : ease(rate, dt);
  cam.snap = false;
  cam.pos.lerp(wantPos, k);
  cam.look.lerp(wantLook, k);
  camera.position.copy(cam.pos);
  camera.lookAt(cam.look);
}

// ---------- 自分の移動 ----------
let trail = [];
let trailT = 0;
let sendT = 0;
let moving = false;
function movePlayer(dt) {
  let x = stick.x;
  let y = stick.y;
  if (!typing()) {
    x += (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
    y += (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0);
  }
  const len = Math.hypot(x, y);
  const go = mode === 'play' && !sheetOpen() && len > 0.18 && !(me.act && me.act.t < 0.6);
  let speed = 0;
  if (go) {
    if (me.act) me.stopAct();
    const s = Math.min(1, len);
    x /= len;
    y /= len;
    const dir = Math.atan2(-Math.sin(cam.yaw) * y + Math.cos(cam.yaw) * x, -Math.cos(cam.yaw) * y - Math.sin(cam.yaw) * x);
    me.heading += angleDiff(me.heading, dir) * ease(11, dt);
    const step = WALK_SPEED * s * dt;
    const [nx, nz] = walkable(me.x + Math.sin(dir) * step, me.z + Math.cos(dir) * step);
    speed = Math.hypot(nx - me.x, nz - me.z) / Math.max(dt, 0.001);
    me.place(nx, nz, me.heading);
    // 横へ歩くとカメラがゆっくり背中側へ回りこむ
    if (clock - look.at > 1.4) cam.yaw -= x * s * dt * 0.75;
  }
  me.speed = speed;

  const walking = speed > 0.15;
  trailT += dt;
  if (walking && trailT >= STEP) {
    trailT %= STEP;
    trail.push(+me.x.toFixed(2), +me.z.toFixed(2));
  }
  sendT += dt;
  if (moving && !walking) {
    trail.push(+me.x.toFixed(2), +me.z.toFixed(2));
    net.walk(trail);
    trail = [];
  } else if (walking && !moving) {
    sendT = 0;
    trailT = 0;
  } else if (walking && sendT > SEND) {
    net.walk(trail);
    trail = [];
    sendT = 0;
  }
  moving = walking;
}

// ---------- ほかのプレイヤー ----------
class Remote {
  constructor(p) {
    this.info = p;
    this.p = new Penguin(p.sp in SPECIES ? p.sp : 0, { name: String(p.name).slice(0, 10) });
    this.p.place(p.x, p.z, Math.PI);
    this.p.setEquip(p.eq || {});
    this.queue = [];
    this.left = STEP;
    this.act = p.act?.n;
    scene.add(this.p.root);
  }
  change(now, old) {
    this.info = now;
    this.p.setEquip(now.eq || {});
    if (now.seq !== old.seq && now.path) {
      const q = now.path.split(',').map(Number);
      if (q.length % 2 === 0 && q.every(Number.isFinite)) this.queue.push(...q);
    }
    if (now.act && now.act.n !== this.act) {
      this.act = now.act.n;
      this.queued = now.act;
    }
  }
  update(dt) {
    const { p, queue } = this;
    let t = dt * (queue.length > 30 ? 2.4 : queue.length > 14 ? 1.3 : 1);
    const [x0, z0] = [p.x, p.z];
    let [x, z] = [x0, z0];
    while (t > 0 && queue.length) {
      if (Math.hypot(queue[0] - x, queue[1] - z) > 4) this.left = 0;
      const k = this.left > 0 ? Math.min(1, t / this.left) : 1;
      x += (queue[0] - x) * k;
      z += (queue[1] - z) * k;
      if (k >= 1) {
        t -= this.left;
        this.left = STEP;
        queue.splice(0, 2);
      } else {
        this.left -= t;
        t = 0;
      }
    }
    const d = Math.hypot(x - x0, z - z0);
    p.speed = d / Math.max(dt, 0.001);
    if (d > 0.002) p.heading += angleDiff(p.heading, Math.atan2(x - x0, z - z0)) * ease(10, dt);
    p.place(x, z);
    if (this.queued && !queue.length) {
      const { k, i, f } = this.queued;
      this.queued = null;
      p.play(k, i, f);
      if (k === 'drink') onDrink(this.info.key, p, i);
    }
    p.update(dt, camera, sparks);
  }
}

const BANNED = 'この市場への入室は止められています。心あたりがなければ主催者に連絡してください。';
const wantAdmin = new URLSearchParams(location.search).has('admin');
function wireNet() {
  net.onEnter = (p) => {
    others.set(p.key, new Remote(p));
    board.set(p.key, String(p.name).slice(0, 10), p.cnt);
    showRoom();
  };
  net.onChange = (now, old) => {
    others.get(now.key)?.change(now, old);
    if (now.cnt !== old.cnt) board.set(now.key, String(now.name).slice(0, 10), now.cnt);
    if (now.ask && now.ask.to === net.uid && now.ask.t !== old.ask?.t && me) trader.invited(now);
  };
  net.onExit = (p) => {
    const r = others.get(p.key);
    if (r) {
      sparks.emit(r.p.x, 0.6, r.p.z, { n: 26, color: '#cfe6ff', speed: 0.8, spread: 0.6, life: 1.2 });
      r.p.dispose();
      others.delete(p.key);
    }
    board.remove(p.key);
    showRoom();
  };
  net.onOrnaments = (cards) => {
    ornaments.set(cards);
    world.setGlow({ warm: Math.min(1, cards.length / CARDS_FULL) ** 0.7 });
    if (mode === 'tree' && !ornaments.picked) treeBar();
  };
  net.onGoods = teamGoods;
  net.onOnline = showRoom;
  net.onAdmin = () => hud && (hud.admin.hidden = !net.admin && !wantAdmin);
  net.onLost = (e) => {
    toTitle();
    if (e.message === 'banned') toast({ title: BANNED, ms: 12000 });
    else toast({ title: e.message === 'moved' ? '別の画面で参加したため、ここは退出しました' : '接続が切れました', text: '「つづきから遊ぶ」でもどれます。', ms: 7000 });
    console.warn(e);
  };
}

// ---------- はじめの画面 ----------
let screen = null;
function show(el) {
  screen?.remove();
  screen = el && mount(el);
}
function titleScreen() {
  mode = 'title';
  const logo = h('div', { class: 'logo' }, h('p', {}, 'Pinguin-Weihnachtsmarkt'), h('h1', {}, h('span', {}, 'ペンギンの'), h('span', {}, 'クリスマス'), h('span', {}, 'マーケット')));
  if (state) {
    const go = h('button', { class: 'btn', onclick: () => enter(go, warn) }, 'つづきから遊ぶ');
    const warn = h('p', { class: 'hint warn', hidden: true, role: 'alert' });
    show(h('div', { class: 'title' }, logo, h('div', { class: 'card' },
      h('div', {}, h('h2', {}, `おかえり、${state.name}`), h('p', { class: 'hint' }, `${SPECIES[state.sp].ja}・グッズ ${state.got.length}/${TOTAL}・${state.coins}L`)),
      warn, h('div', { class: 'row' }, go, h('button', { class: 'btn sub', onclick: restart }, 'はじめから')))));
    return;
  }
  nameScreen(logo);
}
function restart() {
  sheet({ title: 'はじめからにしますか?' }, h('p', {}, `${state.name}のグッズ ${state.got.length}個と ${state.coins}L は消えて、もどせません。`),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => {
      localStorage.removeItem(SAVE);
      state = null;
      closeSheet();
      titleScreen();
    } }, '消してはじめから'), h('button', { class: 'btn sub', onclick: closeSheet }, 'やめる')));
}
function nameScreen(logo) {
  const input = h('input', { type: 'text', id: 'name', maxLength: 10, placeholder: '10文字まで', autocomplete: 'off', enterKeyHint: 'next' });
  const go = h('button', { class: 'btn', type: 'submit', disabled: true }, 'ペンギンに会いにいく');
  const warn = h('p', { class: 'hint warn', hidden: true, role: 'alert' }, 'その名前は使えません。別の名前にしてください。');
  input.addEventListener('input', () => {
    go.disabled = !input.value.trim();
    warn.hidden = true;
  });
  show(h('div', { class: 'title' }, logo, h('form', { class: 'card', onsubmit: (e) => {
    e.preventDefault();
    const name = input.value.replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 10);
    if (!name) return;
    if (hasNg(name)) {
      warn.hidden = false;
      return;
    }
    input.blur();
    audio.start();
    pickScreen(name);
  } }, h('h2', {}, h('label', { htmlFor: 'name' }, 'ユーザー名をおしえてください')), input, warn, go)));
}
let preview = null;
function pickScreen(name) {
  mode = 'pick';
  let sp = Math.floor(Math.random() * SPECIES.length);
  const label = h('h2', {});
  const en = h('p', { class: 'en' });
  const warn = h('p', { class: 'hint warn', hidden: true, role: 'alert' });
  const showPenguin = (first) => {
    preview?.dispose();
    preview = new Penguin(sp, { name, mine: true });
    preview.place(SPAWN.x, SPAWN.z, 0);
    scene.add(preview.root);
    label.textContent = SPECIES[sp].ja;
    en.textContent = `${SPECIES[sp].en} penguin`;
    if (!first) {
      sparks.emit(SPAWN.x, 0.7, SPAWN.z + 0.4, { n: 30, speed: 1.2, spread: 0.5 });
      audio.fx('tap');
    }
  };
  showPenguin(true);
  const go = h('button', { class: 'btn', onclick: () => {
    state = fresh(name, sp);
    enter(go, warn);
  } }, 'クリスマスマーケットに参加する');
  show(h('div', { class: 'title pick' }, h('div', { class: 'card' }, h('div', {}, label, en),
    h('div', { class: 'row' }, h('button', { class: 'btn sub', onclick: () => {
      sp = (sp + 1 + Math.floor(Math.random() * (SPECIES.length - 1))) % SPECIES.length;
      showPenguin();
    } }, 'ランダムで選びなおす'), go),
    h('p', { class: 'hint' }, '入室したあとは、デザインを変えられません。'), warn)));
}

const ready = connect().then((n) => {
  net = n;
  wireNet();
  net.start();
});
ready.catch((e) => console.error('Firebase への接続に失敗しました', e));

async function enter(button, warn) {
  audio.start();
  const text = button.textContent;
  button.disabled = true;
  button.textContent = '入室しています…';
  warn.hidden = true;
  const x = (Math.random() - 0.5) * 1.8;
  try {
    await ready;
    await net.join({ name: state.name, sp: state.sp, cnt: state.got.length, eq: state.eq, x, z: SPAWN.z, act: null });
  } catch (e) {
    if (!e.full && !e.banned) console.error(e);
    // 一度も入室していない新しいデータは残さない(デザインの選びなおしに戻れるように)
    if (mode === 'pick') state = null;
    button.disabled = false;
    button.textContent = text;
    warn.textContent = e.banned ? BANNED : e.full ? `いまは満員です(${MAX_PLAYERS}羽)。少し待ってからもう一度どうぞ。` : 'サーバーにつながりませんでした。通信を確かめて、もう一度押してください。';
    warn.hidden = false;
    return;
  }
  save();
  preview?.dispose();
  preview = null;
  show(null);
  me = new Penguin(state.sp, { name: state.name, mine: true });
  me.place(x, SPAWN.z, Math.PI);
  me.setEquip(state.eq);
  scene.add(me.root);
  cam.yaw = 0;
  cam.pitch = 0.42;
  mode = 'play';
  buildHud();
  board.set('me', state.name, state.got.length);
  trader.resume();
  toast({ title: 'ようこそ、クリスマスマーケットへ!', text: `${TOTAL}種類のグッズを全部あつめよう。まずは射的か輪投げでコイン(L)をかせぐのがおすすめ。`, ms: 5500 });
}

function toTitle() {
  trader.stop();
  closeSheet();
  drinks.clear();
  buddy = null;
  goalBox?.remove();
  goalBox = null;
  if (game) endGame(false);
  for (const r of others.values()) r.p.dispose();
  for (const k of [...others.keys()]) board.remove(k);
  others.clear();
  board.remove('me');
  me?.dispose();
  me = null;
  spot = null;
  trail = [];
  moving = false;
  hud?.el.remove();
  bar?.remove();
  hud = bar = null;
  for (const c of coins) scene.remove(c);
  coins.length = 0;
  titleScreen();
}

// ---------- 画面の表示 ----------
function buildHud() {
  const coin = h('b', {}, String(state.coins));
  const got = h('b', {}, String(state.got.length));
  const coinPill = h('div', { class: 'pill', 'aria-label': '所持金' }, h('span', { class: 'coin' }, 'L'), coin);
  const snd = h('button', { class: 'tool', 'aria-label': '音を切りかえる', onclick: () => snd.replaceChildren(icon(audio.toggle() ? 'sound' : 'mute')) }, icon(audio.on ? 'sound' : 'mute'));
  const act = h('button', { class: 'btn act', hidden: true, onclick: interact });
  const swap = h('button', { class: 'btn sub swapbtn', hidden: true, onclick: () => buddy && trader.ask(buddy.info) });
  const poses = emoteIcons(state.sp);
  const faces = h('div', { class: 'emotes', id: 'emotes', hidden: true }, EMOTES.map(([k, label], i) => h('button', { onclick: () => {
    faces.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    emote(k);
  } }, h('img', { src: poses[k], alt: '' }), label, h('kbd', {}, i + 1))));
  const toggle = h('button', { class: 'emo', 'aria-label': 'エモートをひらく', 'aria-expanded': 'false', 'aria-controls': 'emotes', onclick: () => {
    faces.hidden = !faces.hidden;
    toggle.setAttribute('aria-expanded', String(!faces.hidden));
  } }, h('img', { src: poses.wave, alt: '' }));
  const admin = h('button', { class: 'tool', hidden: !(net.mode === 'online' && (net.admin || wantAdmin)), 'aria-label': '主催者メニュー', onclick: () => adminSheet(net) }, icon('shield'));
  const el = h('div', { class: 'hud' },
    h('div', { class: 'top' },
      h('div', { class: 'stat' }, coinPill, h('button', { class: 'pill', onclick: bagSheet, 'aria-label': 'グッズ帳をひらく' }, icon('bag'), h('span', {}, got, h('small', {}, `/${TOTAL}`)))),
      h('div', { class: 'tools' }, admin, snd, h('button', { class: 'tool', 'aria-label': '退出する', onclick: leaveSheet }, icon('exit')))),
    h('p', { class: 'room' }),
    !coarse.matches && h('p', { class: 'keys' }, 'WASD で歩く・ドラッグで見まわす'),
    h('div', { class: 'stick idle' }, h('i')), faces, toggle, swap, act);
  hud = { el: mount(el), coin, got, coinPill, act, swap, admin, room: el.querySelector('.room'), stick: el.querySelector('.stick') };
  hud.el.querySelector('.stat svg').style.cssText = 'width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2';
  drawStick();
  showRoom();
}
function showRoom() {
  if (hud) hud.room.textContent = net.mode === 'online' && !net.online ? 'つなぎなおしています…' : net.mode === 'solo' ? 'おためしモード(ひとり)' : `いま ${others.size + 1}/${MAX_PLAYERS}羽`;
}
function addCoins(n) {
  state.coins += n;
  save();
  if (!hud) return;
  hud.coin.textContent = state.coins;
  hud.coinPill.classList.remove('bump');
  void hud.coinPill.offsetWidth;
  hud.coinPill.classList.add('bump');
}
function leaveSheet() {
  sheet({ title: '市場を出ますか?' }, h('p', {}, 'グッズとコインはこの端末に残り、次は同じペンギンで続きから遊べます。'),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => {
      closeSheet();
      const done = net.leave();
      toTitle();
      await done;
    } }, '退出する'), h('button', { class: 'btn sub', onclick: closeSheet }, 'まだ遊ぶ')));
}

// ---------- グッズ ----------
let actN = Math.floor(Math.random() * 1e6);
function perform(k, i = '', face = cam.yaw) {
  const f = +Math.atan2(Math.sin(face), Math.cos(face)).toFixed(2);
  me.play(k, i, f);
  net.push({ act: { k, i, f, n: ++actN } });
  if (k === 'drink') onDrink('me', me, i);
}
const near2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function nearest(reach) {
  let best = null;
  for (const r of others.values()) {
    const d = near2(r.p, me);
    if (d < reach) [best, reach] = [r, d];
  }
  return best;
}
const toward = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
// 近くに人がいればその人のほうへ、いなければ画面のほうへ
function emote(k) {
  if (mode !== 'play' || !me) return;
  const r = nearest(4.5);
  audio.fx('tap');
  perform(k, '', r ? toward(me, r.p) : cam.yaw);
}

// ---------- 乾杯 ----------
// 近くで数秒のうちに飲みものを手に取った人どうしで乾杯になる。
// 「飲む」のしぐさは全員に届くので、判定は各自の画面でおこない、追加の通信はしない。
const CHEERS_WAIT = 7;
const CHEERS_REACH = 2.8;
const drinks = new Map();
const clinks = [];
let buddy = null; // いま交換をさそえる、いちばん近い人
function onDrink(key, p, item) {
  for (const [k, d] of drinks) if (clock - d.at > CHEERS_WAIT || !d.p.root.parent) drinks.delete(k);
  drinks.set(key, { at: clock, p, item });
  const group = [...drinks.values()].filter((d) => near2(d.p, p) < CHEERS_REACH);
  if (group.length > 1) {
    const c = { x: 0, z: 0 };
    for (const d of group) {
      c.x += d.p.x / group.length;
      c.z += d.p.z / group.length;
    }
    for (const d of group) d.p.play('cheers', d.item, toward(d.p, c));
    clinks.push({ t: 0, ...c });
    return;
  }
  // となりの人が飲みはじめたら、こちらにも乾杯をすすめる
  if (key === 'me' || mode !== 'play' || sheetOpen() || near2(p, me) > CHEERS_REACH) return;
  const mine = ITEMS.find((i) => i.use === 'drink' && state.have[i.id] > 0);
  if (mine) toast({ img: icons[mine.id], title: 'となりで飲みものを手に取りました', text: `${mine.ja}で乾杯できます`, button: '乾杯', onclick: () => use(mine.id), ms: 2500 });
}
const prost = (() => {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 200;
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  s.renderOrder = 6;
  s.visible = false;
  scene.add(s);
  s.userData.draw = () => {
    const c = cv.getContext('2d');
    c.clearRect(0, 0, 512, 200);
    c.font = '700 150px "Grenze Gotisch", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 22;
    c.strokeStyle = '#7f1420';
    c.strokeText('Prost!', 256, 104);
    c.fillStyle = '#ffe08a';
    c.fillText('Prost!', 256, 104);
    map.needsUpdate = true;
  };
  return s;
})();
function updateCheers(dt) {
  for (const c of clinks) {
    c.t += dt;
    if (!c.rang && c.t > 0.8) {
      c.rang = true;
      audio.fx('clink');
      sparks.emit(c.x, 1.05, c.z, { n: 46, speed: 1.7, up: 1.1, life: 1.1, size: 0.13 });
      sparks.emit(c.x, 1.05, c.z, { n: 18, color: '#ff8f7a', speed: 1.2, up: 1.3, life: 1.2, size: 0.1 });
      prost.userData.draw();
    }
  }
  const c = clinks[clinks.length - 1];
  prost.visible = !!c?.rang;
  if (prost.visible) {
    const t = c.t - 0.8;
    const s = clamp(t * 6, 0, 1) * (1 + 0.25 * Math.exp(-t * 6));
    prost.scale.set(1.9 * s, 0.74 * s, 1);
    prost.position.set(c.x, 1.75 + t * 0.12, c.z);
    prost.material.opacity = clamp((2.6 - t) * 2, 0, 1);
  }
  if (c && c.t > 3.4) clinks.length = 0;
}

// ---------- みんなの目標 ----------
let team = null;
const nextGoal = (n) => GOALS.find((g) => g > n);
function teamGoods(n) {
  const before = team;
  team = n;
  world.setGlow({ lit: Math.min(1, n / GOALS[GOALS.length - 1]) });
  const next = nextGoal(n);
  board.setGoal(next ? `みんなで集めたグッズ ${n}・つぎの灯りまで ${next - n}` : `みんなで集めたグッズ ${n}・ツリーの灯りがすべてともりました`);
  if (goalBox) drawGoal();
  if (before === null || !me) return;
  const hit = GOALS.filter((g) => g > before && g <= n).pop();
  if (!hit) return;
  party = 6;
  audio.fx('all');
  toast({ title: `みんなで${hit}個たっせい!`, text: nextGoal(hit) ? 'ツリーの灯りがふえました。' : 'ツリーの灯りがすべてともりました。', ms: 6000 });
}
let goalBox = null;
function drawGoal() {
  const n = team || 0;
  const next = nextGoal(n);
  const from = GOALS.filter((g) => g <= n).pop() || 0;
  goalBox.replaceChildren(h('b', {}, `みんなで集めたグッズ ${n}`),
    h('div', { class: 'bar' }, h('i', { style: { width: `${next ? ((n - from) / (next - from)) * 100 : 100}%` } })),
    h('span', {}, `${next ? `あと${next - n}個で、つぎの灯りがともる` : '灯りはすべてともりました'}。カードがふえるほど、ツリー全体も明るくなる。`));
}

// ---------- 交換 ----------
const canGive = (id) => (state.have[id] || 0) - (state.gift[id] || 0);
const trader = new Trader({
  net: () => net,
  state: () => state,
  save,
  icons,
  canGive,
  busy: () => mode !== 'play' || sheetOpen(),
  swap(give, get, uid) {
    state.have[give] = Math.max(0, (state.have[give] || 0) - 1);
    const k = slotOf[ITEM[give].use];
    if (k && state.eq[k] === give && !state.have[give]) {
      state.eq = { ...state.eq };
      delete state.eq[k];
      me.setEquip(state.eq);
      net.push({ eq: state.eq });
    }
    const first = obtain(get);
    state.gift[get] = (state.gift[get] || 0) + 1;
    const r = [...others.values()].find((o) => o.info.uid === uid);
    celebrate(get, first, r && toward(me, r.p));
  },
});
// グッズを手に入れたときは必ずここを通る。戻り値は「はじめてか」
function obtain(id) {
  const first = !state.got.includes(id);
  state.have[id] = (state.have[id] || 0) + 1;
  if (first) {
    state.got.push(id);
    hud.got.textContent = state.got.length;
    board.set('me', state.name, state.got.length);
    net.push({ cnt: state.got.length });
    net.addGoods();
  }
  save();
  return first;
}
const edible = (id) => ['eat', 'drink'].includes(ITEM[id].use);
function celebrate(id, first, face) {
  closeSheet();
  perform('joy', id, face);
  audio.fx('get');
  toast({ img: icons[id], title: `${ITEM[id].ja}を手に入れた!`, text: first ? `はじめて! グッズ ${state.got.length}/${TOTAL}` : ITEM[id].note,
    button: edible(id) ? (ITEM[id].use === 'eat' ? '食べる' : '飲む') : undefined, onclick: () => use(id) });
  if (state.got.length >= TOTAL && !state.done) {
    state.done = true;
    save();
    setTimeout(complete, 2600);
  }
}
const slotOf = { head: 'h', neck: 'n', hold: 'd' };
function use(id) {
  const it = ITEM[id];
  if (!state.have[id] || mode !== 'play') return;
  if (edible(id)) {
    state.have[id]--;
    if (state.gift[id]) state.gift[id]--; // もらった分から先に食べる
    save();
    perform(it.use, id);
    return;
  }
  const k = slotOf[it.use];
  state.eq = { ...state.eq };
  if (state.eq[k] === id) delete state.eq[k];
  else state.eq[k] = id;
  save();
  me.setEquip(state.eq);
  net.push({ eq: state.eq });
}
let party = 0;
function complete() {
  if (!me) return;
  audio.fx('all');
  party = 9;
  sheet({ title: 'Frohe Weihnachten!', sub: 'Alle Schätze gesammelt' }, h('p', { class: 'big' }, `${TOTAL}/${TOTAL}`),
    h('p', { class: 'center' }, `${state.name}は、市場のグッズをすべて集めました。掲示板の名前に金の星がつきます。`),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: closeSheet }, '花火を見る')));
}

function bagSheet() {
  if (mode !== 'play') return;
  let sel = state.got[state.got.length - 1] || ITEMS[0].id;
  const box = sheet({ title: 'グッズ帳', sub: 'Sammelalbum' });
  const draw = () => {
    const it = ITEM[sel];
    const n = state.have[sel] || 0;
    const got = state.got.includes(sel);
    const worn = state.eq[slotOf[it.use]] === sel;
    const where = STALL[it.shop];
    const label = { eat: '食べる', drink: '飲む', hold: worn ? 'しまう' : '手に持つ', head: worn ? 'はずす' : 'かぶる', neck: worn ? 'はずす' : '首につける' }[it.use];
    setBody(box,
      h('div', { class: `detail ${got ? '' : 'none'}` }, h('img', { src: icons[sel], alt: '' }), h('div', {},
        h('b', {}, it.ja), h('span', {}, it.de), h('span', {}, got ? it.note : it.price ? `「${where.ja}」の店で ${it.price}L` : `「${where.ja}」の店の景品`),
        got && (n > 0 ? h('button', { class: 'btn small', onclick: () => {
          use(sel);
          if (edible(sel)) closeSheet();
          else draw();
        } }, label) : h('span', {}, it.price ? 'いまは手もとにありません。また買えます。' : 'いまは手もとにありません。')))),
      h('div', { class: 'book' }, ITEMS.map((x) => {
        const has = state.got.includes(x.id);
        return h('button', { class: `cell ${has ? '' : 'none'} ${x.id === sel ? 'sel' : ''} ${Object.values(state.eq).includes(x.id) ? 'on' : ''}`, 'aria-label': has ? x.ja : `まだ持っていない: ${x.ja}`, onclick: () => {
          sel = x.id;
          draw();
        } }, h('img', { src: icons[x.id], alt: '' }), edible(x.id) && state.have[x.id] > 0 && h('i', {}, `×${state.have[x.id]}`));
      })));
  };
  draw();
}

// ---------- お店 ----------
let spot = null;
function interact() {
  if (!spot || mode !== 'play') return;
  audio.fx('tap');
  if (spot.kind === 'stall') spot.stall.game ? gameSheet(spot.stall.id) : shopSheet(spot.stall);
  else if (spot.kind === 'board') boardMode();
  else treeMode();
}
const spotLabel = (s) => (s.kind === 'board' ? ['掲示板', '見る'] : s.kind === 'tree' ? ['ツリー', '見る・飾る'] : [s.stall.ja, s.stall.game ? '遊ぶ' : 'お店を見る']);

function shopSheet(s) {
  const goods = ITEMS.filter((i) => i.shop === s.id);
  sheet({ title: s.ja, sub: s.de, colors: s.colors },
    h('p', {}, `手もちは ${state.coins}L です。`),
    h('div', { class: 'goods' }, goods.map((it) => {
      const got = state.got.includes(it.id);
      const sold = state.have[it.id] > 0 && !edible(it.id);
      const short = it.price - state.coins;
      return h('div', { class: 'good' }, h('img', { src: icons[it.id], alt: '' }), h('div', {}, h('b', {}, it.ja), h('span', {}, got && !sold ? `獲得ずみ。${it.note}` : it.note)),
        h('button', { class: 'btn small', disabled: sold || short > 0, onclick: () => {
          addCoins(-it.price);
          audio.fx('buy');
          celebrate(it.id, obtain(it.id));
        } }, sold ? 'もっている' : short > 0 ? `${it.price}L(あと${short})` : `${it.price}Lで買う`));
    })));
}

// ---------- 遊びの店 ----------
const HOW = {
  schiess: 'コルク銃で、動く的を30秒でねらいます。小さくて速い的ほど高得点です。',
  ring: '輪を5本投げます。奥の棒ほど高得点で、まんなか奥の金の棒がいちばん。',
};
function prizeMeter(id) {
  const g = GAMES[id];
  const n = state.have[g.prize] ? g.need : Math.min(g.need, state.stats[g.stat]);
  const got = state.have[g.prize] > 0;
  return h('div', { class: 'meter' }, h('img', { src: icons[g.prize], alt: '' }),
    h('p', {}, got ? `${ITEM[g.prize].ja}は獲得ずみ。だれかと交換すると、また狙えます` : `通算${g.need}${id === 'ring' ? '本' : '回'}で${ITEM[g.prize].ja}(いま ${n})`), h('div', { class: 'bar' }, h('i', { style: { width: `${(n / g.need) * 100}%` } })));
}
function gameSheet(id, result) {
  if (id === 'los') return lotterySheet();
  const s = STALL[id];
  const g = GAMES[id];
  const table = id === 'schiess' ? [['人形', g.coins[0]], ['星', g.coins[1]], ['ベル', g.coins[2]]] : [['手前', g.coins[0]], ['まんなか', g.coins[1]], ['奥', g.coins[2]], ['金の棒', g.gold]];
  sheet({ title: s.ja, sub: s.de, colors: s.colors },
    result ? h('div', {}, h('p', { class: 'center' }, `${result.count}${id === 'ring' ? '本 入りました' : '回 当たりました'}`), h('p', { class: 'big' }, `+${result.coins}L`)) : h('p', {}, HOW[id]),
    !result && h('div', { class: 'table' }, table.map(([a, b]) => h('div', {}, h('b', {}, `${b}L`), a))),
    prizeMeter(id),
    h('div', { class: 'row' },
      h('button', { class: 'btn', disabled: state.coins < g.fee, onclick: () => startGame(id) }, `${g.fee}Lで${result ? 'もう1回' : '遊ぶ'}`),
      h('button', { class: 'btn sub', onclick: closeSheet }, 'おわる')),
    h('p', { class: 'center' }, state.coins < g.fee ? `手もちは ${state.coins}L。広場に落ちている光るコインを拾いましょう。` : `手もちは ${state.coins}L です。`));
}
function startGame(id) {
  closeSheet();
  clearToasts();
  addCoins(-GAMES[id].fee);
  const Stage = id === 'ring' ? RingToss : Shooting;
  const stage = new Stage(W / H);
  stage.sound = (n) => audio.fx(n);
  const status = h('b', {});
  const score = h('b', {}, '0');
  const el = mount(h('div', { class: 'game' }, h('div', { class: 'bar' }, h('div', { class: 'pill' }, h('span', { class: 'coin' }, 'L'), score), h('div', { class: 'pill' }, status)), h('p', { class: 'tip' }, stage.hint)));
  hud.el.hidden = true;
  game = { id, stage, el, status, score };
  mode = 'game';
}
function updateGame(dt) {
  const { stage, el, status, score, id } = game;
  stage.update(dt);
  status.textContent = stage.status;
  score.textContent = stage.coins;
  for (const p of stage.pops.splice(0)) {
    const v = p.pos.project(stage.camera);
    const e = h('span', { class: 'pop', style: { left: `${(v.x * 0.5 + 0.5) * W}px`, top: `${(0.5 - v.y * 0.5) * H}px` } }, p.text);
    el.append(e);
    setTimeout(() => e.remove(), 900);
  }
  if (!stage.done) return;
  const g = GAMES[id];
  const result = { coins: stage.coins, count: stage.count };
  if (!state.have[g.prize]) state.stats[g.stat] += stage.count;
  endGame(true);
  addCoins(result.coins);
  if (state.stats[g.stat] >= g.need) {
    state.stats[g.stat] = 0;
    celebrate(g.prize, obtain(g.prize));
  }
  else {
    audio.fx(result.coins > g.fee ? 'buy' : 'tap');
    gameSheet(id, result);
  }
}
function endGame(back) {
  game.el.remove();
  game.stage.dispose();
  game = null;
  if (back) {
    mode = 'play';
    hud.el.hidden = false;
  }
}

// くじ引き:アドベントカレンダーの扉を1枚ひらく
const DOOR = ['#b3202c', '#2f7d4f', '#24508c', '#c9861a', '#7b2f6b'];
function lotterySheet() {
  const s = STALL.los;
  const g = GAMES.los;
  const box = sheet({ title: s.ja, sub: s.de, colors: s.colors });
  const fill = () => {
    // まだ見つけていない物を優先。全部見つけたあとは、交換で手ばなした物がまた当たる
    const unseen = LOTTERY_ITEMS.filter((id) => !state.got.includes(id));
    const left = unseen.length ? unseen : LOTTERY_ITEMS.filter((id) => !state.have[id]);
    const poor = state.coins < g.fee;
    const order = Array.from({ length: 24 }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
    const note = h('p', { class: 'center', role: 'status' }, poor ? `手もちは ${state.coins}L。光るコインを拾うか、射的と輪投げでかせぎましょう。` : `1回 ${g.fee}L・手もちは ${state.coins}L`);
    const again = h('div', { class: 'row', hidden: true });
    const doors = h('div', { class: 'doors' }, order.map((n, i) => h('button', { class: 'door', disabled: poor, style: { '--c': DOOR[(i * 3 + Math.floor(i / 6)) % 5] }, 'aria-label': `${n}日の扉`, onclick: (e) => open(e.currentTarget) }, String(n))));
    const open = (d) => {
      for (const b of doors.children) b.disabled = true;
      addCoins(-g.fee);
      const r = drawLottery(LOTTERY_ITEMS.filter((id) => !left.includes(id)), state.stats.dry);
      state.stats.dry = r.item ? 0 : state.stats.dry + 1;
      if (r.item) {
        const first = obtain(r.item);
        audio.fx('get');
        d.replaceChildren(h('img', { src: icons[r.item], alt: '' }));
        d.classList.add('open');
        doors.classList.add('done');
        note.textContent = '当たり! 限定グッズです。';
        setTimeout(() => celebrate(r.item, first), 1100);
        return;
      }
      addCoins(r.coins);
      audio.fx('coin');
      d.textContent = `${r.coins}L`;
      d.classList.add('open');
      doors.classList.add('done');
      note.textContent = `${r.coins}L のコインが入っていました。手もちは ${state.coins}L です。`;
      again.firstChild.disabled = state.coins < g.fee;
      again.hidden = false;
    };
    again.append(h('button', { class: 'btn', onclick: fill }, 'もう1回'), h('button', { class: 'btn sub', onclick: closeSheet }, 'おわる'));
    setBody(box, h('p', {}, left.length ? `好きな扉を1枚ひらきます。中身はコインか、限定グッズ(のこり${left.length}種類)。` : '限定グッズは全部そろいました。中身はコインです。'),
      doors, note, again);
  };
  fill();
}

// ---------- 掲示板とツリー ----------
function modeBar(...kids) {
  bar?.remove();
  bar = mount(h('div', { class: 'modebar' }, ...kids));
}
function back() {
  bar?.remove();
  bar = null;
  goalBox?.remove();
  goalBox = null;
  ornaments.picked = null;
  mode = 'play';
  hud.el.hidden = false;
}
function boardMode() {
  mode = 'board';
  hud.el.hidden = true;
  modeBar(h('button', { class: 'btn sub', onclick: back }, 'もどる'));
}
function treeMode() {
  mode = 'tree';
  hud.el.hidden = true;
  cam.treeYaw = Math.atan2(me.x, me.z);
  cam.treeY = 3.4;
  clearToasts();
  goalBox = mount(h('div', { class: 'goal' }));
  drawGoal();
  treeBar();
}
function treeBar(card) {
  modeBar(card ? cardView(card, true) : h('p', { class: 'tip' }, ornaments.cards.length ? 'なぞって見まわす・オーナメントをタップして読む' : 'まだ飾りがありません。最初の1枚をどうぞ。'),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: writeSheet }, 'カードを飾る'), h('button', { class: 'btn sub', onclick: listSheet }, `みんなのカード ${ornaments.cards.length}`), h('button', { class: 'btn sub', onclick: back }, 'もどる')));
}
function tapTree(x, y) {
  const c = ornaments.pick(x, y, camera, W, H);
  ornaments.picked = c;
  if (c) audio.fx('coin');
  treeBar(c);
}
const day = (t) => {
  const d = new Date(t);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
};
function cardView(c, own) {
  return h('div', { class: 'message', style: { '--k': COLORS[c.color] || COLORS[0] } }, String(c.text), h('footer', {}, h('span', {}, `${c.name} より・${day(c.at)}`),
    own && (c.uid === net.uid || net.admin) && h('button', { onclick: async () => {
      try {
        await net.removeOrnament(c.id);
        ornaments.picked = null;
        treeBar();
      } catch {
        toast({ title: 'はずせませんでした', text: '通信を確かめて、もう一度押してください。' });
      }
    } }, 'はずす')));
}
function listSheet() {
  sheet({ title: 'みんなのカード', sub: 'Weihnachtsgrüße' }, ornaments.cards.length
    ? h('div', { class: 'messages' }, ornaments.cards.map((c) => cardView(c)))
    : h('p', {}, 'まだカードがありません。'));
}
// NGワードが入っていたら、止める理由を返す。3回続くと10分間カードを書けない。BANするかは主催者が決める。
function refuse(text) {
  const ng = (state.ng ||= { n: 0, until: 0 });
  const wait = Math.ceil((ng.until - Date.now()) / 60000);
  if (wait > 0) return `カードはあと${wait}分書けません。`;
  if (!hasNg(text)) return null;
  net.flag(state.name);
  if (++ng.n >= 3) {
    ng.n = 0;
    ng.until = Date.now() + 10 * 60000;
  }
  save();
  return ng.until > Date.now() ? '使えない言葉が3回続いたので、10分間カードを書けません。' : '使えない言葉が入っています。書きなおしてください。';
}
function writeSheet() {
  const mine = ornaments.cards.filter((c) => c.uid === net.uid).length;
  if (mine >= MAX_CARDS) {
    sheet({ title: 'カードは3枚まで' }, h('p', {}, 'ツリーで自分のカードをタップして1枚はずすと、また飾れます。'), h('button', { class: 'btn', onclick: closeSheet }, 'わかった'));
    return;
  }
  let type = 0;
  let color = Math.floor(Math.random() * 5);
  const left = h('p', { class: 'hint' }, 'あと60文字');
  const text = h('textarea', { id: 'card', rows: 3, maxLength: 60, placeholder: 'メリークリスマス!', oninput: () => {
    left.classList.remove('warn');
    left.textContent = `あと${60 - text.value.length}文字`;
    go.disabled = !text.value.trim();
  } });
  const go = h('button', { class: 'btn', disabled: true, onclick: async () => {
    const stop = refuse(text.value);
    if (stop) {
      left.textContent = stop;
      left.classList.add('warn');
      return;
    }
    go.disabled = true;
    go.textContent = '飾っています…';
    try {
      const body = text.value.replace(/\n{2,}/g, '\n').trim();
      await net.addOrnament({ name: state.name, text: body, type, color });
      closeSheet();
      audio.fx('get');
      const c = ornaments.cards.find((q) => q.uid === net.uid && q.text === body);
      if (c) {
        ornaments.picked = c;
        cam.treeYaw = Math.atan2(c.pos.x, c.pos.z);
        cam.treeY = clamp(c.pos.y, 1.7, 8.6);
        sparks.emit(c.pos.x, c.pos.y, c.pos.z, { n: 40, speed: 0.9, spread: 0.3, life: 1.4 });
      }
      treeBar(c);
    } catch (e) {
      console.error(e);
      go.disabled = false;
      go.textContent = 'ツリーに飾る';
      toast({ title: '飾れませんでした', text: '通信を確かめて、もう一度押してください。' });
    }
  } }, 'ツリーに飾る');
  sheet({ title: 'オーナメントカード', sub: 'Weihnachtsgruß' }, h('div', {}, h('label', { htmlFor: 'card' }, `${state.name}からのメッセージ`), text, left),
    choice('type', '形', TYPES, type, (i) => (type = i)), choice('color', '色', COLORS, color, (i) => (color = i), true),
    h('p', { class: 'hint' }, `入室した全員が読めます。1人${MAX_CARDS}枚まで(いま${mine}枚)。`), go);
}

// ---------- 広場のコイン ----------
const coins = [];
let coinT = 6;
const coinModel = (() => {
  const b = new Batch();
  b.add(G.cyl(0.16, 0.16, 0.045, 18), '#ffc93c', 0, 0, 0, { r: [Math.PI / 2, 0, 0], k: 1.5 });
  b.add(G.tor(0.15, 0.022, 6, 20), '#fff0b0', 0, 0, 0, { k: 1.4 });
  b.add(G.box(0.035, 0.15, 0.07), '#a86a08', -0.03, 0, 0);
  b.add(G.box(0.09, 0.035, 0.07), '#a86a08', 0.02, -0.06, 0);
  return b.geometry();
})();
function updateCoins(dt) {
  if (mode === 'play') coinT -= dt;
  if (coinT < 0) {
    coinT = GROUND.every;
    if (coins.length < GROUND.max) {
      const a = Math.random() * Math.PI * 2;
      const r = 4.4 + Math.random() * 5.6;
      const [x, z] = walkable(Math.sin(a) * r, Math.cos(a) * r);
      const m = new THREE.Mesh(coinModel, board.brush.material);
      m.position.set(x, 0.4, z);
      scene.add(m);
      coins.push(m);
    }
  }
  for (const c of coins) {
    c.rotation.y = clock * 2.4;
    c.position.y = 0.38 + Math.sin(clock * 2 + c.position.x) * 0.05;
    if (Math.random() < dt * 2.5) sparks.emit(c.position.x, 0.45, c.position.z, { n: 1, speed: 0.15, up: 0.4, spread: 0.3, size: 0.09, gravity: 0 });
    if (Math.hypot(c.position.x - me.x, c.position.z - me.z) < 0.6) {
      scene.remove(c);
      coins.splice(coins.indexOf(c), 1);
      sparks.emit(c.position.x, 0.5, c.position.z, { n: 16, speed: 1.1 });
      audio.fx('coin');
      addCoins(1);
      break;
    }
  }
}

function updateParty(dt) {
  if (party <= 0) return;
  party -= dt;
  if (Math.random() < dt * 3.4) {
    const a = Math.random() * 7;
    const c = ['#ff6a55', '#ffd34d', '#7fd4ff', '#8dffb0', '#f39bff'][Math.floor(Math.random() * 5)];
    sparks.emit(Math.sin(a) * 5, 7.5 + Math.random() * 4, Math.cos(a) * 5, { n: 75, color: c, speed: 4.2, up: 0.6, life: 1.7, size: 0.32, gravity: 2 });
    audio.fx('pop');
  }
}

// ---------- 毎フレーム ----------
let clock = 0;
let last = performance.now();
const pace = { n: 0, sum: 0 };
const focus = { x: 0, y: 0.6, z: 0, fade: false };
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000;
  last = now;
  const dt = Math.min(raw, 0.05);
  clock += dt;
  // 重い端末では解像度を少しずつ下げる
  if (raw < 0.25) {
    pace.n++;
    pace.sum += raw;
    if (pace.n === 90) {
      if (pace.sum / 90 > 1 / 38 && ratio > 1) {
        ratio = Math.max(1, ratio - 0.35);
        resize();
      }
      pace.n = pace.sum = 0;
    }
  }
  for (const r of others.values()) r.update(dt);
  board.update(dt);
  if (mode === 'game') {
    if (me) me.speed = 0;
    updateGame(dt);
    if (game) return renderer.render(game.stage.scene, game.stage.camera);
  }
  updateCheers(dt);
  if (me) {
    movePlayer(dt);
    const pal = mode === 'play' && !sheetOpen() && !trader.active ? nearest(2.3) : null;
    if (pal !== buddy) {
      buddy = pal;
      hud.swap.hidden = !pal;
      if (pal) hud.swap.replaceChildren(h('small', {}, pal.info.name), h('span', {}, '交換する', h('kbd', {}, 'Q')));
    }
    me.update(dt, camera, sparks);
    updateCoins(dt);
    const near = mode === 'play' && !sheetOpen() ? world.nearest(me.x, me.z) : null;
    if (near?.kind !== spot?.kind || near?.stall !== spot?.stall) {
      spot = near;
      hud.act.hidden = !near;
      if (near) {
        const [name, verb] = spotLabel(near);
        hud.act.replaceChildren(h('small', {}, name), h('span', {}, verb, h('kbd', {}, 'E')));
      }
    }
  }
  if (preview) {
    preview.heading = Math.sin(clock * 0.8) * 0.55;
    preview.update(dt, camera);
  }
  updateParty(dt);
  sparks.update(dt);
  moveCamera(dt);
  ornaments.update(clock, mode === 'tree', world.seeThrough);
  Object.assign(focus, me ? { x: me.x, z: me.z, fade: mode === 'play' } : { x: 0, z: 20, fade: false });
  world.update(dt, clock, camera, focus);
  if (me) me.root.visible = mode === 'play' || mode === 'game';
  renderer.render(scene, camera);
}

addEventListener('resize', resize);
resize();
document.getElementById('boot')?.remove();
titleScreen();
requestAnimationFrame(frame);

// Webフォントが届いたら、3D空間の看板と掲示板の文字を描きなおす
Promise.all([
  document.fonts.load('700 40px "Grenze Gotisch"', 'Weihnachtsmarkt'),
  document.fonts.load('700 40px "Kaisei Decol"', 'ペンギンのクリスマスマーケットいま市場にいる射的輪投げくじ引き飾りもの木おもちゃ揚げ菓子毛糸お店焼'),
  document.fonts.load('600 40px "Klee One"', '0123456789/★あつめたグッズ(ぜんぶで種類)'),
]).then(() => {
  world.redrawSigns();
  board.dirty = true;
}).catch(() => {});

if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  window.game = { get state() { return state; }, get me() { return me; }, get net() { return net; }, get mode() { return mode; }, get stage() { return game?.stage; }, get spot() { return spot; }, others, board, ornaments, trader, drinks, clinks, emote, use, get team() { return team; }, cam, renderer, camera, world, addCoins, obtain, celebrate, itemModel };
}
