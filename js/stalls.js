import * as THREE from '../vendor/three.min.js';
import { Batch, G, clamp, starShape } from './util.js';
import { roofs } from './weather.js';
import { STALL, prizesOf } from './data.js';
import { lang, nameOf } from './i18n.js';
import { itemGeometry } from './items3d.js';
import { EMOTES, Penguin } from './penguin.js';

// 出店10軒。時間が来ると、雪けむりの中で1軒ずつ入れかわる。
export const R_STALL = 13;
export const slotAngle = (i) => (i * Math.PI) / 6;
const at = (i, r) => {
  const a = slotAngle(i);
  return { x: Math.sin(a) * r, z: Math.cos(a) * r, a };
};
const FIRST = 2; // 円周12等分の0番は入口、1番は掲示板。出店は2番から
const PI = Math.PI;
const WOODS = ['#6d4526', '#7a4e2b', '#63401f', '#845632'];
const STRIPE = ['#c22a36', '#ffd34d', '#4aa3df'];

// ---------- 店のかたち ----------
// 遊びの店のカウンターと棚。put(グッズ, x, y, z, 大きさ, 向き)
const PROPS = {
  schiess(b) {
    for (const [j, y] of [1.05, 1.48, 1.88].entries()) {
      b.add(G.box(3.7, 0.05, 0.24), '#b07a45', 0, y, -0.9);
      for (let i = 0; i < 7; i++) {
        const x = -1.6 + i * 0.53;
        if (j % 2) b.add(G.ext(starShape(0.15, 0.07), 0.05), '#ffd34d', x, y + 0.17, -0.88, { k: 1.4 });
        else {
          b.add(G.cyl(0.14, 0.14, 0.04, 14), '#fff4e2', x, y + 0.17, -0.88, { r: [PI / 2, 0, 0], k: 1.3 });
          b.add(G.cyl(0.07, 0.07, 0.05, 12), '#c22a36', x, y + 0.17, -0.87, { r: [PI / 2, 0, 0], k: 1.3 });
        }
      }
    }
    for (const x of [-1.5, -0.8]) b.add(G.box(0.07, 0.07, 0.8), '#3a2414', x, 0.9, 0.95, { r: [0, 0.5, 0] });
  },
  ring(b) {
    for (let i = 0; i < 9; i++) {
      const [x, z] = [-1.7 + (i % 3) * 0.42, 0.68 + Math.floor(i / 3) * 0.2];
      b.add(G.cyl(0.02, 0.025, 0.24, 6), '#fff4e2', x, 0.95, z);
      if (i % 4 === 0) b.add(G.tor(0.09, 0.018, 5, 14), STRIPE[i % 3], x, 0.88, z, { r: [PI / 2, 0, 0] });
    }
    for (let i = 0; i < 6; i++) b.add(G.tor(0.2, 0.03, 6, 18), STRIPE[i % 3], -1.5 + i * 0.6, 1.55 + (i % 2) * 0.25, -0.98, { k: 1.3 });
  },
  teich(b, put) {
    b.add(G.cyl(0.56, 0.5, 0.26, 24), '#8a5a30', -1.25, 0.96, 0.95);
    b.add(G.tor(0.56, 0.035, 6, 26), '#c22a36', -1.25, 1.08, 0.95, { r: [PI / 2, 0, 0] });
    b.add(G.cyl(0.53, 0.53, 0.02, 24), '#4fb4e8', -1.25, 1.09, 0.95, { k: 1.3 });
    for (let i = 0; i < 6; i++) b.add(G.sph(0.07, 8, 6), i % 3 ? '#ff5a2c' : '#2b2e38', -1.25 + Math.cos(i * 1.1) * 0.3, 1.11, 0.95 + Math.sin(i * 1.1) * 0.28, { s: [1.7, 0.5, 0.8], r: [0, i * 1.9, 0] });
    for (let i = 0; i < 5; i++) {
      b.add(G.tor(0.15, 0.018, 5, 18), STRIPE[i % 3], -1.5 + i * 0.75, 1.72, -0.98, { k: 1.3 });
      b.add(G.cyl(0.14, 0.14, 0.008, 16), '#fff8ea', -1.5 + i * 0.75, 1.72, -0.98, { r: [PI / 2, 0, 0], k: 1.2 });
      b.add(G.cyl(0.015, 0.015, 0.26, 5), STRIPE[i % 3], -1.5 + i * 0.75, 1.44, -0.98);
    }
    put('beutel', -0.45, 1.5, -0.95, 0.42);
    put('beutel', 0.45, 1.5, -0.95, 0.42);
  },
  turm(b, put) {
    const c = ['#c22a36', '#ffd34d', '#4aa3df', '#2f9a5f', '#ff8fb0'];
    for (const [x, n, o] of [[-1.6, 5, 0], [-0.9, 3, 2]]) {
      for (let i = 0; i < n; i++) b.add(G.cyl(0.2, 0.2, 0.1, 18), c[(i + o) % 5], x, 0.9 + i * 0.105, 0.95, { k: 1.15 });
      put('schneem', x, 0.85 + n * 0.105, 0.95, 0.42);
    }
    for (let i = 0; i < 4; i++) put(i % 2 ? 'schneem' : 'matrj', -1.4 + i * 0.93, 1.52, -0.9, 0.46);
    b.add(G.box(3.4, 0.05, 0.3), '#b07a45', 0, 1.5, -0.9);
  },
  keks(b, put) {
    b.add(G.box(1.3, 0.03, 0.62), '#c9d3dc', -1.2, 0.86, 0.95);
    for (let i = 0; i < 8; i++) {
      const [x, z] = [-1.65 + (i % 4) * 0.3, 0.8 + Math.floor(i / 4) * 0.3];
      if (i % 2) b.add(G.ext(starShape(0.12, 0.06), 0.03), '#d99a4a', x, 0.89, z, { r: [PI / 2, 0, i] });
      else b.add(G.cyl(0.12, 0.12, 0.03, 16), '#c98a3f', x, 0.89, z);
    }
    b.add(G.box(3.4, 0.05, 0.3), '#b07a45', 0, 1.5, -0.9);
    for (let i = 0; i < 6; i++) put(['keksm', 'kekst', 'ausst'][i % 3], -1.5 + i * 0.6, 1.53, -0.9, 0.44);
  },
  dose(b) {
    b.add(G.box(3.4, 0.05, 0.36), '#b07a45', 0, 1.15, -0.85);
    for (const cx of [-1.05, 0.9]) for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) {
      const [x, y] = [cx + (i - (3 - r) / 2) * 0.24, 1.29 + r * 0.24];
      b.add(G.cyl(0.105, 0.105, 0.23, 14), STRIPE[(i + r) % 3], x, y, -0.85, { k: 1.2 });
      b.add(G.cyl(0.107, 0.107, 0.05, 14), '#e8eef4', x, y, -0.85);
    }
    for (let i = 0; i < 7; i++) b.add(G.sph(0.1, 9, 7), '#f7fbff', -1.75 + (i % 4) * 0.2 + (i > 3 ? 0.1 : 0), 0.93 + (i > 3 ? 0.14 : 0), 0.95);
  },
  lukas(b, put) {
    // 店の横に立つ、力だめしの柱
    b.at(-2.45, 0, 1.25);
    b.add(G.box(0.5, 0.12, 0.6), '#5a381d', 0, 0.06, 0.1);
    b.add(G.box(0.34, 3.7, 0.1), '#b8232f', 0, 1.9, 0);
    b.add(G.box(0.12, 3.4, 0.12), '#fff4e2', 0, 1.85, 0.02);
    for (let i = 0; i < 8; i++) b.add(G.box(0.3, 0.03, 0.12), '#ffd34d', 0, 0.5 + i * 0.4, 0.02, { k: 1.2 });
    b.add(G.sph(0.2, 14, 9), '#ffd34d', 0, 3.9, 0.04, { k: 1.6 });
    b.add(G.cyl(0.13, 0.13, 0.07, 12), '#23293c', 0, 1.0, 0.09, { r: [PI / 2, 0, 0] });
    for (let i = 0; i < 6; i++) b.add(G.sph(0.045, 6, 5), i % 2 ? '#ffb93c' : '#ff5a48', i % 2 ? 0.19 : -0.19, 0.7 + i * 0.52, 0.07, { k: 2.2 });
    b.at();
    for (let i = 0; i < 3; i++) put('holzh', -1.6 + i * 0.5, 0.84, 0.92, 0.56, 0.2);
    b.add(G.box(3.4, 0.05, 0.3), '#b07a45', 0, 1.5, -0.9);
    for (let i = 0; i < 4; i++) put(i % 2 ? 'medaille' : 'pokal', -1.35 + i * 0.9, 1.53, -0.9, 0.48);
  },
  wichtel(b, put) {
    for (let i = 0; i < 4; i++) {
      const x = -1.72 + i * 0.42;
      b.add(G.box(0.34, 0.26, 0.3), '#a5493c', x, 0.96, 0.95);
      b.add(G.box(0.39, 0.06, 0.35), '#eaf2ff', x, 1.1, 0.95);
      if (i % 2) put(i > 1 ? 'frech' : 'wichtel', x, 1.02, 0.95, 0.44);
    }
    b.add(G.box(3.4, 0.05, 0.3), '#b07a45', 0, 1.5, -0.9);
    for (let i = 0; i < 6; i++) put(['wichtel', 'pilzh', 'frech'][i % 3], -1.5 + i * 0.6, 1.53, -0.9, 0.46);
  },
  los(b) {
    for (let i = 0; i < 24; i++) {
      const [x, y] = [-1.75 + (i % 8) * 0.5, 1.05 + Math.floor(i / 8) * 0.42];
      b.add(G.box(0.42, 0.35, 0.04), ['#c22a36', '#2f7d4f', '#24508c', '#d9a22e'][(i * 3 + Math.floor(i / 8)) % 4], x, y, -1.0, { k: 1.3 });
      b.add(G.ext(starShape(0.08, 0.035), 0.02), '#fff4e2', x, y, -0.96, { k: 1.4 });
    }
  },
  faden(b, put) {
    // 天井の棒から、たくさんのリボンが下がっている
    const c = ['#e0283c', '#ffd34d', '#4aa3df', '#2f9a5f', '#ff8fb0', '#b58cff'];
    b.add(G.cyl(0.04, 0.04, 3.9, 8), '#b07a45', 0, 2.02, 0.62, { r: [0, 0, PI / 2] });
    for (let i = 0; i < 17; i++) {
      const x = -1.85 + i * 0.231;
      if (Math.abs(x) < 0.5) continue; // 店員さんの前はあける
      b.add(G.box(0.05, 0.75 + (i % 3) * 0.1, 0.012), c[i % 6], x, 1.62 - (i % 3) * 0.05, 0.64 + (i % 2) * 0.05, { k: 1.2 });
    }
    b.add(G.box(3.4, 0.05, 0.3), '#b07a45', 0, 1.2, -0.9);
    for (let i = 0; i < 6; i++) put(['geschenk', 'kranich', 'geschenk'][i % 3], -1.5 + i * 0.6, 1.23, -0.9, 0.44);
  },
  rad(b) {
    for (let i = 0; i < 12; i++) {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.lineTo(Math.cos((i / 6) * PI) * 0.58, Math.sin((i / 6) * PI) * 0.58);
      s.absarc(0, 0, 0.58, (i / 12) * PI * 2, ((i + 1) / 12) * PI * 2, false);
      b.add(G.ext(s, 0.05), ['#c22a36', '#fff4e2', '#2f7d4f', '#ffd34d'][i % 4], -1.2, 1.5, 0.85, { k: 1.15 });
      const a = (i / 12) * PI * 2;
      b.add(G.sph(0.035, 6, 5), '#ffd98a', -1.2 + Math.cos(a) * 0.6, 1.5 + Math.sin(a) * 0.6, 0.87, { k: 2.2 });
    }
    b.add(G.sph(0.09, 10, 7), '#ffd34d', -1.2, 1.5, 0.89, { k: 1.2 });
    b.add(G.cone(0.08, 0.2, 4), '#c22a36', -1.2, 2.14, 0.89, { r: [PI, 0, 0], k: 1.3 });
    b.add(G.box(0.1, 0.7, 0.08), '#5a381d', -1.2, 1.15, 0.78);
  },
};

function stallGeometry(s, stock) {
  const b = new Batch();
  b.add(G.box(4.3, 0.1, 2.3), '#4a2e18', 0, 0.05, 0);
  for (let i = 0; i < 8; i++) b.add(G.box(0.53, 2.3, 0.06), WOODS[(i * 3) % 4], -1.86 + i * 0.53, 1.2, -1.06, { k: 1.25 });
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) b.add(G.box(0.06, 1.5, 0.52), WOODS[(i + 1) % 4], sx * 2.08, 0.8, -0.8 + i * 0.52);
    for (const z of [-1.02, 1.0]) b.add(G.box(0.13, 2.4, 0.13), '#4f3119', sx * 2.05, 1.25, z);
    b.add(G.ext(new THREE.Shape([new THREE.Vector2(-1.2, 0), new THREE.Vector2(1.2, 0), new THREE.Vector2(0, 0.62)]), 0.06), '#6d4526', sx * 2.08, 2.4, 0, { r: [0, PI / 2, 0] });
  }
  for (let i = 0; i < 8; i++) b.add(G.box(0.52, 0.72, 0.06), WOODS[(i * 5 + 1) % 4], -1.83 + i * 0.523, 0.42, 1.0);
  b.add(G.box(4.35, 0.08, 0.66), '#b07a45', 0, 0.8, 0.88);
  // 屋根(板+雪)
  for (const sz of [-1, 1]) {
    b.add(G.box(4.8, 0.07, 1.72), '#5a381d', 0, 2.75, sz * 0.75, { r: [sz * 0.44, 0, 0] });
    b.add(G.box(4.72, 0.13, 1.6), '#eaf2ff', 0, 2.85, sz * 0.72, { r: [sz * 0.44, 0, 0] });
  }
  b.add(G.cyl(0.12, 0.12, 4.72, 8), '#f6faff', 0, 3.17, 0, { r: [0, 0, PI / 2] });
  for (let i = 0; i < 9; i++) b.add(G.sph(0.13, 7, 5), '#f6faff', -2.1 + i * 0.52, 2.46, 1.53, { s: [1.5, 0.7 + (i % 3) * 0.2, 0.8] });
  // しま模様の日よけ
  for (let i = 0; i < 14; i++) {
    const x = -2.02 + i * 0.311;
    const c = s.colors[i % 2];
    b.add(G.box(0.311, 0.26, 0.03), c, x, 2.27, 1.5, { k: 1.15 });
    b.add(G.cyl(0.1555, 0.1555, 0.03, 12), c, x, 2.14, 1.5, { r: [PI / 2, 0, 0], k: 1.15 });
  }
  // もみの飾りと豆電球
  for (let i = 0; i < 22; i++) {
    const x = -2.1 + i * 0.2;
    b.add(G.cone(0.09, 0.26, 5), i % 2 ? '#2e7a4a' : '#256640', x, 2.44 - Math.abs(Math.sin(i * 0.57)) * 0.05, 1.56, { r: [0, 0, 1.3 + (i % 3) * 0.2] });
    if (i % 3 === 1) b.add(G.sph(0.045, 6, 5), i % 2 ? '#ffb93c' : '#ff5a48', x, 2.39, 1.62, { k: 2.2 });
  }
  // 店内のランプ
  for (const x of [-1.2, 1.2]) {
    b.add(G.cyl(0.01, 0.01, 0.3, 4), '#222222', x, 2.25, 0.3);
    b.add(G.sph(0.09, 8, 6), '#ffd27a', x, 2.06, 0.3, { k: 2.6 });
  }
  const put = (id, x, y, z, size, ry = 0) => b.add(itemGeometry(id), null, x, y, z, { s: size, r: [0, ry, 0] });
  if (PROPS[s.id]) {
    PROPS[s.id](b, put);
    // 景品はカウンターの右がわに
    const prizes = prizesOf(s.id);
    const n = Math.min(prizes.length, 5);
    for (let i = 0; i < n; i++) put(prizes[i], 0.62 + (n > 1 ? i / (n - 1) : 0.5) * 1.2, 0.84, 0.86 + (i % 2) * 0.16, n > 3 ? 0.4 : 0.52, -0.3);
  } else {
    // カウンターに8つ、うしろの棚に6つ。店員さんの前はあけておく
    for (let i = 0; i < 8; i++) put(stock[i % stock.length], (i < 4 ? -1.78 : 0.42) + (i % 4) * 0.45, 0.84, 0.88 + (i % 2) * 0.1, 0.4, (i % 3) * 0.3 - 0.3);
    for (const x of [-1.25, 1.25]) {
      b.add(G.box(1.3, 0.05, 0.3), '#b07a45', x, 1.5, -0.88);
      for (let i = 0; i < 3; i++) put(stock[(8 + i + (x > 0 ? 3 : 0)) % stock.length], x - 0.42 + i * 0.42, 1.53, -0.88, 0.36);
    }
  }
  b.add(G.box(3.1, 0.66, 0.07), '#3b2413', 0, 2.86, 1.62);
  return b.geometry();
}

// ---------- 看板 ----------
// 1枚の絵に12こま。0〜9は出店、10は入口の門、11は雪の日のそり屋
export class Signs {
  constructor() {
    this.cv = document.createElement('canvas');
    this.cv.width = 1024;
    this.cv.height = 1152;
    this.c = this.cv.getContext('2d');
    this.map = new THREE.CanvasTexture(this.cv);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.map });
    this.now = new Array(10).fill(null);
  }
  plane(i, w, h) {
    const q = new THREE.PlaneGeometry(w, h);
    const uv = q.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setXY(k, (uv.getX(k) + (i % 2)) / 2, 1 - (Math.floor(i / 2) + 1 - uv.getY(k)) / 6);
    return q;
  }
  #board(i, color) {
    const { c } = this;
    const [x, y] = [(i % 2) * 512, Math.floor(i / 2) * 192];
    c.fillStyle = color;
    c.fillRect(x, y, 512, 192);
    c.strokeStyle = '#ffe2a3';
    c.lineWidth = 5;
    c.strokeRect(x + 10, y + 12, 492, 168);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    return [x + 256, y];
  }
  // 大きなドイツ語の下に、選んでいる言語の名前。ドイツ語のときは1行だけ
  #words(big, small, x, y, s1, s2) {
    const { c } = this;
    const fit = (text, font, size, py, max) => {
      do c.font = font.replace('$', size);
      while (c.measureText(text).width > max && (size -= 2) > 12);
      c.fillText(text, x, py);
    };
    c.fillStyle = '#fff6e0';
    fit(big, '700 $px "Grenze Gotisch", serif', s1, y + (small ? 70 : 98), 460);
    c.fillStyle = '#ffe2a3';
    if (small) fit(small, '700 $px "Kaisei Decol", serif', s2, y + 142, 450);
    this.map.needsUpdate = true;
  }
  set(i, s) {
    this.now[i] = s;
    const [x, y] = this.#board(i, s.id === 'los' ? s.colors[1] : s.colors[0]);
    this.#words(s.de, lang === 'de' ? '' : nameOf(s), x, y, 88, 48);
  }
  draw() {
    this.now.forEach((s, i) => s && this.set(i, s));
    const [x, y] = this.#board(10, '#17483a');
    this.#words('Weihnachtsmarkt', { ja: 'ペンギンのクリスマスマーケット', en: 'Penguin Christmas Market', de: 'der Pinguine' }[lang], x, y, 80, 40);
  }
}

// ---------- 店のならびと入れかえ ----------
const SHUT = 0.5; // 店じまいの秒数
const OPEN = 0.75; // 新しい店が出てくる秒数
export class Stalls {
  constructor(scene, sparks, signs) {
    Object.assign(this, { scene, sparks, signs });
    this.ready = new Map(); // 前もって作っておいた店
    this.guest = null; // 雪の日のそり屋の店員さん(snowday.js)
    this.rows = Array.from({ length: 10 }, (_, i) => {
      const p = at(i + FIRST, R_STALL);
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = p.a + PI;
      g.add(new THREE.Mesh(signs.plane(i, 3.0, 0.56).translate(0, 2.86, 1.665), signs.mat));
      scene.add(g);
      return { i, g, p, stall: null, spot: { ...at(i + FIRST, 10.9), r: 1.9, kind: 'stall', stall: null }, next: null, t: 0, wait: 0 };
    });
  }
  get spots() {
    return this.rows.map((r) => r.spot);
  }
  slotOf(id) {
    return this.rows.find((r) => r.stall?.id === id);
  }
  #geometry(id, stock) {
    const key = `${id}:${stock?.join()}`;
    if (!this.ready.has(key)) this.ready.set(key, stallGeometry(STALL[id], stock));
    return key;
  }
  // つぎの回の店を、入れかえの前に1軒ずつ作っておく(いちどに作ると画面が止まるため)。作る物がなければ false
  prepare({ ids, stock }) {
    for (const id of ids) {
      if (this.ready.has(`${id}:${stock[id]?.join()}`)) continue;
      this.#geometry(id, stock[id]);
      return true;
    }
    return false;
  }
  // quiet=true なら演出なしで、すぐにならべる
  set({ ids, stock }, quiet) {
    ids.forEach((id, i) => {
      const r = this.rows[i];
      r.next = { id, stock: stock[id] };
      if (quiet) this.#put(r);
      else {
        r.t = 0;
        r.wait = 0.2 + i * 0.55;
      }
    });
    if (quiet) this.#tidy();
  }
  #put(r) {
    const { id, stock } = r.next;
    const s = STALL[id];
    r.next = null;
    if (r.mesh) r.g.remove(r.mesh);
    r.key = this.#geometry(id, stock);
    r.mesh = new THREE.Mesh(this.ready.get(r.key), roofs);
    r.g.add(r.mesh);
    r.stall = r.spot.stall = s;
    this.signs.set(r.i, s);
    r.keeper?.dispose();
    const k = new Penguin(s.keeper, { keeper: true });
    k.place(r.p.x * (1 - 0.12 / R_STALL), r.p.z * (1 - 0.12 / R_STALL), r.p.a + PI);
    k.root.position.y = 0.42; // カウンターの中の台
    k.setEquip(s.wear || (r.i % 3 === 0 ? { h: 'muetze' } : r.i % 3 === 1 ? { n: 'schal' } : { h: 'ohren' }));
    this.scene.add(k.root);
    r.keeper = k;
  }
  // もう出ていない店の形を捨てる
  #tidy() {
    const used = new Set(this.rows.map((r) => r.key));
    for (const [key, g] of this.ready) {
      if (used.has(key)) continue;
      g.dispose();
      this.ready.delete(key);
    }
  }
  get busy() {
    return this.rows.some((r) => r.next || r.t);
  }
  // (x, z) から reach メートルより近い、いちばん近くの店員さん。戻り値は { d:距離, keeper } か null
  keeperNear(x, z, reach) {
    let best = null;
    for (const { keeper } of [...this.rows, { keeper: this.guest?.() }]) {
      const d = keeper ? Math.hypot(keeper.x - x, keeper.z - z) : Infinity;
      if (d < (best?.d ?? reach)) best = { d, keeper };
    }
    return best;
  }
  // だれかが (x, z) でしぐさをしたら、いちばん近い店員さんが同じしぐさを返す
  greet(x, z, kind) {
    const near = this.keeperNear(x, z, 5.2);
    if (!near) return;
    const back = { drink: 'cheers', cheers: 'cheers', joy: 'clap', lift: 'clap', toy: 'clap', eat: 'bow' }[kind] || kind;
    if (!EMOTES.includes(back) && back !== 'cheers' && back !== 'jump') return;
    near.keeper.reply = { back, wait: 0.5 + Math.random() * 0.35 };
  }
  update(dt, focus) {
    for (const r of this.rows) {
      if (r.next && (r.wait -= dt) < 0 && !r.t) r.t = 0.001;
      if (r.t) this.#swap(r, dt);
      if (r.keeper) this.#keep(r.keeper, dt, focus);
    }
    const g = this.guest?.();
    if (g) this.#keep(g, dt, focus);
  }
  #swap(r, dt) {
    const was = r.t;
    r.t += dt;
    const puff = (n, y, speed) => this.sparks.emit(r.p.x * 0.93, y, r.p.z * 0.93, { n, color: '#e8f3ff', speed, up: 0.7, life: 1.4, size: 0.34, spread: 3, gravity: 0.5 });
    if (was <= 0.001) puff(50, 1.4, 1.6);
    let [y, w] = [1, 1];
    if (r.t < SHUT) {
      const k = r.t / SHUT;
      y = Math.max(0.02, 1 - k * k);
      w = 1 + 0.06 * Math.sin(k * PI);
    } else {
      if (r.next) {
        this.#put(r);
        puff(70, 0.8, 2.4);
        this.onSwap?.(r.stall);
      }
      const k = clamp((r.t - SHUT) / OPEN, 0, 1);
      y = Math.max(0.02, 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2);
      w = 1 + (1 - y) * 0.06;
      if (k >= 1) {
        r.t = 0;
        [y, w] = [1, 1];
        if (!this.busy) this.#tidy();
      }
    }
    r.g.scale.set(w, y, w);
    r.keeper?.root.scale.setScalar(clamp(y, 0.02, 1.2));
  }
  #keep(k, dt, focus) {
    const dx = focus.x - k.x;
    const dz = focus.z - k.z;
    const base = k.base ?? Math.atan2(-k.x, -k.z);
    const close = Math.hypot(dx, dz) < 5;
    const want = close ? Math.atan2(dx, dz) : base;
    if (k.reply && (k.reply.wait -= dt) < 0) {
      // しぐさのお返し
      k.play(k.reply.back, k.reply.back === 'cheers' ? 'gluehwein' : '');
      this.sparks.emit(k.x, 1.7, k.z, { n: 9, color: '#ffd0dc', speed: 0.6, up: 0.6, life: 1.1, size: 0.13, spread: 0.4, gravity: 0 });
      k.reply = null;
      k.wait = 4 + Math.random() * 4;
    }
    // 近づくと、手をふる・おじぎ・拍手・おどるのどれかで迎える。そばにいるあいだも、ときどき
    if (!close) k.wait = 0.2 + Math.random() * 0.5;
    else if (!k.act && !k.reply && (k.wait -= dt) < 0) {
      k.last = EMOTES.filter((e) => e !== k.last)[Math.floor(Math.random() * (k.last ? EMOTES.length - 1 : EMOTES.length))];
      k.play(k.last);
      k.wait = 3.5 + Math.random() * 5;
    }
    const off = clamp(Math.atan2(Math.sin(want - base), Math.cos(want - base)), -0.8, 0.8);
    k.heading += Math.atan2(Math.sin(base + off - k.heading), Math.cos(base + off - k.heading)) * Math.min(1, dt * 4);
    k.update(dt);
  }
}
