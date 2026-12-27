import * as THREE from '../vendor/three.min.js';
import { Batch, clamp, paint } from './util.js';
import { itemModel } from './items3d.js';
import { WARES } from './wares3d.js';
import { WARES4 } from './wares4.js';

// 手に持って遊べるおもちゃ。ここに足すと、そのグッズに「吹く」「鳴らす」などのしぐさが付く。
// do=しぐさ(下の POSES) verb=ボタンの言葉(i18n.js の toyVerbs) sound=音(audio.js の toy) dur=秒数 size=大きさ
// turn=前を向かせるための回転 ground=true なら体ではなく地面に置く
const PI = Math.PI;
export const TOYS = {
  __proto__: null, // ほかの人から届いた名前でも引くので、表にある物だけを見つける
  pfeife: { do: 'blow', verb: 'blow', sound: 'bird', size: 0.34, turn: PI / 2, note: '#8fdcff' },
  windrad: { do: 'blow', verb: 'blow', sound: 'breath', size: 0.62, note: '#ffffff' },
  dosent: { do: 'blow', verb: 'call', sound: 'call', size: 0.34, note: '#ffb3cf' },
  schellen: { do: 'ring', verb: 'ring', sound: 'jingle', size: 0.36 },
  glocke: { do: 'ring', verb: 'ring', sound: 'bell', size: 0.36 },
  windsp: { do: 'ring', verb: 'ring', sound: 'chime', size: 0.44 },
  kuhgl: { do: 'ring', verb: 'ring', sound: 'cowbell', size: 0.38 },
  rassel: { do: 'ring', verb: 'shake', sound: 'rattle', size: 0.4 },
  triangel: { do: 'ring', verb: 'ring', sound: 'triangle', size: 0.42 },
  tamburin: { do: 'ring', verb: 'shake', sound: 'tambourine', size: 0.44 },
  mundh: { do: 'blow', verb: 'music', sound: 'harmonica', size: 0.32, note: '#ffd97a', dur: 5.2 },
  trompete: { do: 'blow', verb: 'music', sound: 'trumpet', size: 0.62, turn: -PI / 2, y: 0.52, z: 0.62, note: '#ffd97a', dur: 5.2 },
  tuba: { do: 'blow', verb: 'music', sound: 'tuba', size: 0.72, y: 0.14, z: 0.42, note: '#ffc46a', dur: 5.2 },
  xylo: { do: 'drum', verb: 'music', sound: 'xylo', size: 0.62, dur: 5.2 },
  gitarre: { do: 'strum', verb: 'music', sound: 'guitar', size: 0.86, tip: -1.15, dur: 5.2 },
  geige: { do: 'strum', verb: 'music', sound: 'violin', size: 0.62, tip: -0.95, y: 0.52, dur: 5.2 },
  harfe: { do: 'strum', verb: 'music', sound: 'harp', size: 0.74, y: 0.06, dur: 5.2 },
  cello: { do: 'strum', verb: 'music', sound: 'cello', size: 1.02, y: 0.0, dur: 5.2 },
  murmel: { do: 'ring', verb: 'shake', sound: 'rattle', size: 0.36 },
  dome: { do: 'ring', verb: 'shake', sound: 'chime', size: 0.4, note: '#ffffff' },
  spieluhr: { do: 'show', verb: 'ring', sound: 'musicbox', size: 0.42, dur: 6.4 },
  pyramide: { do: 'show', verb: 'turn', sound: 'chime', size: 0.5, spin: 2.4, dur: 4.6 },
  karus: { do: 'show', verb: 'turn', sound: 'musicbox', size: 0.52, spin: 1.8, dur: 6.4 },
  raeucher: { do: 'show', verb: 'smoke', sound: 'breath', size: 0.42, smoke: true, dur: 4.6 },
  nuss: { do: 'show', verb: 'crack', sound: 'crack', size: 0.44, nod: true },
  hampel: { do: 'show', verb: 'dance', sound: 'tick', size: 0.46, hop: true },
  akko: { do: 'squeeze', verb: 'music', sound: 'accordion', size: 0.46, dur: 5.2 },
  trommel: { do: 'drum', verb: 'drum', sound: 'drum', size: 0.4 },
  fangb: { do: 'toss', verb: 'play', sound: 'tick', size: 0.38 },
  yoyo: { do: 'toss', verb: 'play', sound: 'boing', size: 0.38, low: true },
  holzh: { do: 'swing', verb: 'swing', sound: 'thump', size: 0.78, dur: 3.2 },
  teddy: { do: 'hug', verb: 'hug', sound: 'soft', size: 0.46 },
  fuchs: { do: 'hug', verb: 'hug', sound: 'soft', size: 0.46 },
  pingu: { do: 'hug', verb: 'hug', sound: 'soft', size: 0.46 },
  eisb: { do: 'hug', verb: 'hug', sound: 'soft', size: 0.46 },
  schaf: { do: 'hug', verb: 'hug', sound: 'soft', size: 0.44 },
  robbe: { do: 'hug', verb: 'hug', sound: 'soft', size: 0.5 },
  yeti: { do: 'hug', verb: 'hug', sound: 'soft', size: 0.46 },
  dackel: { do: 'hug', verb: 'hug', sound: 'soft', size: 0.56 },
  waermfl: { do: 'hug', verb: 'hug', sound: 'soft', size: 0.46 },
  hockey: { do: 'dribble', verb: 'dribble', sound: 'puck', size: 0.58, ground: true, dur: 4.6 },
  schaufel: { do: 'scoop', verb: 'shovel', sound: 'shovel', size: 0.7, ground: true, dur: 4.8 },
  kuckuck: { do: 'show', verb: 'ring', sound: 'cuckoo', size: 0.5, dur: 4.6 },
  springt: { do: 'show', verb: 'open', sound: 'boing', size: 0.5, hop: true },
  kaleido: { do: 'show', verb: 'turn', sound: 'chime', size: 0.44, spin: 2 },
  stecken: { do: 'hobby', verb: 'ride', sound: 'gallop', size: 0.92, ground: true, dur: 4.6 },
  kutsche: { do: 'run', verb: 'run', sound: 'gallop', size: 0.62, ground: true, dur: 5.2 },
  zinnsold: { do: 'run', verb: 'run', sound: 'march', size: 0.42, turn: -PI / 2, ground: true, waddle: true, dur: 4.6 },
  eisstock: { do: 'run', verb: 'slide', sound: 'whirr', size: 0.42, ground: true, dur: 4.6 },
  kreisel: { do: 'spin', verb: 'turn', sound: 'whirr', size: 0.36, ground: true, dur: 4.4 },
  lok: { do: 'run', verb: 'run', sound: 'train', size: 0.5, ground: true, smoke: true, dur: 5.2 },
  auto: { do: 'run', verb: 'run', sound: 'tick', size: 0.44, ground: true, dur: 4.6 },
  ente: { do: 'run', verb: 'run', sound: 'quack', size: 0.4, ground: true, dur: 4.6 },
  blechp: { do: 'run', verb: 'run', sound: 'tick', size: 0.36, turn: -PI / 2, ground: true, waddle: true, dur: 4.6 },
  blechr: { do: 'run', verb: 'run', sound: 'tick', size: 0.36, turn: -PI / 2, ground: true, waddle: true, dur: 4.6 },
  schaukel: { do: 'ride', verb: 'ride', sound: 'gallop', size: 0.95, turn: -PI / 2, ground: true, dur: 4.6 },
  kranich: { do: 'fly', verb: 'fly', sound: 'chime', size: 0.36, turn: -2.39, ground: true, dur: 4.6 },
  vogel: { do: 'fly', verb: 'fly', sound: 'bird', size: 0.34, ground: true, dur: 4.6 },
  schnuppe: { do: 'fly', verb: 'fly', sound: 'chime', size: 0.44, ground: true, dur: 4.6 },
};
export const isToy = (id) => !!TOYS[id];

// 一部だけが別に動く物。n=はじめの何個の部品までが本体か h=もとの形の高さ at=動く部分の中心(もとの形での位置)
// windrad は羽根、hockey はパック、schaufel はのっている雪が、本体と別に動く
const SPLIT = {
  windrad: { n: 1, h: 1.4, at: [0, 0.98, 0] },
  hockey: { n: 11, h: 1.42, at: [-0.2, 0, 0.24] },
  schaufel: { n: 10, h: 1.52, at: [0, 0, 0] },
};
const pieces = {};
export function toyModel(id) {
  const { size } = TOYS[id];
  const cut = SPLIT[id];
  if (!cut) return itemModel(id, size);
  if (!pieces[id]) {
    const [body, part] = [new Batch(), new Batch()];
    let n = 0;
    (WARES[id] || WARES4[id])({ add: (...a) => (n++ < cut.n ? body : part).add(...a) });
    pieces[id] = [body.geometry(), part.geometry().translate(...cut.at.map((v) => -v))];
  }
  const g = new THREE.Group();
  const [body, part] = pieces[id].map((geo) => new THREE.Mesh(geo, paint));
  part.position.set(...cut.at);
  g.add(body, part);
  const s = size / cut.h;
  g.scale.setScalar(s);
  g.userData = { s, body, part };
  return g;
}

// しぐさの形。m=おもちゃ t=秒 k=0〜1(出だしと終わりをなめらかにする) o=ポーズ(ここに書きこむ) y=おもちゃの設定
// o: swingL/R 前へ上げる liftL/R 横へ上げる rx/ry/rz 体のかたむき up 浮く高さ
// puff(x, y, z, 粒の設定) は、ペンギンから見た位置に光の粒を出す。beat(i) は i 回目になったときだけ true
const both = (o, swing, lift) => Object.assign(o, { swingL: swing, swingR: swing, liftL: lift, liftR: lift });
const NOTE = ['#ffd97a', '#ff8fa8', '#8fdcff', '#a8f0b0'];
export const POSES = {
  blow({ m, t, k, o, y, puff, beat }) {
    const b = Math.sin(t * 5.2);
    both(o, 1.2 * k, 0.12);
    o.rx = -0.1 * k + 0.05 * b * k;
    const sail = m.userData.part; // かざぐるまの羽根
    m.position.set(0, sail ? 0.28 : y.y ?? 0.6, sail ? 0.52 : y.z ?? 0.5);
    if (sail) sail.rotation.z = -6 * t * t * Math.max(0.3, 1 - t * 0.12);
    else m.rotation.set(0, y.turn || 0, 0);
    if (beat(t * 5)) puff((Math.random() - 0.5) * 0.3, 0.86, 0.68, { n: 1, color: y.note, speed: 0.3, up: 0.6, life: 1.3, size: 0.17, spread: 0.12, gravity: -0.1 });
  },
  ring({ m, t, k, o, y, puff, beat }) {
    const b = Math.sin(t * 17);
    both(o, (2.05 + b * 0.14) * k, 0.1);
    o.rz = Math.sin(t * 4) * 0.08 * k;
    m.position.set(b * 0.05, 0.74 + Math.abs(b) * 0.04, 0.44);
    m.rotation.z = b * 0.34 * k;
    if (beat(t * 6)) puff((Math.random() - 0.5) * 0.5, 1.02, 0.45, { n: 2, color: y.note || NOTE[Math.floor(Math.random() * 4)], speed: 0.45, up: y.note ? 0 : 0.5, life: 1.1, size: 0.13, spread: 0.3, gravity: y.note ? 0.8 : 0 });
  },
  show({ m, t, k, o, y, puff, beat }) {
    both(o, 1.12 * k, 0.12);
    o.rz = Math.sin(t * 2.6) * 0.09 * k;
    const hop = y.hop ? Math.abs(Math.sin(t * 9)) * 0.09 : 0;
    m.position.set(0, 0.42 + hop, 0.48);
    m.rotation.set(0, y.spin ? t * y.spin : Math.sin(t * 1.3) * 0.25, y.hop ? Math.sin(t * 9) * 0.2 : 0);
    if (y.nod) {
      const q = Math.max(0, Math.sin(t * 6));
      m.rotation.x = q * 0.16;
      o.rx = q * 0.1 * k;
      if (beat(t * 0.955 - 0.25)) puff(0, 0.72, 0.6, { n: 8, color: '#c98d4b', speed: 0.8, up: 0.5, life: 0.5, size: 0.08, gravity: 2.6 });
    } else if (y.smoke) {
      if (beat(t * 7)) puff(0, 0.88, 0.52, { n: 1, color: '#c9d2e6', speed: 0.12, up: 0.45, life: 1.8, size: 0.24, spread: 0.05, gravity: -0.1 });
    } else if (beat(t * 3)) puff((Math.random() - 0.5) * 0.4, 0.9, 0.5, { n: 1, color: NOTE[Math.floor(Math.random() * 4)], speed: 0.2, up: 0.6, life: 1.4, size: 0.18, spread: 0.2, gravity: -0.05 });
  },
  squeeze({ m, t, k, o, puff, beat }) {
    const b = Math.sin(t * 3.7);
    both(o, 1.1 * k, (0.2 + b * 0.22) * k);
    o.rz = Math.sin(t * 1.85) * 0.14 * k;
    m.position.set(0, 0.3, 0.46);
    m.scale.x *= 1 + b * 0.26;
    if (beat(t * 3.4)) puff((Math.random() - 0.5) * 0.7, 0.8, 0.4, { n: 1, color: NOTE[Math.floor(Math.random() * 4)], speed: 0.3, up: 0.8, life: 1.4, size: 0.2, spread: 0.2, gravity: 0 });
  },
  // 弦楽器。左の羽でかかえて、右の羽でひく
  strum({ m, t, k, o, y, puff, beat }) {
    const b = Math.sin(t * 5.6);
    Object.assign(o, { swingL: 1.15 * k, liftL: 0.12, swingR: (0.95 + b * 0.16) * k, liftR: (0.05 - b * 0.3) * k });
    o.rz = Math.sin(t * 2.8) * 0.09 * k;
    m.position.set(y.tip ? -0.34 * Math.sin(-y.tip) * y.size * 1.1 : 0, y.y ?? 0.34, 0.43);
    m.rotation.set(0, 0, y.tip || Math.sin(t * 2.8) * 0.04);
    if (beat(t * 3)) puff((Math.random() - 0.5) * 0.6, 0.8, 0.45, { n: 1, color: NOTE[Math.floor(Math.random() * 4)], speed: 0.3, up: 0.8, life: 1.4, size: 0.19, spread: 0.2, gravity: 0 });
  },
  drum({ m, t, k, o, puff, beat }) {
    const hit = (s) => Math.max(0, Math.sin(t * 12.5 + s)) ** 2;
    Object.assign(o, { swingL: (0.75 + hit(0) * 0.7) * k, swingR: (0.75 + hit(PI) * 0.7) * k, liftL: 0.02, liftR: 0.02 });
    o.rz = Math.sin(t * 6.25) * 0.05 * k;
    m.position.set(0, 0.12, 0.5);
    if (beat(t * 4)) puff((Math.random() - 0.5) * 0.3, 0.55, 0.5, { n: 2, color: '#ffe3a8', speed: 0.5, up: 0.7, life: 0.6, size: 0.1, spread: 0.1, gravity: 1.4 });
  },
  toss({ m, t, k, o, y, puff, beat }) {
    const b = Math.abs(Math.sin(t * (y.low ? 6 : 4.4)));
    Object.assign(o, { swingL: 0.3 * k, liftL: 0.5 * k, swingR: (1.05 + (y.low ? -b * 0.3 : b * 0.35)) * k, liftR: 0.15 });
    o.rx = -0.06 * b * k;
    m.position.set(-0.24, y.low ? 0.12 + b * 0.3 : 0.38 + b * 0.24, 0.5);
    m.rotation.set(0, 0, y.low ? 0 : Math.sin(t * 8.8) * 0.4);
    if (beat(t * (y.low ? 1.91 : 1.4))) puff(-0.24, 0.8, 0.5, { n: 5, speed: 0.6, up: 0.4, life: 0.6, size: 0.1 });
  },
  swing({ m, t, k, o, puff, beat }) {
    // ふりかぶって、どすん。1.5秒で1回
    const q = (t % 1.5) / 1.5;
    const a = q < 0.55 ? 1 - (1 - q / 0.55) ** 3 : Math.max(0, 1 - ((q - 0.55) / 0.13) ** 2);
    both(o, (0.75 + a * 1.75) * k, 0.02);
    o.rx = (0.24 - a * 0.42) * k;
    m.position.set(0, 0.36 + a * 0.45, 0.4 - a * 0.12);
    m.rotation.set(1.62 - a * 2.02, PI / 2, 0); // 頭の平らな面が地面に当たる向き
    if (beat(t / 1.5 - 0.69 + 1) && t > 0.5) puff(0, 0.1, 1, { n: 22, color: '#e8f3ff', speed: 1.3, up: 0.8, life: 0.7, size: 0.18, spread: 0.3, gravity: 1.6 });
  },
  hug({ m, t, k, o, puff, beat }) {
    both(o, 1.0 * k, -0.42 * k);
    o.rz = Math.sin(t * 3.2) * 0.15 * k;
    o.rx = 0.08 * k;
    m.position.set(0, 0.24, 0.42);
    if (beat(t * 3)) puff((Math.random() - 0.5) * 0.6, 1.05, 0.2, { n: 1, color: '#ff9dbb', speed: 0.15, up: 0.55, life: 1.5, size: 0.24, spread: 0.1, gravity: -0.1 });
  },
  // ここから下は地面や空中。位置はペンギンの足もとから
  // ホッケー: パックを右へ左へ運んで、さいごに前へすべらせる
  dribble({ m, t, k, o, puff, beat }) {
    const { s, body, part } = m.userData;
    const w = Math.min(t * (PI / 0.52), PI * 5.5); // 0.52秒で片道。5往復半で止まる
    const go = clamp((t - 2.95) / 0.75, 0, 1); // すべらせてからの進みぐあい
    const x = Math.sin(w) * 0.2;
    const side = Math.tanh(Math.cos(w) * 3); // つえは、パックを押す側にいる
    const back = clamp((t - 2.7) / 0.25, 0, 1) * (1 - clamp((t - 2.95) / 0.12, 0, 1));
    const push = Math.sin(Math.min(1, go * 1.6) * PI * 0.5) * (1 - clamp((t - 3.8) / 0.5, 0, 1));
    const bx = x - side * 0.09;
    body.position.set(bx / s, ((1 - Math.abs(side)) * 0.05 * (1 - go)) / s, (0.52 - back * 0.08 + push * 0.12) / s);
    body.rotation.set(0, -PI / 2, bx * 1.3, 'ZYX');
    part.scale.setScalar(1.25);
    part.position.set(x / s, 0, (0.74 + (1 - (1 - go) ** 2) * 1.05) / s);
    both(o, (0.95 + push * 0.2) * k, -0.12 * k);
    o.swingL += x * 0.9 * k;
    o.swingR -= x * 0.9 * k;
    o.rx = 0.12 * k;
    o.ry = x * 0.8 * k;
    o.rz = -x * 0.35 * k;
    if (go > 0 && go < 1 && beat(100 + t * 16)) puff(x, 0.04, part.position.z * s - 0.1, { n: 2, color: '#e8f3ff', speed: 0.3, up: 0.3, life: 0.5, size: 0.1, spread: 0.08, gravity: 0.8 });
    if (go === 1 && beat(1000)) puff(x, 0.25, 1.85, { n: 16, speed: 0.9, up: 0.8, life: 0.9, size: 0.13, spread: 0.15 });
  },
  // 雪かき: 前へすべらせてすくい、体ごと横を向いて、わきへふわっとのせる。2.4秒で1回、左右をかえて
  scoop({ m, t, k, o, puff, beat }) {
    const { s, body, part } = m.userData;
    const n = Math.floor(t / 2.4);
    const q = t % 2.4;
    const smooth = (a, b) => {
      const v = clamp((q - a) / (b - a), 0, 1);
      return v * v * (3 - 2 * v);
    };
    const dig = smooth(0.1, 0.8);
    const end = smooth(1.85, 2.35);
    const up = smooth(0.8, 1.15) * (1 - end);
    const yaw = smooth(0.95, 1.5) * (1 - end) * 0.95 * (n % 2 ? -1 : 1);
    const fly = clamp((q - 1.42) / 0.42, 0, 1);
    const tip = smooth(1.35, 1.6) * (1 - end);
    const [y, z] = [up * 0.15, 0.82 + dig * (1 - end) * 0.18 - up * 0.04];
    m.rotation.set(0, yaw, 0);
    body.position.set(0, y / s, z / s);
    body.rotation.set(-0.95 - up * 0.1 + tip * 0.3, 0, 0);
    part.position.set(0, (y * (1 - fly) + Math.sin(fly * PI) * 0.16) / s, (z + fly * 0.42) / s);
    part.rotation.copy(body.rotation);
    part.scale.setScalar(Math.max(0.01, fly < 1 ? dig : 0));
    both(o, (0.8 + up * 0.35) * k, -0.05 * k);
    o.rx = (0.2 * dig * (1 - up) + 0.05) * k;
    o.ry = yaw * k;
    if (q > 0.15 && q < 0.75 && beat(n * 100 + q * 12)) puff((Math.random() - 0.5) * 0.3, 0.06, z + 0.1, { n: 2, color: '#e8f3ff', speed: 0.4, up: 0.4, life: 0.5, size: 0.12, spread: 0.1, gravity: 1.4 });
    if (fly === 1 && beat(n * 100 + 50)) puff(Math.sin(yaw) * 1.42, 0.1, Math.cos(yaw) * 1.42, { n: 16, color: '#f1f7ff', speed: 0.6, up: 0.7, life: 0.8, size: 0.18, spread: 0.2, gravity: 1.5 });
  },
  spin({ m, t, k, o }) {
    both(o, 0.35 * k, (0.7 + Math.abs(Math.sin(t * 5)) * 0.5) * k);
    o.rx = 0.16 * k;
    m.position.set(Math.sin(t * 1.7) * 0.14, 0, 0.85 + Math.cos(t * 1.7) * 0.12);
    m.rotation.set(Math.sin(t * 5) * 0.12, t * 24, Math.cos(t * 5) * 0.12, 'ZXY');
  },
  run({ m, t, k, o, y, puff, beat }) {
    const w = t * 2.5 - 0.6;
    both(o, 0.2, (0.6 + Math.abs(Math.sin(t * 6)) * 0.6) * k);
    o.ry = Math.sin(t * 2.5) * 0.35 * k;
    m.position.set(Math.sin(w) * 0.86, y.waddle ? Math.abs(Math.sin(t * 11)) * 0.03 : 0, Math.cos(w) * 0.86);
    m.rotation.set(0, w + (y.turn ? PI / 2 : 0), y.waddle ? Math.sin(t * 11) * 0.12 : 0, 'YXZ');
    if (y.smoke && beat(t * 8)) puff(Math.sin(w) * 0.86, 0.55, Math.cos(w) * 0.86, { n: 1, color: '#dfe8fa', speed: 0.1, up: 0.5, life: 1.3, size: 0.22, spread: 0.03, gravity: -0.1 });
  },
  ride({ m, t, k, o, y, puff, beat }) {
    const b = Math.sin(t * 6);
    both(o, (0.95 + b * 0.2) * k, 0.1);
    o.up = 0.42 * k;
    o.rx = b * 0.16 * k;
    m.position.set(0, 0, 0.08);
    m.rotation.set(b * 0.16 * k, y.turn, 0, 'XYZ');
    if (beat(t * 1.91)) puff(0, 0.08, 0.5 * Math.sign(b), { n: 5, color: '#e8f3ff', speed: 0.6, up: 0.4, life: 0.7, size: 0.14, spread: 0.4 });
  },
  // 棒のお馬にまたがって、ぴょんぴょん
  hobby({ m, t, k, o, puff, beat }) {
    const b = Math.abs(Math.sin(t * 6));
    both(o, 1.05 * k, 0.05);
    o.up = b * 0.13 * k;
    o.rx = (0.1 - b * 0.12) * k;
    o.ry = Math.sin(t * 1.4) * 0.2 * k;
    m.position.set(0, 0.04 + o.up, 0.1);
    m.rotation.set(0.5 - b * 0.12, 0, 0);
    if (beat(t * 1.91)) puff(0, 0.06, 0.1, { n: 5, color: '#e8f3ff', speed: 0.6, up: 0.4, life: 0.7, size: 0.14, spread: 0.4 });
  },
  fly({ m, t, k, o, y, puff, beat }) {
    const w = t * 2.3 + 0.4;
    both(o, 0.5 * k, (1.0 + Math.sin(t * 9) * 0.45) * k);
    o.ry = Math.sin(t * 2.3) * 0.25 * k;
    m.position.set(Math.sin(w) * 0.72, 0.95 + Math.sin(t * 3.1) * 0.16, Math.cos(w) * 0.72);
    m.rotation.set(0, w + (y.turn || 0), 0.18 + Math.sin(t * 9) * 0.12, 'YXZ');
    if (beat(t * 14)) puff(m.position.x, m.position.y + 0.15, m.position.z, { n: 1, color: NOTE[Math.floor(t * 3) % 4], speed: 0.1, up: 0, life: 1.1, size: 0.16, spread: 0.1, gravity: 0.15 });
  },
};
// おもちゃが、ぽんと出て、すっと消える大きさ
export const toyScale = (m, t, dur) => m.scale.setScalar(m.userData.s * clamp(t * 6, 0.01, 1) * clamp((dur - t) * 5, 0.01, 1));
