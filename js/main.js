import * as THREE from '../vendor/three.min.js';
import { adminSheet } from './admin.js';
import { Audio } from './audio.js';
import { Board } from './board.js';
import { LOST, Log, QUIET, TYPING, Says, chatBox } from './chat.js';
import { Hand } from './hand.js';
import { CART, CART_GOODS, CHAT, DECO, DOZE, GAMES, GROUND, HONOR, ITEM, ITEMS, LUCK, MAX_COINS, MAX_EACH, MAX_NAME, MAX_PLAYERS, SANTA, SLOT, SNOWMAN, SNOWMAN_ITEMS, STALL, STALLS, START_COINS, START_GIFTS, TOTAL, TREE, VERSION, cleanName, drawGift, drawPrice, drawPrize, edible, kept, prizesOf, sellPrice, treeHeight, wearable } from './data.js';
import { Beacon, Santa } from './events.js';
import { RingToss, Shooting } from './games.js';
import { COOKIES, CanToss, CookieCut, GnomeWhack, Scoop, SnowStack, Striker } from './games2.js';
import { LANGS, applyLang, lang, nameOf, noteOf, setLang, subOf, t } from './i18n.js';
import { itemModel, makeIcons } from './items3d.js';
import { luckSheet } from './luck.js';
import { luckyAt, marketAt, plan } from './market.js';
import { moodAt } from './mood.js';
import { SEND, STEP, connect } from './net.js';
import { hasNg } from './ngwords.js';
import { COLORS, Ornaments, SPOTS, onTree } from './ornaments.js';
import { checkSave } from './save.js';
import { EMOTES, Penguin, ROLL_AT, SPECIES, emoteIcons } from './penguin.js';
import { Photo } from './photo.js';
import { Band, PARTS, SnowFall } from './together.js';
import { TOYS, isToy } from './toys.js';
import { Trader } from './trade.js';
import { SIZE, TRUNK, UNIT, treeRadius } from './tree3d.js';
import { Prints, weatherAt } from './weather.js';
import { choice, clearToasts, closeSheet, h, hideSheet, icon, mount, setBody, sheet, sheetOpen, toast } from './ui.js';
import { Batch, G, Sparks, angleDiff, clamp, ease, seeded } from './util.js';
import { GATE, SPAWN, buildWorld, outOfTree, setGateLimit, treeRoom, walkable } from './world.js';

const SAVE = 'penguin-market-save';
const WALK_SPEED = 2.6;
applyLang();

// ---------- 描画の準備 ----------
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, 2);
const sparks = new Sparks(1400);
const world = buildWorld(sparks);
const { scene } = world;
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 140);
scene.add(sparks.points);
const board = new Board(sparks);
board.group.position.set(world.boardAt.x, 0, world.boardAt.z);
board.group.rotation.y = world.boardAt.a + Math.PI;
scene.add(board.group);
const ornaments = new Ornaments(scene, sparks);
const santa = new Santa(scene, sparks);
const beacon = new Beacon(scene, sparks);
const prints = new Prints(scene);
const audio = new Audio();
const says = new Says();
const icons = makeIcons(ITEMS.map((i) => i.id));

let W = 1;
let H = 1;
function resize() {
  // 回転した直後の iPad などでは innerHeight が古いことがあるので、画面に見えている大きさを使う
  W = canvas.clientWidth || innerWidth;
  H = canvas.clientHeight || innerHeight;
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
let mode = 'title'; // title / pick / play / board / tree / game / photo / stars(花火)
let me = null; // 自分のペンギン
let net = null;
let hud = null;
let bar = null; // 掲示板・ツリーを見ているときの下のボタン
let photo = null; // 写真モードの画面
let chat = null; // ひらいている、おしゃべりの欄
const others = new Map();
const SAVE_OLD = `${SAVE}-old`; // なおす前のデータの控え
let broken = null; // 保存データに合わないところがあったとき { fixed: なおしたデータ, faults, raw: もとの文 }
let state = load();

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(SAVE);
  } catch {}
  if (!raw) return null;
  let s = null;
  try {
    s = JSON.parse(raw);
  } catch {}
  const { state: fixed, faults } = checkSave(s);
  if (!faults.length) return fixed;
  broken = { fixed, faults, raw };
  return null;
}
const save = () => {
  try {
    localStorage.setItem(SAVE, JSON.stringify(state));
  } catch (e) {
    console.warn('保存できませんでした', e); // 空きがないときなど。遊ぶのは続けられる
  }
};
const fresh = (name, sp, gift = START_GIFTS[Math.floor(Math.random() * START_GIFTS.length)]) => ({ name, sp, coins: START_COINS, got: [gift], have: { [gift]: 1 }, first: gift, gift: {}, trade: null, eq: {}, stats: { dry: 0 }, done: false }); // stats: 店ごとの「景品まで」の点と、くじのはずれた回数
const serverNow = () => (net ? net.now() : Date.now());

// ---------- 入力 ----------
const keys = new Set();
const stick = { id: null, x: 0, y: 0, ox: 0, oy: 0, px: 0, py: 0 }; // o=さわりはじめ p=いまの指の位置
const look = { id: null, x: 0, y: 0, moved: 0, at: -9 };
const tap = { down: 0, up: -1e9, x: 0, y: 0, moved: 0 }; // スティックの2回タップをみつける
const coarse = matchMedia('(pointer: coarse)');
const typing = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
const roaming = () => mode === 'play' || mode === 'photo'; // 広場にいて、歩いたりしぐさをしたりできる
// Tabキーでえらんだボタンの上では、スペースやEnterはそのボタンを押すキー。マウスで押しただけのボタンからは手をはなす
let tabbed = false;
addEventListener('keydown', (e) => e.key === 'Tab' && (tabbed = true), true);
addEventListener('pointerdown', () => (tabbed = false), true);
function onButton() {
  const b = document.activeElement;
  if (b?.tagName !== 'BUTTON' && b?.tagName !== 'A') return false;
  if (tabbed) return true;
  b.blur();
  return false;
}
const KEY = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
addEventListener('keydown', (e) => {
  if (typing()) return;
  if (KEY[e.code]) {
    keys.add(KEY[e.code]);
    if (roaming() && !sheetOpen()) e.preventDefault();
  }
  if (mode === 'game' && !sheetOpen()) {
    if (/^(Space|Enter|KeyE|Arrow\w+)$/.test(e.code)) e.preventDefault();
    if (/^(Space|Enter|KeyE)$/.test(e.code) && !e.repeat) game.stage.fire();
    return;
  }
  if (e.repeat) return;
  if (mode === 'tree' && !sheetOpen() && placing) {
    if (/^(Space|Enter)$/.test(e.code) && document.activeElement?.tagName !== 'BUTTON') {
      e.preventDefault();
      hangHere();
    }
    if (e.code === 'Escape') endPlace();
    return;
  }
  if (mode === 'tree' && !sheetOpen() && !gaze) {
    const d = { l: -1, r: 1 }[KEY[e.code]];
    if (d) return stepCard(d);
  }
  if (e.code === 'Escape') {
    if (sheetOpen()) closeSheet();
    else if (mode === 'photo') endPhoto();
    else if (mode === 'stars') endFest();
    else if (gaze) endGaze();
    else if (mode === 'board' || mode === 'tree') back();
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (mode === 'play' && /^Key[BI]$/.test(e.code)) {
    if (bagOpen) return closeSheet();
    if (!sheetOpen()) return bagSheet();
  }
  if (!roaming() || sheetOpen()) return;
  const n = /^Digit([1-6])$/.exec(e.code);
  if (n) [...EMOTES.map((k) => () => emote(k)), liftUp, playToy][n[1] - 1]();
  if (e.code === 'Space' && !onButton()) {
    e.preventDefault();
    jump();
  }
  if (mode === 'photo') {
    if (e.code === 'KeyN') photo.toggleNames();
    if (/^(Numpad)?Enter$/.test(e.code) && !onButton()) {
      e.preventDefault();
      photo.press();
    }
    return;
  }
  if (e.code === 'KeyE' && spot) interact();
  if (e.code === 'KeyQ' && buddy) trader.ask(buddy.info);
  if (e.code === 'KeyF') raise();
  if (e.code === 'KeyC') startPhoto();
  if (/^(Numpad)?Enter$/.test(e.code) && !onButton()) {
    e.preventDefault();
    openChat();
  }
});
addEventListener('keyup', (e) => KEY[e.code] && keys.delete(KEY[e.code]));
// 指を離した合図は、通知や画面の切りかえなどで届かないことがある。そのまま歩きつづけないよう、いくつかの方法で確かめる
function letGo() {
  keys.clear();
  if (stick.id !== null) {
    Object.assign(stick, { id: null, x: 0, y: 0 });
    drawStick();
  }
  look.id = null;
  photo?.fingers.clear();
}
addEventListener('blur', letGo);
addEventListener('pagehide', letGo);
document.addEventListener('visibilitychange', letGo);
// 30秒さわらずにいるか、画面を閉じると、立ったまま寝る。さわると起きる。
// スマホは閉じるとすぐに止められるので、そのときは30秒待たず、その場で送る
let napping = false;
let touched = performance.now(); // さいごにさわった時刻
function doze(on) {
  if (!me || napping === on) return;
  napping = me.asleep = on;
  if (on && document.hidden) {
    trail = [];
    moving = false;
    me.speed = 0;
    net.walk([+me.x.toFixed(2), +me.z.toFixed(2)]);
  }
  net.push({ act: { k: on ? 'sleep' : 'wake', i: '', n: stamp() } });
  if (on && document.hidden) net.flush();
}
function rouse(e) {
  if (e?.type === 'pointermove' && e.movementX === 0 && e.movementY === 0) return; // 画面のほうが変わっただけで、手は動いていない
  touched = performance.now();
  if (napping && !document.hidden) doze(false);
}
for (const k of ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'wheel', 'keydown', 'input']) addEventListener(k, rouse, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => (document.hidden ? doze(true) : rouse()));
// 画面にふれている指の本当の一覧とくらべる。スティックの指がもうなければ、離したことにする
const checkFingers = (e) => {
  if (!e.touches.length) return letGo();
  if (stick.id !== null && ![...e.touches].some((q) => Math.hypot(q.clientX - stick.px, q.clientY - stick.py) < 70)) {
    Object.assign(stick, { id: null, x: 0, y: 0 });
    drawStick();
  }
};
for (const k of ['touchend', 'touchcancel']) addEventListener(k, checkFingers, { capture: true, passive: true });

const ndc = (e) => {
  const r = canvas.getBoundingClientRect(); // キーボードのあとなどに、画面がずれていても合うように
  return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
};
// 腕だめしの操作。指は、ねらっている1本だけを遊びに渡す
const hand = new Hand();
function play(e, kind) {
  const { stage } = game;
  const touch = e.pointerType !== 'mouse';
  if (!touch || stage.tap) return stage[kind](...ndc(e), touch);
  if (kind === 'up') {
    if (hand.up(e)) e.type === 'pointerup' ? stage.up(...ndc(e), true) : stage.cancel();
    return;
  }
  const act = hand[kind](e);
  if (act === 'swap') stage.cancel();
  if (act) stage[act === 'move' ? 'move' : 'down'](...ndc(e), true);
}
canvas.addEventListener('pointerdown', (e) => {
  audio.start();
  if (typing()) document.activeElement.blur();
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {}
  if (mode === 'game') return play(e, 'down');
  if (mode === 'stars') return; // 花火は「もどる」だけで終わる
  if (mode === 'photo') return photo.down(e);
  if (mode === 'play' && e.pointerType !== 'mouse' && e.clientX < W * 0.5 && e.clientY > H * 0.3) {
    const now = performance.now();
    if (now - tap.up < 300 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 60) {
      tap.up = -1e9;
      jump();
    }
    Object.assign(tap, { down: now, x: e.clientX, y: e.clientY, moved: 0 });
    // 前の指が残っていても、いつも新しい指に持ちかえる
    Object.assign(stick, { id: e.pointerId, x: 0, y: 0, ox: e.clientX, oy: e.clientY, px: e.clientX, py: e.clientY });
    drawStick();
  } else if (look.id === null) Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 });
});
canvas.addEventListener('pointermove', (e) => {
  if (mode === 'game') return play(e, 'move');
  if (mode === 'photo') return void (cam.yaw += photo.move(e));
  if (e.pointerId === stick.id) {
    tap.moved = Math.max(tap.moved, Math.hypot(e.clientX - stick.ox, e.clientY - stick.oy));
    const dx = (e.clientX - stick.ox) / 48;
    const dy = (e.clientY - stick.oy) / 48;
    const k = Math.max(1, Math.hypot(dx, dy));
    Object.assign(stick, { px: e.clientX, py: e.clientY });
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
      if (ornaments.picked && look.moved > 10) focusCard(null);
      cam.treeYaw -= dx * (placing ? 0.0045 : 0.007);
      cam.treeY = treeY(cam.treeY + dy * (placing ? 0.009 : 0.014) * Math.max(1, SIZE.sy));
    }
  }
});
const release = (e) => {
  if (mode === 'game') play(e, 'up');
  photo?.up(e);
  if (e.pointerId === stick.id) {
    if (e.type === 'pointerup' && tap.moved < 14 && performance.now() - tap.down < 260) tap.up = performance.now();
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
canvas.addEventListener('lostpointercapture', (e) => e.pointerId === stick.id && release(e)); // 指が画面の外で離れても止まる
canvas.addEventListener('wheel', (e) => mode === 'photo' && photo.zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016)), { passive: true });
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
const cam = { yaw: 0, pitch: 0.42, treeYaw: 0.5, treeY: 3.6, side: 1, pos: new THREE.Vector3(0, 3, 11), look: new THREE.Vector3(0, 4, 0), snap: true };
// ツリーを見るカメラの高さ。木の大きさに合わせて、上下のはしで止める
const treeY = (y) => (placing ? clamp(y, 1.4 * SIZE.sy, 8.1 * SIZE.sy) : clamp(y, 1.4, Math.max(2.2, SIZE.h - 1.2)));
const wantPos = new THREE.Vector3();
const wantLook = new THREE.Vector3();
// 店の中にカメラがめり込まないよう、ペンギンから (dx, dz) の向きへ下がれるのは広場のふちまで
function plazaRoom(dx, dz, dh) {
  const inGate = me.z > 4 && Math.abs(me.x + dx * dh) < 1.5 && dz > 0; // 門の柱には、めり込まない
  if (inGate || Math.hypot(me.x, me.z) >= 11.4) return 99;
  const pd = me.x * dx + me.z * dz;
  return -pd + Math.sqrt(Math.max(0, pd * pd - (me.x ** 2 + me.z ** 2 - 11.6 ** 2)));
}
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
  } else if (mode === 'tree' || mode === 'stars') {
    const c = ornaments.picked;
    let d = 3.9 + SIZE.sw * 4.5 - (W < H ? 0 : 0.8);
    if (mode === 'stars') {
      // 花火: 下がって、ツリーの上の空を見上げる
      d = 9.9;
      wantPos.y = 2.4;
      wantLook.set(0, SIZE.h * 0.87 + 0.8, 0);
    } else if (placing) {
      // 表面へ寄って、飾る場所を画面のまんなかに
      const r = treeRadius(cam.treeY) + 0.42 * SIZE.sw;
      d = r + (W < H ? 4 : 3.4);
      wantPos.y = cam.treeY + 0.35;
      wantLook.set(Math.sin(cam.treeYaw) * r, cam.treeY, Math.cos(cam.treeYaw) * r);
    } else if (gaze) {
      d = 4.3 + SIZE.sw * 3.7 + Math.sin(gaze.t * 0.17) * 1.2 + (W < H ? 0.8 : 0);
      wantPos.y = cam.treeY + 0.3;
      wantLook.set(0, cam.treeY + 0.1, 0);
    } else if (c) {
      // カードの正面へ寄る。上にメッセージを出すので、オーナメントは画面の少し下に置く
      const r = Math.hypot(c.pos.x, c.pos.z);
      const gap = 2.9;
      d = r + gap;
      cam.treeYaw = Math.atan2(c.pos.x, c.pos.z);
      cam.treeY = treeY(c.pos.y);
      wantPos.y = c.pos.y + 0.35;
      wantLook.set(c.pos.x, c.pos.y + gap * Math.tan((camera.fov * Math.PI) / 360) * 0.3, c.pos.z);
    } else {
      wantPos.y = cam.treeY + 0.6;
      wantLook.set(0, cam.treeY - (W < H ? 0.8 : 0.3), 0);
    }
    // 直線で動くとツリーを突きぬけるので、まわりを回りこむ
    const yaw = mode === 'stars' ? fest.yaw : cam.treeYaw;
    const k = cam.snap ? 1 : ease(mode === 'stars' ? 2.6 : 3.6, dt);
    const from = cam.snap ? yaw : Math.atan2(cam.pos.x, cam.pos.z);
    const turn = angleDiff(from, yaw);
    const a = from + turn * k;
    const r = Math.hypot(cam.pos.x, cam.pos.z);
    const nr = r + (d - r) * k;
    cam.pos.set(Math.sin(a) * nr, cam.pos.y + (wantPos.y - cam.pos.y) * k, Math.cos(a) * nr);
    cam.look.lerp(wantLook, k);
    cam.near = Math.abs(turn) * nr < 0.5 && Math.abs(wantPos.y - cam.pos.y) < 0.5 && Math.abs(nr - d) < 0.7;
    cam.snap = false;
    outOfTree(cam.pos);
    camera.position.copy(cam.pos);
    camera.lookAt(cam.look);
    return;
  } else if (me && mode === 'photo') {
    // 自分のペンギンのまわりを、自由にまわる。低くかまえると、ツリーを見上げる
    const { d, pitch } = photo;
    const [dx, dz] = [Math.sin(cam.yaw), Math.cos(cam.yaw)];
    let dh = Math.cos(pitch) * d;
    dh = Math.min(dh, Math.max(1.5, plazaRoom(dx, dz, dh)), Math.max(1.5, treeRoom(me.x, me.z, cam.yaw)));
    wantPos.set(me.x + dx * dh, Math.max(0.34, 0.8 + Math.sin(pitch) * d), me.z + dz * dh);
    wantLook.set(me.x, 0.78 + Math.tan(Math.max(0, -pitch)) * dh, me.z);
    rate = 10;
  } else if (me) {
    // ツリーがペンギンを隠す向きになったら、カメラがツリーのわきへ回りこむ
    const need = 3.4;
    if (treeRoom(me.x, me.z, cam.yaw) < need) {
      for (let a = 0.04; a < Math.PI; a += 0.04) {
        const s = [cam.side, -cam.side].find((q) => treeRoom(me.x, me.z, cam.yaw + q * a) >= need);
        if (!s) continue;
        cam.side = s;
        cam.yaw += s * (a + 0.04) * (cam.snap ? 1 : ease(10, dt));
        break;
      }
    }
    const D = W < H ? 6.6 : 6.2;
    const dx = Math.sin(cam.yaw);
    const dz = Math.cos(cam.yaw);
    let dh = Math.cos(cam.pitch) * D;
    dh = Math.min(dh, plazaRoom(dx, dz, dh)); // 広場のふちで止めて、上へ逃がす
    dh = Math.min(dh, Math.max(need, treeRoom(me.x, me.z, cam.yaw))); // ツリーの手前で止まる
    const up = Math.min(5.4, Math.sqrt(Math.max(0.2, D * D - dh * dh)));
    wantPos.set(me.x + dx * dh, 0.7 + up, me.z + dz * dh);
    wantLook.set(me.x, 0.95, me.z);
    rate = 9;
  }
  const k = cam.snap ? 1 : ease(rate, dt);
  cam.snap = false;
  cam.pos.lerp(wantPos, k);
  cam.look.lerp(wantLook, k);
  if (roaming()) outOfTree(cam.pos);
  camera.position.copy(cam.pos);
  camera.lookAt(cam.look);
}

// ---------- 自分の移動 ----------
let trail = [];
let trailT = 0;
let sendT = 0;
let moving = false;
let pushed = false;
// 一度市場に入ったあと門から出ようとしたら、退出するか聞く。聞いたら、いったん手を離すまでは聞きなおさない
const gate = { inside: false, armed: true };
function checkGate(out) {
  if (!gate.inside && me.z < 11.8) {
    gate.inside = true;
    setGateLimit(GATE.inside);
  }
  const edge = gate.inside ? GATE.inside : GATE.out;
  if (!out || me.z < edge - 0.05) {
    if (!out) gate.armed = true;
    return;
  }
  if (!gate.armed) return;
  gate.armed = false;
  leaveSheet(() => {
    if (!me || mode !== 'play') return;
    me.place(me.x, me.z - 0.5, Math.PI);
    net.walk([+me.x.toFixed(2), +me.z.toFixed(2)]);
  });
}
function movePlayer(dt) {
  let x = stick.x;
  let y = stick.y;
  if (!typing()) {
    x += (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
    y += (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0);
  }
  const len = Math.hypot(x, y);
  const hop = me.act?.kind === 'jump'; // ジャンプしながらでも歩ける
  const go = roaming() && !sheetOpen() && len > 0.18 && (hop || !(me.act && me.act.t < 0.6));
  let speed = 0;
  let out = false;
  if (go) {
    if (me.act && !hop) me.stopAct();
    const s = Math.min(1, len);
    x /= len;
    y /= len;
    const dir = Math.atan2(-Math.sin(cam.yaw) * y + Math.cos(cam.yaw) * x, -Math.cos(cam.yaw) * y - Math.sin(cam.yaw) * x);
    me.heading += angleDiff(me.heading, dir) * ease(11, dt);
    const step = WALK_SPEED * s * dt;
    const [nx, nz] = walkable(me.x + Math.sin(dir) * step, me.z + Math.cos(dir) * step);
    speed = Math.hypot(nx - me.x, nz - me.z) / Math.max(dt, 0.001);
    me.place(nx, nz, me.heading);
    out = Math.cos(dir) > 0.4 && Math.abs(nx) < 1.6;
    // 横へ歩くとカメラがゆっくり背中側へ回りこむ
    if (mode === 'play' && clock - look.at > 1.4) cam.yaw -= x * s * dt * 0.75;
  }
  me.speed = speed;
  if (mode === 'play' && !sheetOpen()) checkGate(out);
  // ツリーが太ったり、雪の日のそり屋や雪だるまが出てきたりして、足もとまで来たら、外側へよける
  const [fx, fz] = walkable(me.x, me.z);
  if (Math.hypot(fx - me.x, fz - me.z) > 0.01) {
    me.place(fx, fz);
    pushed = true;
  } else if (pushed) {
    pushed = false;
    if (!speed) net.walk([+me.x.toFixed(2), +me.z.toFixed(2)]);
  }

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
// 画面を閉じていたあいだの動きは、早送りで再生せず、いまの場所へ1回で合わせる。
// 戻った直後は、たまっていた知らせが少しずつ届く。届くたびに動かすとカクカクするので、
// 知らせの時刻(seen)を見て、古い物は場所を覚えるだけにし、いまの物が届くか、届かなくなったら動かす
const SILENT = 75_000; // この時間なにも届かない人は、寝ていることにする(ミリ秒)
const OLD = 1500; // これより前の知らせは、見ていないあいだの物(ミリ秒)
const away = { on: 0, until: 0 }; // 戻った時刻と、古い知らせを待つ期限(performance.now)
const settling = () => performance.now() < away.until;
const missed = (n) => settling() && serverNow() - n > 4000; // 見ていないあいだに終わったしぐさ
function comeBack() {
  away.on = performance.now();
  away.until = away.on + 2500;
  for (const r of others.values()) r.settle();
}
class Remote {
  constructor(p) {
    this.info = p;
    this.p = new Penguin(p.sp in SPECIES ? p.sp : 0, { name: p.name });
    this.p.place(p.x, p.z, Math.PI);
    this.p.setEquip(p.eq || {});
    this.queue = [];
    this.left = STEP;
    this.late = 0; // 古い知らせが届いた時刻。まだ場所を合わせていないときだけ入っている
    this.act = p.act?.n;
    this.nap = p.act?.k === 'sleep'; // 30秒さわっていないか、画面を閉じていて、寝ている
    this.said = p.say?.n;
    if (p.say) this.#log(p.say);
    if (p.say?.t === TYPING && Math.abs(serverNow() - p.say.n) < LOST * 1000) says.write(p.key, this.p, true);
    scene.add(this.p.root);
  }
  // おしゃべりの記録に残す
  #log({ t: said, n }) {
    const text = String(said).slice(0, CHAT.text);
    if (said === TYPING || said === QUIET || hasNg(text)) return;
    const { uid, name } = this.info;
    talks.add({ uid, name: hasNg(name) ? t('someone') : name, text, at: n }, serverNow());
  }
  // 道すじを捨てて、いまの場所へ
  settle() {
    this.queue.length = this.late = 0;
    this.left = STEP;
    this.p.place(this.info.x, this.info.z);
    if (this.queued && serverNow() - this.queued.n > 4000) this.queued = null;
  }
  change(now, old) {
    this.info = now;
    this.p.setEquip(now.eq || {});
    if (settling() && serverNow() - now.seen > OLD) {
      this.queue.length = 0;
      this.late = performance.now();
      away.until = Math.min(away.on + 12_000, Math.max(away.until, this.late + 1000)); // まだ届くうちは待つ
    } else if (now.seq !== old.seq && now.path) {
      const q = now.path.split(',').map(Number);
      if (q.length % 2 === 0 && q.every(Number.isFinite)) {
        const path = q.map((v) => clamp(v, -20, 20));
        if (this.late) {
          this.settle();
          this.p.place(...path.splice(0, 2)); // いまの道すじの出だしから、ふつうに歩く
        }
        this.queue.push(...path);
      }
    }
    if (now.act && now.act.n !== this.act) {
      this.act = now.act.n;
      this.nap = now.act.k === 'sleep';
      if (this.nap) {
        this.queued = null;
        says.write(now.key, this.p, false);
      } else if (now.act.k === 'wake') this.queued = null;
      // ジャンプと写真の合図はすぐに。ほかのしぐさは、歩きおわってから
      else if (now.act.k === 'jump') !missed(now.act.n) && this.#do(now.act);
      else if (now.act.k === 'photo') !missed(now.act.n) && this.#photo(+now.act.i);
      else if (!missed(now.act.n)) this.queued = now.act;
    }
    if (now.say && now.say.n !== this.said) {
      this.said = now.say.n;
      if (now.say.t === TYPING || now.say.t === QUIET) return says.write(now.key, this.p, now.say.t === TYPING);
      this.#log(now.say);
      const text = String(now.say.t).slice(0, CHAT.text);
      if (hasNg(text) || missed(now.say.n)) return;
      says.say(now.key, this.p, text);
      if (me && near2(this.p, me) < 9) audio.fx('say');
    }
  }
  #do({ k, i, f, n }) {
    const { p } = this;
    if (k === 'cheers') return onCheers(p, i);
    p.play(k, i, f);
    world.stalls.greet(p.x, p.z, k);
    if (k === 'drink') onDrink(this.info.key, p, i);
    if (k === 'jump') snowfall.jump(this.info.key, p, timeOf(n));
    if (k === 'toy' && isToy(i)) onToy(this.info.key, p, i, timeOf(n));
  }
  // 届いたしぐさで思わぬことが起きても、その人のしぐさをやめるだけにして、画面全体は止めない
  step(dt) {
    try {
      this.update(dt);
    } catch (e) {
      console.warn('ほかの人の動きを取りやめました', e);
      this.queued = null;
      this.queue.length = 0;
      this.p.stopAct();
    }
  }
  #photo(sec) {
    if (!(sec > 0 && sec <= 10) || !me || near2(this.p, me) > 9) return;
    says.count(this.info.key, this.p, sec);
    audio.fx('count');
  }
  update(dt) {
    const { p, queue } = this;
    if (this.late && performance.now() - this.late > 600) this.settle();
    // 通信がとぎれて道すじがたまりすぎたら、終わりのほうだけを歩く
    if (queue.length > 50) p.place(...queue.splice(0, queue.length - 18).slice(-2));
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
    const r = Math.hypot(x, z) || 1;
    const k = Math.max(1, TRUNK.r / r);
    p.place(x * k, z * k);
    if (this.queued && !queue.length && !this.late) {
      const act = this.queued;
      this.queued = null;
      this.#do(act);
    }
    // 生存報告(1分ごと)も来なくなった人は、スマホを閉じるなどして止まっているので、寝ていることにする
    const silent = net.online && !settling() && performance.now() - this.info.heard > SILENT;
    p.asleep = (this.nap || silent) && !queue.length && !this.late;
    p.update(dt, camera, sparks);
  }
}

const wantAdmin = new URLSearchParams(location.search).has('admin');
function wireNet() {
  net.onEnter = (p) => {
    others.set(p.key, new Remote(p));
    board.set(p.key, p.name, p.cnt);
    showRoom();
    refreshTree();
    arrived(p);
  };
  net.onChange = (now, old) => {
    others.get(now.key)?.change(now, old);
    if (now.cnt !== old.cnt) board.set(now.key, now.name, now.cnt);
    if (JSON.stringify(now.tree) !== JSON.stringify(old.tree)) refreshTree();
    if (now.ask && now.ask.to === net.uid && now.ask.t !== old.ask?.t && me) trader.invited(now);
  };
  net.onExit = (p) => {
    const r = others.get(p.key);
    if (r) {
      sparks.emit(r.p.x, 0.6, r.p.z, { n: 26, color: '#cfe6ff', speed: 0.8, spread: 0.6, life: 1.2 });
      says.drop(p.key);
      r.p.dispose();
      others.delete(p.key);
    }
    board.remove(p.key);
    showRoom();
    if (me && Object.keys(p.tree || {}).length) audio.fx('vanish');
    refreshTree();
  };
  net.onTree = refreshTree;
  net.onSnow = snowGrew;
  net.onOnline = showRoom;
  net.onAdmin = () => hud && (hud.admin.hidden = !net.admin && !wantAdmin);
  net.onLost = (e) => {
    toTitle();
    if (e.message === 'banned') toast({ title: t('banned'), ms: 12000 });
    else toast({ title: t(e.message === 'moved' ? 'moved' : 'lost'), text: t('lostText'), ms: 7000 });
    console.warn(e);
  };
}

// ---------- はじめの画面 ----------
let screen = null;
function show(el) {
  screen?.remove();
  screen = el && mount(el);
}
function changeLang(l) {
  const typed = screen?.querySelector('#name')?.value;
  setLang(l);
  world.redrawSigns();
  titleScreen(typed);
}
// タイトル画面の右下
const credit = () => h('p', { class: 'credit' }, h('b', {}, `v${VERSION}`), 'Produced by ぺんぐいん(Penpen)');
function titleScreen(typed) {
  mode = 'title';
  if (!me) demoTree();
  const logo = h('div', { class: 'logo' }, h('p', {}, t('logoSub')), h('h1', {}, t('logo').map((w) => (w === ' ' ? w : h('span', {}, w)))),
    h('div', { class: 'langs', role: 'group', 'aria-label': t('language') }, LANGS.map(([l, name]) => h('button', { lang: l, 'aria-pressed': String(l === lang), onclick: () => l !== lang && changeLang(l) }, name))));
  if (broken) return void show(h('div', { class: 'title' }, logo, brokenCard(), credit()));
  if (state) {
    const go = h('button', { class: 'btn', onclick: () => enter(go, warn) }, t('resume'));
    const warn = h('p', { class: 'hint warn', hidden: true, role: 'alert' });
    show(h('div', { class: 'title' }, logo, h('div', { class: 'card' },
      h('div', {}, h('h2', {}, t('welcomeBack', state.name)), h('p', { class: 'hint' }, t('progress', nameOf(SPECIES[state.sp]), state.got.length, TOTAL, state.coins))),
      warn, h('div', { class: 'row' }, go, h('button', { class: 'btn sub', onclick: () => restart() }, t('restart')))), credit()));
    return;
  }
  nameScreen(logo, typed);
}
// 保存データに合わないところがあったとき。なおすか、はじめからにするまで、市場には入れない
function brokenCard() {
  const { fixed, faults, raw } = broken;
  const done = (s) => {
    try {
      localStorage.setItem(SAVE_OLD, raw);
      localStorage.removeItem(SAVE);
    } catch {}
    broken = null;
    state = s;
    if (s) save();
    titleScreen();
  };
  return h('div', { class: 'card' }, h('div', { role: 'alert' }, h('h2', {}, t('saveBad')),
    h('p', {}, fixed ? t('saveBadText', faults.map((k) => t('saveParts')[k])) : t('saveLost'))),
    fixed && h('p', { class: 'hint' }, t('saveFixText')),
    h('div', { class: 'row' }, fixed && h('button', { class: 'btn', onclick: () => done(fixed) }, t('saveFix')), h('button', { class: `btn ${fixed ? 'sub' : ''}`, onclick: () => (fixed ? restart(fixed, done) : done(null)) }, t('restart'))));
}
function restart(old = state, done) {
  sheet({ title: t('restartAsk') }, h('p', {}, t('restartText', old.name, old.got.length, old.coins)),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => {
      closeSheet();
      if (done) return done(null);
      localStorage.removeItem(SAVE);
      state = null;
      titleScreen();
    } }, t('restartDo')), h('button', { class: 'btn sub', onclick: closeSheet }, t('cancel'))));
}
function nameScreen(logo, typed = '') {
  const input = h('input', { type: 'text', id: 'name', maxLength: MAX_NAME, value: typed, placeholder: t('namePlaceholder'), autocomplete: 'off', enterKeyHint: 'next' });
  const go = h('button', { class: 'btn', type: 'submit', disabled: !typed.trim() }, t('nameGo'));
  const warn = h('p', { class: 'hint warn', hidden: true, role: 'alert' }, t('nameNg'));
  input.addEventListener('input', () => {
    go.disabled = !input.value.trim();
    warn.hidden = true;
  });
  show(h('div', { class: 'title' }, logo, h('form', { class: 'card', onsubmit: (e) => {
    e.preventDefault();
    const name = cleanName(input.value);
    if (!name) return;
    if (hasNg(name)) {
      warn.hidden = false;
      return;
    }
    input.blur();
    audio.start();
    pickScreen(name);
  } }, h('h2', {}, h('label', { htmlFor: 'name' }, t('nameAsk'))), input, warn, go), credit()));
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
    label.textContent = nameOf(SPECIES[sp]);
    en.textContent = lang === 'en' ? SPECIES[sp].de : SPECIES[sp].en;
    if (!first) {
      sparks.emit(SPAWN.x, 0.7, SPAWN.z + 0.4, { n: 30, speed: 1.2, spread: 0.5 });
      audio.fx('tap');
    }
  };
  showPenguin(true);
  const go = h('button', { class: 'btn', onclick: () => {
    state = fresh(name, sp);
    enter(go, warn);
  } }, t('enter'));
  show(h('div', { class: 'title pick' }, h('div', { class: 'card' }, h('div', {}, label, en),
    h('div', { class: 'row' }, h('button', { class: 'btn sub', onclick: () => {
      sp = (sp + 1 + Math.floor(Math.random() * (SPECIES.length - 1))) % SPECIES.length;
      showPenguin();
    } }, t('reroll')), go),
    h('p', { class: 'hint' }, t('designLocked')), warn)));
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
  button.textContent = t('entering');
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
    warn.textContent = e.banned ? t('banned') : e.full ? t('full', MAX_PLAYERS) : t('noServer');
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
  Object.assign(gate, { inside: false, armed: true });
  setGateLimit(GATE.out);
  mode = 'play';
  napping = false;
  touched = performance.now();
  if (document.hidden) doze(true); // 入っているとちゅうで画面を閉じた人
  buildHud();
  board.set('me', state.name, state.got.length);
  ornaments.clear();
  joined = performance.now();
  peak = 0;
  refreshTree();
  trader.resume();
  audio.toll();
  const { first } = state;
  delete state.first;
  save();
  toast({ title: t('hello'), text: t('helloText'), ms: 6000 });
  if (weather.on) setTimeout(() => me && weather.on && free() && toast({ title: t('snowNow'), text: t('snowStartText'), ms: 6000 }), 9000);
  // 店の紙をひらいているときや遊んでいるときは、終わるまで待ってから知らせる
  const gift = () => me && (free() ? toast({ img: icons[first], title: t('startGift', nameOf(ITEM[first])), text: noteOf(ITEM[first]), ms: 5000 }) : setTimeout(gift, 1500));
  if (first) setTimeout(gift, 3500);
  if (coarse.matches && !state.tips) setTimeout(() => {
    if (!me || !free()) return;
    state.tips = 1;
    save();
    toast({ title: t('jumpTip'), text: t('jumpTipText'), ms: 7000 });
  }, 10_000);
}

function toTitle() {
  trader.stop();
  closeSheet();
  letGo();
  drinks.clear();
  band.clear();
  snowfall.clear();
  buddy = mate = null;
  if (game) endGame(false);
  if (photo) endPhoto();
  if (fest) leaveFest();
  chat?.close();
  says.clear();
  talks.clear();
  leaveTree();
  ornaments.clear();
  guide = null;
  party = 0;
  waiting = swirl = null;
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
  const coinPill = h('div', { class: 'pill', 'aria-label': t('money') }, h('span', { class: 'coin' }, 'L'), coin);
  const snd = h('button', { class: 'tool', 'aria-label': t('sound'), onclick: () => snd.replaceChildren(icon(audio.toggle() ? 'sound' : 'mute')) }, icon(audio.on ? 'sound' : 'mute'));
  const stalls = h('button', { class: 'pill market', onclick: marketSheet }, icon('stall'), h('span', {}, h('b', {}, t('market')), h('small', {}, `${t('marketNext')} `, until())));
  const act = h('button', { class: 'btn act', hidden: true, onclick: interact });
  const swap = h('button', { class: 'btn sub swapbtn', hidden: true, onclick: () => buddy && trader.ask(buddy.info) });
  const cheers = h('button', { class: 'btn swapbtn cheersbtn', hidden: true, onclick: raise });
  poses = emoteIcons(state.sp);
  const panel = emotePanel(() => fold(true), true);
  const fold = (shut) => {
    panel.el.hidden = shut;
    toggle.setAttribute('aria-expanded', String(!shut));
  };
  const toggle = h('button', { class: 'emo', 'aria-label': t('emoteOpen'), 'aria-expanded': 'false', 'aria-controls': 'emotes', onclick: () => {
    panel.draw();
    fold(!panel.el.hidden);
  } }, h('img', { src: poses.wave, alt: '' }));
  const admin = h('button', { class: 'tool', hidden: !(net.mode === 'online' && (net.admin || wantAdmin)), 'aria-label': t('adminMenu'), onclick: () => adminSheet(net) }, icon('shield'));
  const el = h('div', { class: 'hud' },
    h('div', { class: 'top' },
      h('div', { class: 'stat' }, coinPill, h('button', { class: 'pill', onclick: () => bagSheet(), 'aria-label': t('openBag') }, icon('bag'), h('span', {}, got, h('small', {}, `/${TOTAL}`)), h('kbd', {}, 'B'))),
      h('div', { class: 'tools' }, admin, snd, h('button', { class: 'tool', 'aria-label': t('leave'), onclick: () => leaveSheet() }, icon('exit')))),
    h('div', { class: 'info' }, stalls, h('p', { class: 'room' }), h('p', { class: 'lucky' })),
    !coarse.matches && h('p', { class: 'keys' }, t('keys').split(/・| · /).map((x) => h('span', {}, x))),
    h('div', { class: 'stick idle' }, h('i')), panel.el, toggle, swap, cheers, act);
  hud = { el: mount(el), coin, got, coinPill, act, swap, cheers, admin, room: el.querySelector('.room'), lucky: el.querySelector('.lucky'), stick: el.querySelector('.stick') };
  hud.el.querySelector('.stat svg').style.cssText = 'width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2';
  drawStick();
  showRoom();
}
// エモートの一覧。手に持っているグッズで「かかげる」と「あそぶ」が変わる。
// all=true は遊んでいるときの一覧で、おしゃべりとカメラもここからひらく。写真モードのポーズえらびでは false
let poses = {};
function emotePanel(onpick, all) {
  const el = h('div', { class: 'emotes', id: all ? 'emotes' : 'poses', hidden: true });
  const cell = (img, label, key, f, dim) => h('button', { class: dim ? 'dim' : '', onclick: () => {
    onpick();
    f();
  } }, typeof img === 'string' ? h('img', { src: img, alt: '' }) : h('i', {}, img), h('span', {}, label), h('kbd', {}, key));
  const draw = () => {
    const id = state.eq.d;
    const toy = id && (TOYS[id] || (edible(id) && { food: ITEM[id].use }));
    el.replaceChildren(...EMOTES.map((k, i) => cell(poses[k], t('emotes')[i], i + 1, () => emote(k))),
      ...[(all || id) && cell(poses.lift, t('liftUp'), 5, liftUp, !id),
        (all || toy) && cell(icons[toy ? id : 'pfeife'], toy ? (toy.food ? t(toy.food) : t('toyVerbs')[toy.verb]) : t('toy'), 6, playToy, !toy),
        all && cell(icon('chat'), t('chat'), 'Enter', openChat),
        all && cell(icon('camera'), t('camera'), 'C', startPhoto)].filter(Boolean));
  };
  return { el, draw };
}
function showRoom() {
  if (hud) hud.room.textContent = net.mode === 'online' && !net.online ? t('reconnecting') : net.mode === 'solo' ? t('solo') : t('room', others.size + 1, MAX_PLAYERS);
}
function addCoins(n) {
  state.coins = clamp(state.coins + n, 0, MAX_COINS);
  save();
  if (!hud) return;
  hud.coin.textContent = state.coins;
  hud.coinPill.classList.remove('bump');
  void hud.coinPill.offsetWidth;
  hud.coinPill.classList.add('bump');
}
function leaveSheet(onstay) {
  let gone = false;
  sheet({ title: t('leaveAsk'), onclose: () => gone || onstay?.() }, h('p', {}, t('leaveText')),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => {
      gone = true;
      closeSheet();
      const done = net.leave();
      toTitle();
      await done;
    } }, t('leave')), h('button', { class: 'btn sub', onclick: closeSheet }, t('stay'))));
}

// ---------- グッズ ----------
// しぐさには、した時刻(サーバーの時計)を番号として付ける。みんなでジャンプと合奏は、これで息を合わせる
let actN = 0;
const stamp = () => (actN = Math.max(actN + 1, Math.round(serverNow())));
const timeOf = (n) => (Math.abs(serverNow() - n) < 20_000 ? n : serverNow());
// face: 向く方角。書かなければ、いま向いているほうのまま
function perform(k, i = '', face = me.facing) {
  const f = +Math.atan2(Math.sin(face), Math.cos(face)).toFixed(2);
  me.play(k, i, f);
  net.push({ act: { k, i, f, n: stamp() } });
  world.stalls.greet(me.x, me.z, k); // 近くの店員さんが、しぐさを返す
  if (k === 'drink') onDrink('me', me, i);
  if (k === 'toy') onToy('me', me, i, actN);
}
function jump() {
  if (!me || !roaming() || sheetOpen() || (me.act?.kind === 'jump' && me.act.t < 0.6)) return;
  me.play('jump');
  net.push({ act: { k: 'jump', i: '', n: stamp() } });
  snowfall.jump('me', me, actN);
  world.stalls.greet(me.x, me.z, 'jump');
  audio.fx('jump');
}
const near2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function nearest(reach, test) {
  let best = null;
  for (const r of others.values()) {
    const d = near2(r.p, me);
    if (d < reach && (!test || test(r.p))) [best, reach] = [r, d];
  }
  return best;
}
const toward = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
// 近くのプレイヤーか店員さんの、いちばん近いほうを向く。だれもいないときと、写真をとるときは画面のほうへ
function emote(k, item = '') {
  if (!roaming() || !me) return;
  const r = nearest(4.5);
  const keeper = world.stalls.keeperNear(me.x, me.z, r ? near2(r.p, me) : 4.5);
  const to = mode === 'photo' ? null : keeper?.keeper || r?.p;
  if (k !== 'toy') audio.fx('tap');
  perform(k, item, to ? toward(me, to) : cam.yaw);
}
// 手に持っているグッズを、両手でかかげて見せる / おもちゃなら遊ぶ。持っていなければ、グッズ帳をひらく
function liftUp() {
  if (state.eq.d) emote('lift', state.eq.d);
  else if (mode === 'play') bagSheet(t('liftNeed'), DECO.find((i) => inHand(i.id) > 0)?.id);
}
function playToy() {
  const id = state.eq.d;
  if (isToy(id)) emote('toy', id);
  else if (id && edible(id)) use(id);
  else if (mode === 'play') bagSheet(t('toyNeed'), DECO.find((i) => isToy(i.id) && inHand(i.id) > 0)?.id);
}

// ---------- おしゃべり ----------
const talks = new Log();
let lastSay = -1e9;
function openChat() {
  if (mode !== 'play' || !me) return;
  if (!chat) {
    chat = chatBox({ log: talks, send: talk, touch: coarse.matches, typing: writing, onclose: () => (chat = null) });
    hud.el.append(chat.el);
  }
  chat.focus();
}
function writing(on) {
  if (!me) return;
  says.write('me', me, on);
  net.say(on ? TYPING : QUIET).catch(() => {});
}
// 送れたら null、送れないときはその理由
function talk(text) {
  if (!me) return null;
  if (performance.now() - lastSay < CHAT.wait * 1000) return t('chatWait');
  const stop = refuse(text);
  if (stop) return stop;
  lastSay = performance.now();
  says.say('me', me, text);
  const at = serverNow();
  talks.add({ uid: net.uid, name: state.name, text, at, mine: true }, at);
  audio.fx('say');
  net.say(text).catch((e) => {
    console.warn(e);
    talks.drop(net?.uid, at);
    toast({ title: t('chatFail'), text: t('retry') });
  });
  return null;
}

// ---------- 写真 ----------
let photoSaved; // 前に使ったときの、名前やタイマーの設定
function startPhoto() {
  if (mode !== 'play' || !me) return;
  chat?.close();
  clearToasts();
  mode = 'photo';
  hud.el.hidden = true;
  document.body.classList.add('shooting');
  const pose = emotePanel(() => (pose.el.hidden = true), false);
  photo = new Photo({ shoot, pose, touch: coarse.matches, close: endPhoto, sound: (n) => audio.fx(n), count: (sec) => net.push({ act: { k: 'photo', i: String(sec), n: stamp() } }) }, photoSaved);
  mount(photo.el);
}
function endPhoto() {
  photoSaved = photo.saved;
  closeSheet();
  photo.el.remove();
  photo = null;
  document.body.classList.remove('shooting');
  mode = 'play';
  if (hud) hud.el.hidden = false;
}
// 画面と同じ構図を、きめ細かく描きなおして写しとる
function shoot() {
  const keep = ratio;
  ratio = clamp(2200 / Math.max(W, H), 1, 3);
  resize();
  renderer.render(scene, camera);
  const cv = document.createElement('canvas');
  cv.width = canvas.width;
  cv.height = canvas.height;
  cv.getContext('2d').drawImage(canvas, 0, 0);
  ratio = keep;
  resize();
  renderer.render(scene, camera);
  return cv;
}

// ---------- みんなでジャンプ・合奏 ----------
let fallen = { n: 0, at: -1e9 }; // 前に知らせたときの羽数と時刻
const snowfall = new SnowFall(world.tree, scene, sparks, (who) => {
  if (!me) return;
  if (mode !== 'game') audio.fx('snowfall');
  if (!who.includes('me') || !free() || (who.length <= fallen.n && clock - fallen.at < 40)) return;
  fallen = { n: who.length, at: clock };
  // 落ちる雪を先に見せてから
  setTimeout(() => me && free() && toast({ title: t('jumpAll', who.length), ms: 3000 }), 1900);
});
const band = new Band(scene, audio, {
  onstart(b) {
    if (!me || !free() || near2(b, me) > 9) return;
    if (b.members.has('me')) toast({ title: `♪ ${nameOf(b.song)}`, text: t('bandText', t('roles')[b.members.get('me').role]), ms: 5000 });
    else inviteBand(b, t('bandNow', nameOf(b.song)));
  },
  onend(b) {
    sparks.emit(b.x, 1.3, b.z, { n: 40, speed: 1.5, up: 1.2, life: 1.2, size: 0.13, spread: 1.2 });
    if (me && mode !== 'game' && near2(b, me) < 9) audio.fx('win');
  },
  onrole(b, m) {
    if (m.p === me && free()) toast({ title: t('bandRole', t('roles')[m.role]), ms: 2600 });
  },
});
function onToy(key, p, item, at) {
  const hush = me && mode !== 'game' ? audio.toy(TOYS[item].sound, key === 'me' ? 1 : 0.8 * (1 - near2(p, me) / 9)) : null;
  if (!PARTS[item]) return;
  band.play(key, p, item, at, serverNow(), hush);
  if (key !== 'me' && !band.of(key)) inviteBand(p, t('bandAsk'));
}
// 近くで演奏が始まった。楽器を持っていれば、いっしょに鳴らすのをすすめる
let invited = -1e9;
function inviteBand(where, title) {
  if (!me || !free() || trader.active || clock - invited < 25 || near2(where, me) > 3.6 || me.speed > 0.1) return;
  const mine = PARTS[state.eq.d] ? state.eq.d : Object.keys(PARTS).find((id) => inHand(id) > 0);
  if (!mine) return;
  invited = clock;
  toast({ img: icons[mine], title, text: t('bandWith', nameOf(ITEM[mine])), button: t('bandJoin'), onclick: () => emote('toy', mine), ms: 2500 });
}

// ---------- 乾杯 ----------
// 飲みものを手に持った人どうしが近づくと「乾杯」のボタンが出る。だれかが押すと、近くの全員で乾杯。
// 近くで数秒のうちに飲みはじめたときも、乾杯になる。乾杯すると、持っている飲みものを1杯のむ。
// しぐさも持っている物も全員に届いているので、判定は各自の画面でおこない、追加の通信はしない。
const CHEERS_WAIT = 7;
const CHEERS_REACH = 2.8;
const drinks = new Map();
const clinks = [];
let buddy = null; // いま交換をさそえる、いちばん近い人
let mate = null; // いま乾杯できる、いちばん近い人
const cupOf = (p) => (ITEM[p.eq.d]?.use === 'drink' ? p.eq.d : null); // 手に持っている飲みもの
function prosit(group) {
  const c = { x: 0, z: 0 };
  for (const { p } of group) {
    c.x += p.x / group.length;
    c.z += p.z / group.length;
  }
  for (const { p, item } of group) p.play('cheers', item, group.length > 1 ? toward(p, c) : p.facing);
  if (mode !== 'game') clinks.push({ t: 0, ...c });
}
function onDrink(key, p, item) {
  for (const [k, d] of drinks) if (clock - d.at > CHEERS_WAIT || !d.p.root.parent) drinks.delete(k);
  drinks.set(key, { at: clock, p, item });
  const group = [...drinks.values()].filter((d) => near2(d.p, p) < CHEERS_REACH);
  if (group.length > 1) prosit(group);
}
// p が乾杯のボタンを押した。歩いている人や、もう乾杯している人は入れない
function onCheers(p, cup = cupOf(p)) {
  if (!cup || p.act?.kind === 'cheers') return;
  const able = me && inHand(cupOf(me)) > 0 && roaming() && !sheetOpen() && !trader.active; // 買いもの中などに、かってに飲んでしまわないように
  const with_ = [able && me, ...[...others.values()].map((r) => r.p)].filter((q) => q && q !== p && cupOf(q) && !q.asleep && near2(q, p) < CHEERS_REACH && q.speed < 0.3 && q.act?.kind !== 'cheers');
  prosit([{ p, item: cup }, ...with_.map((q) => ({ p: q, item: cupOf(q) }))]);
  if (p === me || with_.includes(me)) sip();
}
// 乾杯で、手に持っている飲みものを1杯のむ
function sip() {
  const id = cupOf(me);
  takeOne(id);
  setTimeout(() => me && toast({ img: icons[id], title: t('cheersDone', nameOf(ITEM[id]), inHand(id)), ms: 3000 }), 1300);
  setTimeout(() => me && putAway(id), 2500); // 最後の1杯。みんなの画面で乾杯が始まってから、手をあける
}
function raise() {
  if (!mate || mode !== 'play' || sheetOpen() || !inHand(cupOf(me))) return;
  net.push({ act: { k: 'cheers', i: cupOf(me), f: +toward(me, mate.p).toFixed(2), n: stamp() } });
  world.stalls.greet(me.x, me.z, 'cheers');
  onCheers(me);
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

// ---------- ツリーの飾りと成長 ----------
// 飾りは、いま入室している人の席にぶら下がっている。人の出入りや飾りつけのたびに、ここで全員分を集めなおす
const hungOf = (id) => Object.values(net?.tree || {}).filter((o) => o.i === id).length;
const inHand = (id) => Math.max(0, (state.have[id] || 0) - hungOf(id)); // 飾っている分をのぞいた数
let joined = 0; // 入室した時刻
let peak = 0; // 入室してから、いちばん高かったツリー(メートル)
const treeNow = () => treeHeight(ornaments.cards.length);
const treeLine = () => t('treeSize', treeNow().toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), ornaments.cards.length);
function refreshTree() {
  if (!me) return;
  const list = [];
  const add = (uid, name, slot, mine, tree) => {
    for (const [k, o] of Object.entries(tree || {})) {
      if (o && ITEM[o.i] && !edible(o.i)) list.push({ key: `${uid}.${k}`, k, slot, uid, name, item: o.i, spot: o.p, text: String(o.t || '').slice(0, TREE.text), color: o.c, at: o.at || 0, mine });
    }
  };
  add(net.uid, state.name, null, true, net.tree);
  for (const { info } of others.values()) add(info.uid, info.name, info.slot, false, info.tree);
  const had = ornaments.picked;
  ornaments.set(list);
  // 入室した直後は、ほかの人の飾りが順に届く。そのあいだは、のびる動きやお祝いを出さない
  const early = performance.now() - joined < 2500;
  world.tree.set({ n: list.length, spots: ornaments.cards.map((c) => SPOTS[c.at3]), now: early });
  grow(early);
  showTree();
  if (mode !== 'tree' && fest?.from !== 'tree') return;
  if (had && !ornaments.picked) focusCard(null, true);
  else if (gaze?.card && !ornaments.cards.some((c) => c.key === gaze.card.key)) showBubble(null, true);
  if (bar?.count) treeBar();
}
// はじめの画面の見本のツリー。入室すると、いまの本当のツリーに変わる
function demoTree() {
  const rnd = seeded(77);
  const spots = SPOTS.map((_, i) => [rnd(), i]).sort((a, b) => a[0] - b[0]).slice(0, 110);
  world.tree.set({ h: UNIT, now: true });
  ornaments.set(spots.map(([, spot], i) => ({ key: `demo${i}`, item: DECO[Math.floor(rnd() * DECO.length)].id, spot, text: '', color: Math.floor(rnd() * 6), at: i })), true);
  board.setGoal('');
}
// 飾りがふえて、ツリーが1メートル大きくなるたびにお祝い。TREE.gifts の高さでは、飾りつけた人に記念品
const giving = new Set();
function grow(early) {
  const m = treeNow();
  const mark = Math.floor(m + 1e-6);
  if (!early && mark >= TREE.party && mark > Math.floor(peak + 1e-6)) {
    if (TREE.fire.includes(mark)) waiting = { mark, at: clock }; // 花火つき。見られるときになったら始める
    else {
      swirl = { t: 0 };
      audio.fx('grow');
      toast({ title: t('grew', mark), ms: 4200 });
    }
  }
  peak = Math.max(peak, m);
  if (!Object.keys(net.tree).length) return;
  TREE.gifts.filter(([h, id]) => m >= h && !state.marks?.includes(id) && !giving.has(id)).forEach(([h, id], i) => {
    giving.add(id);
    setTimeout(() => {
      giving.delete(id);
      if (!me) return;
      (state.marks ||= []).push(id);
      save();
      award(id);
    }, 5000 + i * 3500);
  });
}
// 花火。だれが何をしていても全員の画面が切りかわる(歩いているとき、しぐさ、ツリーの飾りつけも)。
// 遊び・買いもの・交換・グッズ帳・書きかけのおしゃべりのあいだは待って、手があいたら始める。
// カメラモードでは画面を切りかえず、空にだけ上がる(花火の写真がとれる)
let waiting = null; // これから見せるお祝い { mark, at }
const drafting = () => !!chat?.el.querySelector('input').value;
const canWatch = () => mode === 'tree' || mode === 'board' || mode === 'stars' || (free() && !trader.active && !drafting());
function updateShow() {
  if (!waiting) return;
  if (clock - waiting.at > 180) return void (waiting = null);
  if (!canWatch() && mode !== 'photo') return;
  const { mark } = waiting;
  waiting = null;
  swirl = { t: 0, big: true };
  if (mode !== 'photo') startFest();
  audio.fx('grow');
  toast({ title: t('grew', mark), ms: 5000 });
}
// 花火を見る画面。ツリーをながめるときと同じで、下の「もどる」で終わる。画面をさわっても終わらない
let fest = null; // { t, rest, from: もとの画面, yaw: 見ている向き }
function startFest() {
  if (fest) return void (fest.rest = 0);
  fest = { t: 0, rest: 0, from: mode, yaw: Math.atan2(camera.position.x, camera.position.z) };
  letGo();
  hideSheet(true); // 飾りつけの紙は、書きかけのまま取っておく
  hud.el.hidden = true;
  mode = 'stars';
  modeBar(h('button', { class: 'btn sub quiet', onclick: endFest }, t('back')));
  bar.hidden = true; // 始まった瞬間のタップで、まちがえて戻らないように、少しおくれて出す
  document.body.classList.add('starshow');
}
function leaveFest() {
  mode = fest.from;
  fest = null;
  document.body.classList.remove('starshow');
  hideSheet(false);
  bar?.remove();
  bar = null;
}
function endFest() {
  leaveFest();
  if (mode === 'tree') drawTreeBar();
  else if (mode === 'board') boardBar();
  else hud.el.hidden = false;
}
function updateFest(dt) {
  fest.t += dt;
  if (fest.t > 1.4) bar.hidden = false;
  if (swirl || party > 0) fest.rest = 0;
  else if ((fest.rest += dt) > 2.4) endFest();
}
// 掲示板と、ツリーを見ているときの上の札
function showTree() {
  if (!me) return;
  board.setGoal(treeLine());
  goalBox?.replaceChildren(h('b', {}, treeLine()), h('span', {}, `${t('moodNow')}: ${nameOf(moodAt(serverNow()).b)}`));
}
let goalBox = null;
// 大きくなったとき、光がらせんを描いてツリーをのぼり、星に届く
let swirl = null;
function updateSwirl(dt) {
  if (!swirl) return;
  const T = swirl.big ? 3.2 : 1.9;
  const from = swirl.t / T;
  swirl.t += dt;
  for (let i = 0; i < 6; i++) {
    const k = from + ((swirl.t / T - from) * i) / 6;
    if (k > 1) break;
    const y = 0.7 + k * (SIZE.h - 0.6);
    const q = treeRadius(y) + 0.75;
    for (const s of [0, Math.PI]) sparks.emit(Math.sin(k * 15 + s) * q, y, Math.cos(k * 15 + s) * q, { n: 2, color: COLORS[Math.floor(k * 11 + s) % 6], speed: 0.35, up: 0.1, life: 1.5, size: 0.2, gravity: 0.15, spread: 0.15 });
  }
  if (swirl.t < T) return;
  const { x, y, z } = world.tree.starAt;
  world.tree.flash(swirl.big ? 2.4 : 1);
  sparks.emit(x, y, z, { n: swirl.big ? 160 : 50, speed: swirl.big ? 4 : 2.2, up: 0.4, life: 1.8, size: 0.26, gravity: 1.2 });
  audio.fx(swirl.big ? 'all' : 'get');
  if (swirl.big) party = 12;
  swirl = null;
}

// ---------- サンタ、出店の入れかわり、にぎわいの店 ----------
santa.onCome = () => {
  if (!me) return;
  audio.fx('sleigh');
  toast({ img: icons.schlitten, title: t('santaCome'), text: t('santaText'), ms: 5000 });
};
santa.onOpen = (n, i) => {
  state.santa = { n, o: [...(state.santa?.n === n ? state.santa.o : []), i] };
  save();
  if (!i) return award(drawGift(state.got));
  const c = SANTA.coins[0] + Math.floor(Math.random() * (SANTA.coins[1] - SANTA.coins[0] + 1));
  addCoins(c);
  audio.fx('buy');
  toast({ img: icons.sack, title: t('santaCoins', c) });
};
let lucky = null;
let market = null; // いまの出店 { round, ids, stock, left }
let mood = null;
let weather = weatherAt(Date.now()); // いまの天気 { id, on, fall, cover }
let openStall = null; // 紙をひらいている店
const isLucky = (id) => lucky?.id === id;
const isPlay = (id) => STALL[id].kind === 'play';
const priceOf = (it) => (isLucky(it.shop) ? drawPrice(it.price) : it.price);
const feeOf = (id) => (isLucky(id) && !isPlay(id) ? drawPrice(LUCK[id].fee) : (GAMES[id] || LUCK[id]).fee);
const luckyKind = (id) => t(isPlay(id) ? 'luckyTwice' : 'luckyHalf');
const luckyLine = (id) => isLucky(id) && h('p', { class: 'busy' }, t(isPlay(id) ? 'luckyTwiceNow' : 'luckyHalfNow'));
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const until = () => h('span', { class: 'until' }, mmss(market?.left || 0)); // 入れかえまでの時間。毎秒書きかわる
const free = () => mode === 'play' && !sheetOpen();
let second = -1;
let prepareT = 0;
function updateEvents(dt) {
  const now = serverNow();
  const old = market;
  market = marketAt(now);
  if (old?.round !== market.round) {
    world.stalls.set(market, !old);
    if (old && me) {
      const fresh = STALLS.filter((s) => market.ids.includes(s.id) && !old.ids.includes(s.id)).sort((a, b) => 'plfg'.indexOf(a.kind[0]) - 'plfg'.indexOf(b.kind[0]));
      audio.fx('market');
      if (mode !== 'game') toast({ title: t('marketNew'), text: fresh.length ? t('marketNewText', fresh.slice(0, 3).map(nameOf)) : '', ms: 5000 });
    }
  }
  // つぎの店は、入れかえの1分前から少しずつ作っておく
  if (market.left < 60 && !world.stalls.busy && (prepareT -= dt) < 0) {
    prepareT = 3;
    world.stalls.prepare(plan(market.round + 1));
  }
  const before = lucky?.id;
  lucky = luckyAt(now);
  beacon.update(dt, world.stalls.slotOf(lucky.id)?.p);
  santa.update(dt, now, free() ? me : null, state?.santa);
  const wasMood = mood;
  mood = moodAt(now).b;
  if (wasMood && wasMood !== mood) {
    showTree();
    if (me && (free() || (mode === 'tree' && !placing))) {
      audio.fx('mood');
      toast({ title: t('moodTo', nameOf(mood)), ms: 4500 });
    }
  }
  const wasSnow = weather.on;
  weather = weatherAt(now);
  // 雪がやむと、そり屋は帰る
  const cartShut = !weather.on && openStall === CART.id && sheetOpen();
  if (cartShut) closeSheet();
  if (me && wasSnow !== weather.on && mode !== 'game') {
    audio.fx(weather.on ? 'snow' : 'mood');
    if (cartShut) toast({ title: t('cartGone'), ms: 5000 });
    else if (free() || mode === 'tree') toast({ title: t(weather.on ? 'snowStart' : 'snowEnd'), text: weather.on && t('snowStartText'), ms: 5000 });
  }
  if (!hud) return;
  if (Math.floor(now / 1000) !== second) {
    second = Math.floor(now / 1000);
    talks.prune(now);
    hourBell(new Date(now));
    if (me && free() && !chat && !me.act && !trader.active && performance.now() - joined > 6000) keepsake();
    for (const e of document.querySelectorAll('.until')) e.textContent = mmss(market.left);
    hud.lucky.textContent = `${t('luckyNow', nameOf(STALL[lucky.id]), luckyKind(lucky.id))} ${mmss(lucky.left)}`;
  }
  if (before && before !== lucky.id && old?.round === market.round && free()) toast({ title: t('luckyNow', nameOf(STALL[lucky.id]), luckyKind(lucky.id)), ms: 4000 });
}
// ---------- みんなの雪だるま ----------
// 雪が積もっているあいだ、雪玉を1つずつのせて、広場のみんなで育てる。何個のったかは net.js が全員にそろえる
function addSnow() {
  if (me.act?.kind === 'roll' && me.act.t < 1.35) return;
  const { id } = weather;
  perform('roll', '', toward(me, world.snowday.man.spot));
  setTimeout(() => {
    if (!me) return;
    if (state.snow?.id !== id) state.snow = { id }; // 手伝ったしるし。完成すると、お礼がもらえる
    save();
    net.addSnow(id).catch((e) => {
      console.warn(e);
      toast({ title: t('addSnowFail'), text: t('retry') });
    });
  }, ROLL_AT * 1000);
}
const snowN = () => (net?.snow.id === weather.id ? net.snow.n : 0); // いまの雪だるまに、のっている雪の数
let heap = { id: -1, n: 0 }; // 前に届いた雪の数
function snowGrew() {
  const old = heap;
  heap = net.snow;
  if (!me) return;
  if (spot?.kind === 'snowman') spot = null; // ボタンの数を書きなおす
  if (heap.n <= (heap.id === old.id ? old.n : 0) || performance.now() - joined < 2500) return; // 入室したときに届いた分は、お祝いしない
  const { man } = world.snowday;
  if (mode !== 'game' && near2(me, man.spot) < 7) audio.fx('pat');
  if (heap.n < SNOWMAN.need) return;
  sparks.emit(man.spot.x, 1.4, man.spot.z, { n: 90, speed: 2.4, up: 1, life: 1.6, size: 0.2, spread: 1 });
  sparks.emit(man.spot.x, 1.4, man.spot.z, { n: 50, color: '#bfe4ff', speed: 1.8, up: 1.2, life: 1.8, size: 0.24, spread: 1.2 });
  if (mode === 'game') return;
  audio.fx('all');
  toast({ title: t('manDone'), ms: 5000 });
}
// 記念の品。手があいているときに、1つずつわたす
function keepsake() {
  const { count, item } = HONOR;
  if (state.got.length >= count && !state.marks?.includes(item)) {
    (state.marks ||= []).push(item);
    const first = obtain(item);
    audio.fx('all');
    sheet({ title: t('honorTitle', count), onclose: () => me && celebrate(item, first) }, h('img', { class: 'keepsake', src: icons[item], alt: '' }), h('p', { class: 'center' }, t('honorText')),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: closeSheet }, t('honorTake'))));
    return;
  }
  if (net.snow.n < SNOWMAN.need || state.snow?.id !== net.snow.id || state.snow.got) return;
  state.snow.got = true;
  const left = SNOWMAN_ITEMS.filter((id) => !state.got.includes(id));
  const pool = left.length ? left : SNOWMAN_ITEMS;
  award(pool[Math.floor(Math.random() * pool.length)]);
  toast({ title: t('manThanks'), ms: 3500 });
}
// 時報。毎時0分(その端末の時計の地域で)に、教会の鐘が時刻の数だけ鳴る。出店の入れかえの音と重ならないよう、少しあとから
let hour = null;
function hourBell(d) {
  const h24 = d.getHours();
  const rings = hour !== null && hour !== h24 && d.getMinutes() === 0;
  hour = h24;
  if (rings) setTimeout(() => {
    if (!me) return;
    audio.toll(h24 % 12 || 12);
    if (mode !== 'game') toast({ title: t('hourBell', d.toLocaleTimeString(lang, { hour: 'numeric' })), ms: 4000 });
  }, 2500);
}
// だれかが市場に来た。鐘が1回鳴る。入室したときにもういた人と、すぐにつなぎなおした人は知らせない
const came = new Map(); // uid → 知らせた時刻
let rang = -9;
function arrived(p) {
  if (!me || performance.now() - joined < 3000) return;
  const again = clock - (came.get(p.uid) ?? -999) < 90;
  came.set(p.uid, clock);
  if (again) return;
  if (clock - rang > 2) audio.toll();
  rang = clock;
  if (mode !== 'game') toast({ title: t('arrived', hasNg(p.name) ? t('someone') : p.name), ms: 3500 });
}
// 店が入れかわった。もうない店の紙をひらいていたら閉じる
world.stalls.onSwap = () => {
  if (!openStall || openStall === CART.id || market.ids.includes(openStall) || !sheetOpen()) return;
  const s = STALL[openStall];
  closeSheet();
  toast({ title: t('stallGone', nameOf(s)) });
};

// いまの出店の一覧。えらぶと、店まで光が道案内をする
function marketSheet() {
  if (mode !== 'play') return;
  const kinds = t('kinds');
  const list = [...(weather.on ? [CART] : []), ...['play', 'luck', 'food', 'goods'].flatMap((k) => STALLS.filter((s) => s.kind === k && market.ids.includes(s.id)))];
  sheet({ title: t('marketTitle') }, h('p', { class: 'next' }, `${t('marketNext')} `, h('b', {}, until())),
    h('div', { class: 'stalls' }, list.map((s) => h('button', { class: 'stall', onclick: () => guideTo(s.id) }, h('i', { style: { '--a': s.colors[0], '--b': s.colors[1] } }), h('span', {}, h('b', {}, nameOf(s)), h('small', {}, kinds[s.kind])), isLucky(s.id) && h('em', {}, luckyKind(s.id))))),
    h('p', { class: 'hint' }, t('marketInfo')),
    h('p', { class: 'hint' }, `${treeLine()} · ${t('moodNow')}: ${nameOf(mood)}`));
}
let guide = null; // 道案内 { x, z, t }
function guideTo(id) {
  closeSheet();
  const r = id === CART.id ? world.snowday.cart : world.stalls.slotOf(id);
  if (!r) return;
  guide = { x: r.spot.x, z: r.spot.z, t: 0 };
  // 門の外にいるときは、まず市場の中へ向く
  const [x, z] = me.z > 11.3 ? [0, 9] : [guide.x, guide.z];
  cam.yaw = Math.atan2(x - me.x, z - me.z) + Math.PI;
  look.at = clock;
}
function updateGuide(dt) {
  if (!guide || !me) return;
  guide.t += dt;
  const near = Math.hypot(guide.x - me.x, guide.z - me.z);
  if (guide.t > 16 || near < 1.6) return void (guide = null);
  // ツリーや店を通りぬけないよう、先に距離を合わせてから、円にそって回る
  const [a, r] = [Math.atan2(me.x, me.z), Math.hypot(me.x, me.z)];
  const turn = angleDiff(a, Math.atan2(guide.x, guide.z));
  const far = Math.hypot(guide.x, guide.z);
  for (const s of [0, 0.33, 0.66]) {
    const k = ((guide.t * 0.6 + s) % 1) ** 0.9;
    const q = r + (far - r) * Math.min(1, k * 2.5);
    const w = a + turn * Math.max(0, (k - 0.15) / 0.85);
    sparks.emit(Math.sin(w) * q, 0.35 + Math.sin(k * Math.PI) * 0.25, Math.cos(w) * q, { n: 1, speed: 0.12, up: 0.15, spread: 0.12, life: 0.9, size: 0.2, gravity: 0 });
  }
}

// ---------- 交換 ----------
const hasGoods = () => Object.values(state.have).reduce((a, n) => a + n, 0) > Object.keys(net.tree).length; // ツリーに飾っている分のほかに、なにか持っている
const canGive = (id) => (kept(id) ? 0 : Math.min((state.have[id] || 0) - (state.gift[id] || 0), inHand(id)));
const trader = new Trader({
  net: () => net,
  state: () => state,
  save,
  icons,
  canGive,
  busy: () => mode !== 'play' || sheetOpen() || !hasGoods(),
  swap(give, get, uid) {
    state.have[give] = Math.max(0, (state.have[give] || 0) - 1);
    putAway(give);
    const first = obtain(get);
    state.gift[get] = Math.min((state.gift[get] || 0) + 1, state.have[get]);
    const r = [...others.values()].find((o) => o.info.uid === uid);
    celebrate(get, first, r && toward(me, r.p));
  },
});
// グッズを手に入れたときは必ずここを通る。戻り値は「はじめてか」
function obtain(id) {
  const first = !state.got.includes(id);
  // もう持てないほどあるときは、売ったのと同じコインに変わる
  if (state.have[id] >= MAX_EACH) {
    const c = sellPrice(ITEM[id]);
    addCoins(c);
    setTimeout(() => me && toast({ img: icons[id], title: t('holdMax', MAX_EACH), text: t('holdMaxText', c), ms: 4500 }), 60);
    return first;
  }
  state.have[id] = (state.have[id] || 0) + 1;
  if (first) {
    state.got.push(id);
    hud.got.textContent = state.got.length;
    board.set('me', state.name, state.got.length);
    net.push({ cnt: state.got.length });
  }
  save();
  return first;
}
// 身につけている物が手もとになくなったら(飾った・わたした)、体からもはずす
function putAway(id) {
  const k = SLOT[ITEM[id].use];
  if (!k || state.eq[k] !== id || inHand(id) > 0) return;
  state.eq = { ...state.eq };
  delete state.eq[k];
  save();
  me.setEquip(state.eq);
  net.push({ eq: state.eq });
}
// 贈りもの。手がふさがっているときは、知らせるだけにする
function award(id) {
  const first = obtain(id);
  if (mode === 'play' && !sheetOpen() && !trader.active) return celebrate(id, first);
  audio.fx('get');
  toast({ img: icons[id], title: t('gotIt', nameOf(ITEM[id])), text: first ? t('firstTime', state.got.length, TOTAL) : noteOf(ITEM[id]) });
}
// 運だめしで当たった物。はじめての物は大きくよろこび、2つ目からは店をひらいたまま続けられる。戻り値は「はじめてか」
function win(id) {
  const first = obtain(id);
  if (first || !sheetOpen()) celebrate(id, first);
  else audio.fx('get');
  return first;
}
function celebrate(id, first, face) {
  closeSheet();
  perform('joy', id, face ?? cam.yaw); // よろこぶ顔が見えるように。終わると、もとの向きに戻る
  audio.fx('get');
  toast({ img: icons[id], title: t('gotIt', nameOf(ITEM[id])), text: first ? t('firstTime', state.got.length, TOTAL) : noteOf(ITEM[id]),
    button: edible(id) ? t(ITEM[id].use) : wearable(id) ? t(slotName[SLOT[ITEM[id].use]][0]) : undefined,
    onclick: () => (edible(id) || state.eq[SLOT[ITEM[id].use]] !== id) && use(id) });
  if (state.got.length >= TOTAL && !state.done) {
    state.done = true;
    save();
    setTimeout(complete, 2600);
  }
}
// 1つへらす。もらった分から先に
function takeOne(id) {
  state.have[id]--;
  if (state.gift[id]) state.gift[id]--;
  save();
}
function use(id) {
  const it = ITEM[id];
  if (!inHand(id) || !roaming()) return;
  if (edible(id)) {
    takeOne(id);
    perform(it.use, id);
    putAway(id); // 手に持っていた最後の1つを食べた
    return;
  }
  wear(id);
}
// 身につける・手に持つ。もう一度でしまう
function wear(id) {
  const k = SLOT[ITEM[id].use];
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
  // 紙を閉じたら、花火
  sheet({ title: 'Frohe Weihnachten!', sub: 'Alle Schätze gesammelt', onclose: () => {
    if (!me) return;
    party = 12;
    if (canWatch()) startFest();
  } }, h('p', { class: 'big' }, `${TOTAL}/${TOTAL}`),
    h('p', { class: 'center' }, t('completeText', state.name)),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: closeSheet }, t('fireworks'))));
}

// どこで手に入るか
const whereOf = (it) => {
  if (it.shop === 'santa') return t('santaAt');
  if (it.shop === 'fest') return t('festAt', TREE.gifts.find((g) => g[1] === it.id)[0]);
  if (it.shop === 'mann') return t('manAt');
  if (it.shop === 'ehre') return t('honorAt', HONOR.count);
  if (it.shop === CART.id) return [t('soldAt', nameOf(CART), it.price), weather.on && h('em', {}, t('openNow'))];
  const here = market.ids.includes(it.shop) && (!it.price || market.stock[it.shop].includes(it.id));
  return [t(it.price ? 'soldAt' : 'prizeAt', nameOf(STALL[it.shop]), it.price), here && h('em', {}, t('openNow'))];
};
const slotName = { h: ['wear', 'takeOff'], g: ['wearEyes', 'takeOff'], n: ['wearNeck', 'takeOff'], b: ['wearBody', 'undress'], p: ['wearLegs', 'undress'], f: ['wearLegs', 'undress'], d: ['hold', 'unhold'] };
// グッズの一覧と、選んだ1つの説明。groups = [[見出し, グッズ], …]
function goodsBook(box, groups, sel, tip) {
  let sure = null; // 最後の1つを売るか、聞いているグッズ
  // 1つ売る
  const sell = () => {
    if (!inHand(sel)) return;
    if (state.have[sel] === 1 && sure !== sel) sure = sel;
    else {
      sure = null;
      takeOne(sel);
      addCoins(sellPrice(ITEM[sel]));
      putAway(sel);
      audio.fx('buy');
    }
    draw();
  };
  const draw = () => {
    const it = ITEM[sel];
    const got = state.got.includes(sel);
    const n = inHand(sel);
    const hung = hungOf(sel);
    const k = SLOT[it.use];
    const label = slotName[k][state.eq[k] === sel ? 1 : 0];
    // 手に持って(持てる物なら)、かかげる・遊ぶ
    const show = (kind) => () => {
      if (k === 'd' && state.eq.d !== sel) wear(sel);
      closeSheet();
      emote(kind, sel);
    };
    setBody(box, tip && h('p', {}, tip),
      h('div', { class: `detail ${got ? '' : 'none'}` }, h('img', { src: icons[sel], alt: '' }), h('div', {},
        h('b', {}, nameOf(it)), subOf(it) && h('span', { lang: 'de' }, subOf(it)), got && h('span', {}, noteOf(it)), h('span', {}, whereOf(it)),
        hung > 0 && h('span', {}, t('onTree', hung)),
        got && !n && !hung && h('span', {}, t('noneNow'))),
        got && n > 0 && h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => {
          wear(sel);
          draw();
        } }, t(label)), edible(sel) && h('button', { class: 'btn sub small', onclick: () => {
          closeSheet();
          use(sel);
        } }, t(it.use)), h('button', { class: 'btn sub small', onclick: show('lift') }, t('liftUp')), isToy(sel) && h('button', { class: 'btn sub small', onclick: show('toy') }, t('toyVerbs')[TOYS[sel].verb]),
          !kept(sel) && h('button', { class: `btn sub small ${sure === sel ? 'ask' : ''}`, onclick: sell }, t(sure === sel ? 'sellLast' : 'sell', sellPrice(it))))),
      ...groups.flatMap(([title, list]) => [h('h3', {}, `${title} ${list.filter((x) => state.got.includes(x.id)).length}/${list.length}`), h('div', { class: 'book' }, list.map((x) => {
        const has = state.got.includes(x.id);
        return h('button', { class: `cell ${has ? '' : 'none'} ${x.id === sel ? 'sel' : ''} ${Object.values(state.eq).includes(x.id) ? 'on' : ''}`, 'aria-label': has ? nameOf(x) : t('notYet', nameOf(x)), onclick: () => {
          sel = x.id;
          sure = null;
          draw();
        } }, h('img', { src: icons[x.id], alt: '' }), state.have[x.id] > 0 && h('i', {}, `×${state.have[x.id]}`));
      }))]));
  };
  draw();
}
let bagOpen = false;
function bagSheet(tip, sel) {
  if (mode !== 'play') return;
  const box = sheet({ title: t('album'), sub: lang === 'de' ? '' : 'Sammelalbum', onclose: () => (bagOpen = false) });
  bagOpen = true;
  // 着るものは、頭から足の順
  const worn = Object.values(SLOT).filter((k, i, all) => k !== 'd' && all.indexOf(k) === i).flatMap((k) => DECO.filter((i) => SLOT[i.use] === k));
  goodsBook(box, [[t('goodsWear'), worn], [t('goodsToy'), DECO.filter((i) => isToy(i.id))], [t('goodsDeco'), DECO.filter((i) => !isToy(i.id) && !wearable(i.id))], [t('goodsFood'), ITEMS.filter((i) => edible(i.id))]], sel || state.got[state.got.length - 1] || ITEMS[0].id, tip);
}
// ---------- お店 ----------
let spot = null;
let spotStall; // spot の店(同じ場所でも、時間が来ると別の店になる)
function interact() {
  if (!spot || mode !== 'play') return;
  audio.fx('tap');
  const s = spot.stall;
  if (s) s.kind === 'play' ? gameSheet(s.id) : s.kind === 'luck' ? luck(s.id) : shopSheet(s);
  else if (spot.kind === 'snowman') addSnow();
  else if (spot.kind === 'board') boardMode();
  else treeMode();
}
const spotLabel = (s) => (s.kind === 'board' ? [t('boardName'), t('look')] : s.kind === 'snowman' ? [t('snowman'), t('addSnow', snowN(), SNOWMAN.need)] : s.kind === 'tree' ? [t('tree'), t('lookTree')] : [nameOf(s.stall), t(GAMES[s.stall.id] || LUCK[s.stall.id] ? 'play' : 'shop')]);

function shopSheet(s) {
  const cart = s.id === CART.id;
  const goods = (cart ? CART_GOODS : market.stock[s.id] || []).map((id) => ITEM[id]);
  const box = sheet({ title: nameOf(s), sub: subOf(s), colors: s.colors, onclose: () => (openStall = null) });
  openStall = s.id;
  const draw = () => {
    setBody(box, luckyLine(s.id), h('p', {}, t('youHave', state.coins)),
      h('div', { class: 'goods' }, goods.map((it) => {
        const price = priceOf(it);
        const n = state.have[it.id] || 0;
        const short = price - state.coins;
        return h('div', { class: 'good' }, h('div', { class: 'pic' }, h('img', { src: icons[it.id], alt: '' }), n > 0 && h('i', { title: t('inHand', n), 'aria-label': t('inHand', n) }, `×${n}`)), h('div', {}, h('b', {}, nameOf(it)), h('span', {}, noteOf(it))),
          h('button', { class: 'btn small', disabled: short > 0 || n >= MAX_EACH, onclick: () => {
            addCoins(-price);
            audio.fx('buy');
            const first = obtain(it.id);
            if (it.use === 'drink' && state.eq.d !== it.id) wear(it.id); // 飲みものは、そのまま手に。すぐ乾杯できるように
            if (first) celebrate(it.id, first);
            else draw(); // 2つ目からは、お店をひらいたまま続けて買える
          } }, n >= MAX_EACH ? t('holdMax', MAX_EACH) : short > 0 ? t('short', price, short) : t('buy', price)));
      })),
      h('p', { class: 'hint' }, ...(cart ? [t('cartUntil')] : [`${t('stockUntil')} `, until()])));
  };
  draw();
}

// ---------- 腕だめしの店 ----------
const PLAY = { schiess: Shooting, ring: RingToss, teich: Scoop, turm: SnowStack, keks: CookieCut, dose: CanToss, lukas: Striker, wichtel: GnomeWhack };
// もらえるコインの表。見出しは i18n.js の games[id].rows と同じ順
const PAYS = {
  schiess: (g) => [...g.coins, g.gold, g.boss],
  ring: (g) => [...g.coins, g.gold, g.deer],
  teich: (g) => [...g.coins, g.boss],
  turm: (g) => [...g.coins, g.gold, g.clear],
  keks: () => [...new Set(COOKIES.map((c) => c.value)), -1],
  dose: (g) => [g.coins, g.gold, g.clear],
  lukas: (g) => g.coins.slice(1),
  wichtel: (g) => [...g.coins, g.gold, g.boss, -g.santa],
};
// 景品までの点と、その店の景品。持っていない物は影で見せる
function prizeMeter(id) {
  const { need } = GAMES[id];
  const n = Math.min(need, state.stats[id] || 0);
  return h('div', { class: 'meter' }, h('p', {}, t('prizeIn', need - n)), h('div', { class: 'bar' }, h('i', { style: { width: `${(n / need) * 100}%` } })),
    h('div', { class: 'pool' }, prizesOf(id).map((x) => h('img', { class: state.got.includes(x) ? '' : 'none', src: icons[x], alt: nameOf(ITEM[x]) }))));
}
function gameSheet(id, result) {
  const s = STALL[id];
  const g = GAMES[id];
  const k = isLucky(id) ? 2 : 1;
  const open = market.ids.includes(id); // 遊んでいるあいだに店じまいしたかもしれない
  const poor = state.coins < g.fee;
  const text = t('games')[id];
  const main = h('button', { class: 'btn', disabled: poor || !open, onclick: () => startGame(id) }, t(result ? 'again' : 'playFor', g.fee));
  sheet({ title: nameOf(s), sub: subOf(s), colors: s.colors, onclose: () => (openStall = null) }, luckyLine(id),
    result ? h('div', {}, h('p', { class: 'big' }, `+${result.coins}L`), h('p', { class: 'center' }, t('points', result.count))) : h('p', {}, text.how(g)),
    !result && h('div', { class: 'table' }, PAYS[id](g).map((c, i) => h('div', {}, h('b', {}, `${c * k}L`), text.rows[i]))),
    prizeMeter(id),
    h('div', { class: 'row' }, main, h('button', { class: 'btn sub', onclick: closeSheet }, t('done'))),
    h('p', { class: 'center' }, open ? t(poor ? 'poor' : 'youHave', state.coins) : t('stallGone', nameOf(s))));
  openStall = open ? id : null; // 店じまいした店の結果は、入れかえが始まっても閉じない
  // キーボードだけでも始められるように。連打で勝手に次が始まらないよう、少し待ってから選ぶ
  if (!coarse.matches) setTimeout(() => main.isConnected && main.focus({ preventScroll: true }), result ? 900 : 150);
}
function startGame(id) {
  chat?.close();
  closeSheet();
  clearToasts();
  addCoins(-GAMES[id].fee);
  const stage = new PLAY[id](W / H, coarse.matches, { sp: state.sp, eq: state.eq });
  stage.sound = (n) => audio.fx(n);
  const status = h('b', {});
  const score = h('b', {}, '0');
  const el = mount(h('div', { class: 'game' }, h('div', { class: 'bar' }, h('div', { class: 'pill' }, h('span', { class: 'coin' }, 'L'), score), h('div', { class: 'pill' }, status)), h('p', { class: 'tip' }, stage.hint)));
  hud.el.hidden = true;
  game = { id, stage, el, status, score, k: isLucky(id) ? 2 : 1 };
  mode = 'game';
  canvas.style.cursor = id === 'schiess' || id === 'dose' ? 'crosshair' : 'pointer';
}
function updateGame(dt) {
  const { stage, el, status, score, id, k } = game;
  const kx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
  const ky = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0);
  if (kx || ky) stage.steer(kx, ky, dt);
  stage.update(dt);
  status.textContent = stage.status;
  score.textContent = stage.coins * k;
  for (const p of stage.pops.splice(0)) {
    const v = p.pos.project(stage.camera);
    const e = h('span', { class: 'pop', style: { left: `${(v.x * 0.5 + 0.5) * W}px`, top: `${(0.5 - v.y * 0.5) * H}px` } }, k > 1 ? p.text.replace(/\d+(?=L)/, (n) => n * k) : p.text);
    el.append(e);
    setTimeout(() => e.remove(), 900);
  }
  if (!stage.done) return;
  const g = GAMES[id];
  const result = { coins: stage.coins * k, count: stage.count };
  const n = (state.stats[id] || 0) + stage.count;
  state.stats[id] = n >= g.need ? Math.min(g.need - 1, n - g.need) : n; // あまった点は、つぎの景品へ
  endGame(true);
  addCoins(result.coins);
  if (n >= g.need) {
    const prize = drawPrize(id, state.got);
    celebrate(prize, obtain(prize));
    toast({ title: `+${result.coins}L`, text: t('points', result.count) });
  } else {
    audio.fx(result.coins > g.fee ? 'buy' : 'tap');
    gameSheet(id, result);
  }
}
function endGame(back) {
  game.el.remove();
  game.stage.dispose();
  game = null;
  canvas.style.cursor = '';
  if (back) {
    mode = 'play';
    hud.el.hidden = false;
  }
}

// ---------- 運だめしの店 ----------
function luck(id) {
  luckSheet(id, { state: () => state, icons, audio, fee: feeOf, busyLine: luckyLine, round: () => market.round, addCoins, award: win, onclose: () => (openStall = null) });
  openStall = id;
}

// ---------- 掲示板とツリー ----------
function modeBar(...kids) {
  bar?.remove();
  bar = mount(h('div', { class: 'modebar' }, ...kids));
}
function back() {
  leaveTree();
  mode = 'play';
  hud.el.hidden = false;
}
function leaveTree() {
  bar?.remove();
  goalBox?.remove();
  bar = goalBox = null;
  placing = gaze = null;
  ornaments.setPreview(null);
  ornaments.picked = null;
  showBubble(null);
}
function boardMode() {
  chat?.close();
  mode = 'board';
  hud.el.hidden = true;
  boardBar();
}
const boardBar = () => modeBar(h('button', { class: 'btn sub', onclick: back }, t('back')));
let placing = null; // 飾る場所をえらんでいる物 { item, text, color, key, k }
let gaze = null; // ながめているとき { t, card, next, seen }
function treeMode() {
  chat?.close();
  mode = 'tree';
  hud.el.hidden = true;
  cam.treeYaw = Math.atan2(me.x, me.z);
  cam.treeY = treeY(SIZE.h * 0.42);
  clearToasts();
  goalBox = mount(h('div', { class: 'goal' }));
  showTree();
  drawTreeBar();
}
// めくる順番。メッセージつきがあればそれだけを、新しい順に
function pages() {
  const L = ornaments.cards.filter((c) => c.text);
  return [...(L.length ? L : ornaments.cards)].sort((a, b) => b.at - a.at || (a.key < b.key ? -1 : 1));
}
function drawTreeBar() {
  if (placing) {
    modeBar(h('p', { class: 'tip' }, t(coarse.matches ? 'placeTouch' : 'placePc')), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: hangHere }, t('placeHere')), h('button', { class: 'btn sub', onclick: () => endPlace() }, t('cancel'))));
    goalBox.hidden = true;
    return;
  }
  if (gaze) {
    modeBar(h('button', { class: 'btn sub quiet', onclick: endGaze }, t('back')));
    goalBox.hidden = true;
    return;
  }
  const flip = (d, name, label) => h('button', { class: 'flip', 'aria-label': t(label), onclick: () => stepCard(d) }, icon(name));
  const [tip, n] = [h('p', { class: 'tip' }), h('b', { role: 'status' })];
  modeBar(tip, h('div', { class: 'treebar' }, h('div', { class: 'flips' }, flip(-1, 'left', 'prev'), n, flip(1, 'right', 'next')),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: hangSheet }, t('hang')), h('button', { class: 'btn sub', onclick: startGaze }, t('gaze')), h('button', { class: 'btn sub', onclick: back }, t('back')))));
  Object.assign(bar, { tip, count: n, flips: n.parentElement, arrows: [n.previousSibling, n.nextSibling] });
  treeBar();
}
function treeBar() {
  const L = ornaments.cards;
  const P = pages();
  const i = P.findIndex((c) => c === ornaments.picked);
  const one = P.length < 2; // めくる先がないので、矢印は出さない
  for (const a of bar.arrows) a.hidden = one;
  bar.flips.hidden = !L.length || (one && i >= 0);
  bar.count.textContent = i < 0 || one ? t('cardsAll', L.length, L.filter((c) => c.text).length) : `${i + 1} / ${P.length}`;
  bar.tip.textContent = t(!L.length ? 'treeEmpty' : one ? 'treeTipOne' : 'treeTip');
  bar.tip.hidden = !!ornaments.picked;
  goalBox.hidden = !!ornaments.picked;
}
function stepCard(d) {
  const L = pages();
  if (L.length < 2) return;
  const i = L.indexOf(ornaments.picked);
  audio.fx('coin');
  focusCard(L[i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length]);
}
let bubble = null; // 吹き出し。bubble.card = どの飾りのものか
// gone=true は、持ち主が帰って飾りが消えたとき。吹き出しもふわりと消える
function showBubble(c, gone) {
  const old = bubble;
  if (old && gone) {
    old.classList.add('gone');
    setTimeout(() => old.remove(), 1300);
  } else old?.remove();
  bubble = c && mount(cardView(c));
  if (bubble) bubble.card = c;
}
function focusCard(c, gone) {
  ornaments.picked = c;
  showBubble(c, gone);
  cam.near = false;
  if (bar?.count) treeBar();
}
// 吹き出しを飾りの真上に置く。カメラが着くまでは出さない
const tip3 = new THREE.Vector3();
function placeBubble() {
  const c = bubble?.card;
  if (!c) return;
  tip3.copy(c.pos);
  tip3.y += 0.52;
  tip3.project(camera);
  const [bw, bh] = [bubble.offsetWidth, bubble.offsetHeight];
  const px = (tip3.x * 0.5 + 0.5) * W;
  const x = clamp(px, bw / 2 + 12, W - bw / 2 - 12);
  const y = Math.max((0.5 - tip3.y * 0.5) * H, bh + 26);
  bubble.style.left = `${x}px`;
  bubble.style.top = `${y}px`;
  bubble.style.setProperty('--tail', `${clamp(px - x, 24 - bw / 2, bw / 2 - 24)}px`);
  if ((cam.near || gaze) && !bubble.classList.contains('on')) {
    bubble.classList.add('on');
    sparks.emit(c.pos.x * 1.08, c.pos.y, c.pos.z * 1.08, { n: 22, color: COLORS[c.color] || COLORS[0], speed: 0.7, spread: 0.3, life: 1.1 });
  }
}
function tapTree(x, y) {
  if (gaze) {
    // ながめている途中でも、飾りをタップすると、その飾りへ寄る
    const c = ornaments.pick(x, y, camera, W, H, 42);
    if (!c) return;
    audio.fx('coin');
    endGaze();
    return focusCard(c);
  }
  if (placing) {
    // タップした場所が画面のまんなかに来るように回る
    const i = ornaments.freeSpot(camera, (x / W) * 2 - 1, 1 - (y / H) * 2);
    if (i === null) return;
    const p = onTree(i);
    cam.treeYaw = Math.atan2(p.x, p.z);
    cam.treeY = treeY(p.y);
    return;
  }
  const c = ornaments.pick(x, y, camera, W, H, ornaments.picked ? 70 : 42);
  if (c && c === ornaments.picked) return;
  if (c) audio.fx('coin');
  focusCard(c);
}
function cardView(c) {
  const act = async (f) => {
    try {
      await f();
    } catch (e) {
      console.warn(e);
      toast({ title: t('removeFail'), text: t('retry') });
    }
  };
  const down = () => act(() => (c.mine ? net.unhang(c.k) : net.takeDown(c.slot, c.k)));
  return h('div', { class: `message ${c.text ? '' : 'plain'}`, role: 'status', style: { '--k': COLORS[c.color] || COLORS[0] } }, c.text || nameOf(ITEM[c.item]),
    h('footer', {}, h('span', {}, c.text ? t('from', c.name) : t('hungBy', c.name)),
      !gaze && (c.mine || net.admin) && h('span', { class: 'acts' }, c.mine && h('button', { onclick: () => startPlace(c) }, t('move')), h('button', { onclick: down }, t('remove')))));
}

// ---------- ながめる ----------
// カメラがゆっくりまわり、近くに来たメッセージがひとつずつ浮かぶ
function startGaze() {
  focusCard(null);
  clearToasts();
  gaze = { t: 0, v: 0, next: 2, card: null, seen: [] };
  drawTreeBar();
}
function endGaze() {
  gaze = null;
  clearToasts();
  showBubble(null);
  drawTreeBar();
}
function updateGaze(dt) {
  gaze.t += dt;
  const letters = ornaments.cards.filter((c) => c.text);
  if (look.id === null) {
    // メッセージが少ないときは、次のところまで少し早足で回る
    const v = gaze.card || gaze.t < gaze.next || !letters.length ? 0.13 : 0.55;
    gaze.v += (v - gaze.v) * ease(1.6, dt);
    cam.treeYaw += dt * gaze.v;
    cam.treeY += (SIZE.h * (0.48 + Math.sin(gaze.t * 0.16) * 0.26) - cam.treeY) * ease(0.6, dt);
  }
  if (gaze.t < gaze.next) return;
  if (gaze.card) {
    showBubble(null);
    gaze.card = null;
    gaze.next = gaze.t + 0.7;
    return;
  }
  const now = Math.atan2(camera.position.x, camera.position.z);
  const near = letters.filter((c) => !gaze.seen.includes(c.key)).map((c) => [angleDiff(now, Math.atan2(c.pos.x, c.pos.z)), c]).filter(([a]) => a > -0.1 && a < 0.75).sort((a, b) => a[0] - b[0])[0];
  if (!near) {
    if (letters.every((c) => gaze.seen.includes(c.key))) gaze.seen.length = 0; // 全部見たら、また最初から
    return;
  }
  gaze.card = near[1];
  gaze.seen.push(gaze.card.key);
  gaze.next = gaze.t + 5.5;
  showBubble(gaze.card);
}

// ---------- 飾る ----------
// 1) 雑貨とメッセージをえらぶ → 2) ツリーの上で場所をえらぶ
const treeFull = () => ornaments.cards.length >= TREE.total; // みんなの分を合わせて、もういっぱい
function hangSheet() {
  const mine = Object.keys(net.tree).length;
  const only = (title, text) => sheet({ title }, h('p', {}, text), h('button', { class: 'btn', onclick: closeSheet }, t('ok')));
  if (treeFull()) return only(t('treeFull'), t('treeFullText', TREE.total, mine));
  if (mine >= TREE.each) return only(t('hungMax', TREE.each), t('hungMaxText'));
  const list = DECO.filter((i) => inHand(i.id) > 0);
  if (!list.length) return only(t('hungNone'), t('hungNoneText'));
  let item = list[0].id;
  let color = Math.floor(Math.random() * COLORS.length);
  const name = h('p', { class: 'center', role: 'status' });
  const book = h('div', { class: 'book pickbook' });
  const draw = () => {
    name.textContent = nameOf(ITEM[item]);
    book.replaceChildren(...list.map((x) => h('button', { class: `cell ${x.id === item ? 'sel' : ''}`, 'aria-label': nameOf(x), 'aria-pressed': String(x.id === item), onclick: () => {
      const y = book.scrollTop;
      item = x.id;
      draw();
      book.scrollTop = y;
    } }, h('img', { src: icons[x.id], alt: '' }), h('i', {}, `×${inHand(x.id)}`))));
  };
  draw();
  const left = h('p', { class: 'hint' }, t('charsLeft', TREE.text));
  const text = h('textarea', { id: 'card', rows: 2, maxLength: TREE.text, placeholder: t('hangHolder'), oninput: () => {
    left.classList.remove('warn');
    left.textContent = t('charsLeft', TREE.text - text.value.length);
  } });
  const go = h('button', { class: 'btn', onclick: () => {
    const body = text.value.replace(/\n{2,}/g, '\n').trim();
    const stop = body && refuse(body);
    if (stop) {
      left.textContent = stop;
      left.classList.add('warn');
      return;
    }
    closeSheet();
    startPlace({ item, text: body, color });
  } }, t('toPlace'));
  sheet({ title: t('hangTitle') }, book, name, h('div', {}, h('label', { htmlFor: 'card' }, t('hangText')), text, left),
    choice('color', t('hangColor'), COLORS, color, (i) => (color = i), true), go, h('p', { class: 'hint' }, t('hangInfo', TREE.total, ornaments.cards.length, mine)));
}
// p.key があれば、もう飾ってある物を動かす
function startPlace(p) {
  if (p.pos) {
    cam.treeYaw = Math.atan2(p.pos.x, p.pos.z);
    cam.treeY = p.pos.y;
  }
  focusCard(null);
  document.activeElement?.blur?.();
  placing = { item: p.item, text: p.text, color: p.color, key: p.key, k: p.k };
  cam.treeY = treeY(cam.treeY);
  ornaments.setPreview(placing);
  drawTreeBar();
}
function endPlace() {
  placing = null;
  ornaments.setPreview(null);
  drawTreeBar();
}
async function hangHere() {
  const p = placing;
  const spot = ornaments.preview?.spot;
  if (!p || spot === null || spot === undefined) return;
  endPlace();
  // 場所をえらんでいるあいだに、ほかの人の飾りでいっぱいになった
  if (!p.key && treeFull()) return void toast({ title: t('treeFull'), text: t('treeFullText', TREE.total, Object.keys(net.tree).length) });
  try {
    const k = p.key ? (await net.move(p.k, spot), p.k) : await net.hang({ ...p, spot });
    if (!me) return;
    putAway(p.item);
    audio.fx('get');
    const c = ornaments.cards.find((q) => q.mine && q.k === k);
    if (c?.text && mode === 'tree' && !placing && !gaze && !sheetOpen()) focusCard(c);
  } catch (e) {
    console.warn(e);
    toast({ title: t('hangFail'), text: t('retry') });
    if (me && mode === 'tree' && !placing && !gaze) startPlace(p);
  }
}
// NGワードが入っていたら、止める理由を返す。3回続くと10分間カードを書けない。BANするかは主催者が決める。
function refuse(text) {
  const ng = (state.ng ||= { n: 0, until: 0 });
  const wait = Math.ceil((ng.until - Date.now()) / 60000);
  if (wait > 0) return t('ngWait', wait);
  if (!hasNg(text)) return null;
  net.flag(state.name);
  if (++ng.n >= 3) {
    ng.n = 0;
    ng.until = Date.now() + 10 * 60000;
  }
  save();
  return t(ng.until > Date.now() ? 'ngStop' : 'ngWord');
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
  if (Math.random() < dt * (fest ? 4.4 : 3.4)) {
    let [x, z] = [(Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10];
    if (fest) {
      // 見上げているカメラから見て、星の左右と奥に
      const a = Math.atan2(camera.position.x, camera.position.z);
      const side = (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random() * (W < H ? 2.6 : 5));
      const deep = Math.random() * 3.5;
      [x, z] = [Math.cos(a) * side - Math.sin(a) * deep, -Math.sin(a) * side - Math.cos(a) * deep];
    }
    const c = ['#ff6a55', '#ffd34d', '#7fd4ff', '#8dffb0', '#f39bff'][Math.floor(Math.random() * 5)];
    sparks.emit(x, SIZE.h * 0.75 + 0.8 + Math.random() * 4, z, { n: 75, color: c, speed: 4.2, up: 0.6, life: 1.7, size: 0.32, gravity: 2 });
    audio.fx('pop');
  }
}

// ---------- 毎フレーム ----------
let clock = 0;
let last = performance.now();
const pace = { n: 0, sum: 0 };
const focus = { x: 0, z: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000;
  last = now;
  const dt = Math.min(raw, 0.05);
  clock += dt;
  if (raw > 1) comeBack();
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
  // 写真モードの「カメラ目線」と「名前」。自分の画面の中だけで変わる
  const eye = photo?.face ? camera.position : null;
  const tags = !photo || photo.names;
  for (const p of [me, ...[...others.values()].map((r) => r.p)]) {
    if (!p) continue;
    p.eye = eye;
    p.tag.visible = tags;
  }
  for (const r of others.values()) r.step(dt);
  board.update(dt);
  band.update(dt, serverNow(), mode === 'game' ? null : me, 'me');
  if (mode === 'game') {
    if (me) me.speed = 0;
    updateGame(dt);
    if (game) return renderer.render(game.stage.scene, game.stage.camera);
  }
  updateCheers(dt);
  if (me) {
    movePlayer(dt);
    if (me.speed > 0.1) touched = now;
    else if (now - touched > DOZE * 1000) doze(true);
    // 交換は、グッズを1つでも持っているときだけ
    const calm = mode === 'play' && !sheetOpen() && !trader.active;
    let pal = calm ? nearest(2.3, (p) => !p.asleep) : null; // 寝ている人は、返事ができない
    if (pal && !hasGoods()) pal = null;
    const cup = calm && inHand(cupOf(me)) > 0 && me.act?.kind !== 'cheers' ? nearest(CHEERS_REACH, (p) => !p.asleep && cupOf(p)) : null;
    if (cup !== mate) {
      mate = cup;
      hud.cheers.hidden = !cup;
      if (cup) hud.cheers.replaceChildren(h('small', {}, cup.info.name), h('span', {}, t('cheers'), h('kbd', {}, 'F')));
    }
    if (pal !== buddy) {
      buddy = pal;
      hud.swap.hidden = !pal;
      if (pal) hud.swap.replaceChildren(h('small', {}, pal.info.name), h('span', {}, t('trade'), h('kbd', {}, 'Q')));
    }
    me.update(dt, camera, sparks);
    updateCoins(dt);
    const near = mode === 'play' && !sheetOpen() ? world.nearest(me.x, me.z) : null;
    if (near?.kind !== spot?.kind || near?.stall !== spotStall) {
      spot = near;
      spotStall = near?.stall;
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
  updateEvents(dt);
  updateShow();
  updateSwirl(dt);
  snowfall.update(dt, serverNow());
  updateGuide(dt);
  updateParty(dt);
  if (fest) updateFest(dt);
  sparks.update(dt);
  if (gaze && !fest) updateGaze(dt);
  if (placing && !fest && !sheetOpen()) {
    cam.treeYaw += ((keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0)) * dt * 1.1;
    cam.treeY = treeY(cam.treeY + ((keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0)) * dt * 2.2 * SIZE.sy);
  }
  photo?.update(dt);
  moveCamera(dt);
  world.tree.wire.visible = mode !== 'tree'; // 近くで見るとき、電飾の線が目の前を横切らないように
  if (placing) ornaments.preview.spot = ornaments.freeSpot(camera);
  ornaments.update(dt, camera);
  if (mode === 'tree') placeBubble();
  says.update(dt, camera, W, H, mode === 'play' || (mode === 'tree' && !placing && !gaze && !ornaments.picked));
  world.snowday.man.set(snowN());
  prints.update(dt, weather.cover, [me, ...[...others.values()].map((r) => r.p)]);
  Object.assign(focus, me ? { x: me.x, z: me.z } : { x: 0, z: 20 });
  world.update(dt, clock, camera, focus, serverNow());
  if (me) me.root.visible = roaming() || mode === 'game' || mode === 'stars';
  renderer.render(scene, camera);
}

addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(() => (canvas.clientWidth !== W || canvas.clientHeight !== H) && resize()).observe(canvas);
resize();
document.getElementById('boot')?.remove();
titleScreen();
requestAnimationFrame(frame);

// Webフォントが届いたら、3D空間の看板と掲示板の文字を描きなおす
Promise.all([
  document.fonts.load('700 40px "Grenze Gotisch"', 'Weihnachtsmarkt'),
  document.fonts.load('700 40px "Kaisei Decol"', `ペンギンのクリスマスマーケットいま市場にいる ABCabcäöüß${STALLS.map((s) => s.ja).join('')}`),
  document.fonts.load('600 40px "Klee One"', '0123456789/★あつめたグッズ(ぜんぶで種類) ABCabcäöüß'),
]).then(() => {
  world.redrawSigns();
  board.dirty = true;
}).catch(() => {});

if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  window.game = { talks, addSnow, comeBack, keepsake, band, snowfall, says, audio, jump, talk, openChat, startPhoto, endPhoto, liftUp, playToy, bagSheet, get photo() { return photo; }, get chat() { return chat; }, get state() { return state; }, get me() { return me; }, get net() { return net; }, get mode() { return mode; }, get stage() { return game?.stage; }, get spot() { return spot; }, others, board, ornaments, trader, drinks, clinks, emote, use, get placing() { return placing; }, get gaze() { return gaze; }, get fest() { return fest; }, get mate() { return mate; }, get buddy() { return buddy; }, hourBell, get lucky() { return lucky; }, get market() { return market; }, get mood() { return mood; }, get weather() { return weather; }, weatherAt, get lastSpot() { return spot; }, sparks, SIZE, treeNow, shopSheet, gameSheet, luck, startGame, guideTo, treeMode, edible, santa, icons, inHand, cam, renderer, camera, world, addCoins, obtain, celebrate, itemModel };
}
