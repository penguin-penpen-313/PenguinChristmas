import * as THREE from '../vendor/three.min.js';
import { G, angleDiff, bodyRadius, clamp, ease, paint, twoLines, wideness } from './util.js';
import { ITEM, SLOT } from './data.js';
import { itemModel, outfit, shoeGeometry } from './items3d.js';
import { POSES, TOYS, toyModel, toyScale } from './toys.js';

// 体の形(高さごとの半径)は util.js の bodyRadius
const Y0 = 0.04;
const TEX = 512;
const STRIP = 32; // テクスチャの下端は単色パーツ用の色見本

// phi: 0が正面、±πが背中。y: 高さ。
const px = (phi) => (phi / (Math.PI * 2) + 0.5) * TEX;
const py = (y) => (1 - Math.acos(clamp(1 - (2 * (y - Y0)) / (1 - Y0), -1, 1)) / Math.PI) * (TEX - STRIP);

class Painter {
  constructor(ctx) {
    this.c = ctx;
  }
  fill(color) {
    this.c.fillStyle = color;
    this.c.fillRect(0, 0, TEX, TEX - STRIP);
  }
  // 正面中央をはさんで左右対称な領域。pts=[[y, 半幅phi], ...] を上から下へ。
  front(pts, color) {
    const right = pts.map(([y, p]) => [px(p), py(y)]);
    const left = pts.map(([y, p]) => [px(-p), py(y)]).reverse();
    this.#smooth([...right, ...left], color);
  }
  // 左右それぞれの頬などに置く領域。pts=[[phi, y], ...]
  side(pts, color) {
    this.#smooth(pts.map(([p, y]) => [px(p), py(y)]), color);
    this.#smooth(pts.map(([p, y]) => [px(-p), py(y)]), color);
  }
  #smooth(q, color) {
    const c = this.c;
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < q.length; i++) {
      const a = q[i];
      const b = q[(i + 1) % q.length];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (i === 0) {
        const z = q[q.length - 1];
        c.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2);
      }
      c.quadraticCurveTo(a[0], a[1], m[0], m[1]);
    }
    c.fill();
  }
  // やわらかいぼかし斑(左右対称)
  glow(phi, y, rp, ry, color) {
    const c = this.c;
    for (const s of phi === 0 ? [1] : [1, -1]) {
      c.save();
      c.translate(px(phi * s), py(y));
      c.scale(px(rp) - px(0), Math.abs(py(y + ry) - py(y - ry)) / 2);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, color);
      g.addColorStop(0.55, color);
      g.addColorStop(1, color.slice(0, 7) + '00');
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, 1, 0, 7);
      c.fill();
      c.restore();
    }
  }
  // 線(左右対称)。pts=[[phi, y], ...]
  line(pts, w, color) {
    const c = this.c;
    c.strokeStyle = color;
    c.lineWidth = w;
    c.lineCap = c.lineJoin = 'round';
    for (const s of [1, -1]) {
      const q = pts.map(([p, y]) => [px(p * s), py(y)]);
      c.beginPath();
      c.moveTo(...q[0]);
      for (let i = 1; i < q.length - 1; i++) c.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
      c.lineTo(...q[q.length - 1]);
      c.stroke();
    }
  }
  dots(list, r, color) {
    this.c.fillStyle = color;
    for (const [p, y] of list) {
      this.c.beginPath();
      this.c.arc(px(p), py(y), r, 0, 7);
      this.c.fill();
    }
  }
}

const WHITE = '#fdfbf4';
const BELLY = [[0.63, 0], [0.62, 0.55], [0.55, 0.95], [0.4, 1.15], [0.2, 1.2], [0.07, 1.1], [0.04, 0]];

// ケープ・フンボルト・マゼラン・ガラパゴスに共通の「白い輪と胸の帯」
function banded(p, { black, ring, band, skin, two, thin }) {
  p.front([[0.66, 0], [0.64, 0.7], [0.55, 1.05], [0.4, 1.25], [0.2, 1.3], [0.06, 1.2], [0.04, 0]], WHITE);
  p.line([[0.34, 0.895], [0.85, 0.915], [1.35, 0.83], [1.3, 0.72], [0.85, 0.645], [0.3, 0.62]], ring, WHITE);
  if (two) p.line([[0, 0.585], [0.5, 0.59], [1.0, 0.62], [1.6, 0.64]], 22, black);
  p.line([[0, 0.515], [0.55, 0.505], [0.86, 0.43], [0.95, 0.3], [0.96, 0.14]], band, black);
  if (skin) p.glow(0.36, 0.845, 0.24, 0.05, skin);
  p.dots([[-0.3, 0.4], [0.18, 0.44], [0.42, 0.33], [-0.5, 0.28], [0.05, 0.31], [-0.14, 0.24]], thin ? 2 : 3, black);
}
const crestedBase = (p, face = '#15181f') => {
  p.fill('#222a3a');
  p.front([[1, 3.2], [0.9, 3.2], [0.7, 3.2], [0.64, 3.2], [0.63, 0]], face);
  p.front(BELLY, WHITE);
};

// crest: 目の上から生える飾り羽。[phi,y]=根元、len=長さ、dir=[外,上,前]、droop=先の垂れ
export const SPECIES = [
  { id: 'emperor', ja: 'コウテイペンギン', en: 'Emperor penguin', de: 'Kaiserpinguin', w: 1.08, foot: '#23262d', bill: { len: 0.17, r: 0.036, c: '#23232a', stripe: '#f08a5d' }, eye: '#3a2417', flip: '#2b3442',
    paint(p) {
      p.fill('#39455a');
      p.front([[1, 3.2], [0.9, 3.2], [0.7, 3.2], [0.66, 2.2], [0.62, 1.2], [0.655, 0]], '#14161c');
      p.front(BELLY, WHITE);
      p.glow(0, 0.56, 0.75, 0.09, '#ffe694');
      p.glow(1.12, 0.735, 0.34, 0.085, '#ffc13b');
      p.glow(0.98, 0.665, 0.3, 0.06, '#ffe08a');
    } },
  { id: 'king', ja: 'オウサマペンギン', en: 'King penguin', de: 'Königspinguin', w: 1.0, foot: '#23262d', bill: { len: 0.19, r: 0.032, c: '#23232a', stripe: '#ff8a1f' }, eye: '#5a3015', flip: '#5d6c82',
    paint(p) {
      p.fill('#76869c');
      p.front([[1, 3.2], [0.9, 3.2], [0.7, 3.2], [0.64, 2.2], [0.61, 1.3], [0.655, 0]], '#101217');
      p.front(BELLY, WHITE);
      p.line([[1.18, 0.6], [1.24, 0.45], [1.28, 0.25]], 9, '#1a1d25');
      p.side([[1.0, 0.8], [1.35, 0.79], [1.42, 0.73], [1.12, 0.65], [0.85, 0.63], [0.92, 0.7]], '#ff8c12');
      p.glow(0, 0.585, 0.6, 0.075, '#ff9a24');
    } },
  { id: 'adelie', ja: 'アデリーペンギン', en: 'Adélie penguin', de: 'Adeliepinguin', w: 1.0, foot: '#f0a79a', bill: { len: 0.1, r: 0.04, c: '#3a1f1c', stripe: '#8d4a35' }, eye: '#17181d', ring: '#ffffff', flip: '#1b1f29',
    paint(p) {
      p.fill('#1b1f29');
      p.front([[0.655, 0], [0.64, 0.62], [0.55, 1.0], [0.4, 1.18], [0.2, 1.22], [0.07, 1.1], [0.04, 0]], WHITE);
    } },
  { id: 'gentoo', ja: 'ジェンツーペンギン', en: 'Gentoo penguin', de: 'Eselspinguin', w: 1.02, foot: '#ff9f45', bill: { len: 0.15, r: 0.036, c: '#f0532d', stripe: '#2a1c1c' }, eye: '#4a2b16', flip: '#222838',
    paint(p) {
      p.fill('#222838');
      p.front(BELLY, WHITE);
      p.line([[0.62, 0.865], [0.95, 0.91], [1.25, 0.95], [1.5, 1]], 26, '#ffffff');
      p.dots([[1.7, 0.86], [2.1, 0.9], [1.9, 0.82], [2.4, 0.86], [1.5, 0.8], [2.7, 0.9]], 2.5, '#dfe6f2');
    } },
  { id: 'chinstrap', ja: 'ヒゲペンギン', en: 'Chinstrap penguin', de: 'Zügelpinguin', w: 0.98, foot: '#f2a38f', bill: { len: 0.12, r: 0.036, c: '#1b1b20' }, eye: '#6e3f1c', flip: '#1c212c',
    paint(p) {
      p.fill('#1c212c');
      p.front([[0.87, 0], [0.88, 0.5], [0.84, 1.15], [0.74, 1.4], [0.64, 1.25], [0.5, 1.12], [0.25, 1.2], [0.07, 1.1], [0.04, 0]], WHITE);
      p.line([[1.75, 0.84], [1.2, 0.72], [0.65, 0.665], [0, 0.648]], 7, '#14161c');
    } },
  { id: 'little', ja: 'コガタペンギン', en: 'Little blue penguin', de: 'Zwergpinguin', w: 1.06, foot: '#f6c1b4', bill: { len: 0.11, r: 0.032, c: '#2c3440' }, eye: '#8fa3b8', flip: '#3f6f9c',
    paint(p) {
      p.fill('#4c7fae');
      p.front([[0.76, 0], [0.77, 0.7], [0.7, 1.05], [0.55, 1.1], [0.35, 1.2], [0.12, 1.2], [0.04, 0]], '#f7fafc');
      p.glow(0.75, 0.77, 0.45, 0.05, '#a9c3da');
    } },
  { id: 'yelloweyed', ja: 'キガシラペンギン', en: 'Yellow-eyed penguin', de: 'Gelbaugenpinguin', w: 1.02, foot: '#efa49a', bill: { len: 0.15, r: 0.036, c: '#b3543f', stripe: '#f3c9ad' }, eye: '#ffd23e', flip: '#3b4a5e',
    paint(p) {
      p.fill('#475870');
      p.front([[1, 3.2], [0.9, 3.2], [0.78, 3.2], [0.68, 2.0], [0.66, 0]], '#cdb878');
      p.front(BELLY, WHITE);
      p.line([[0.42, 0.845], [0.9, 0.875], [1.8, 0.88], [3.14, 0.88]], 17, '#ffdf4f');
      for (let i = 0; i < 16; i++) p.line([[0.1 + i * 0.09, 0.97], [0.12 + i * 0.1, 0.925]], 2, '#5b5334');
    } },
  { id: 'african', ja: 'ケープペンギン', en: 'African penguin', de: 'Brillenpinguin', w: 0.98, foot: '#26262b', bill: { len: 0.14, r: 0.042, c: '#1d1d22', stripe: '#8b8f98' }, eye: '#3a2417', flip: '#20242e',
    paint(p) {
      p.fill('#20242e');
      banded(p, { black: '#181b22', ring: 30, band: 13, skin: '#ff9fa8' });
    } },
  { id: 'humboldt', ja: 'フンボルトペンギン', en: 'Humboldt penguin', de: 'Humboldtpinguin', w: 1.02, foot: '#3a3136', bill: { len: 0.15, r: 0.046, c: '#2a2529', stripe: '#f0929a' }, eye: '#8a3b22', flip: '#39414e',
    paint(p) {
      p.fill('#39414e');
      banded(p, { black: '#1e222a', ring: 16, band: 17 });
      p.glow(0, 0.735, 0.34, 0.055, '#f59aa4');
    } },
  { id: 'magellanic', ja: 'マゼランペンギン', en: 'Magellanic penguin', de: 'Magellanpinguin', w: 1.0, foot: '#33343c', bill: { len: 0.14, r: 0.042, c: '#26262c', stripe: '#6d6f78' }, eye: '#6d2f1c', flip: '#272d3a',
    paint(p) {
      p.fill('#272d3a');
      banded(p, { black: '#191c24', ring: 20, band: 12, skin: '#f3b3b0', two: true });
    } },
  { id: 'galapagos', ja: 'ガラパゴスペンギン', en: 'Galápagos penguin', de: 'Galápagos-Pinguin', w: 0.94, foot: '#2e2a2a', bill: { len: 0.15, r: 0.034, c: '#2a2426', stripe: '#e6a08f' }, eye: '#7a4a24', flip: '#3a3532',
    paint(p) {
      p.fill('#3f3936');
      banded(p, { black: '#2a2523', ring: 6, band: 8, thin: true });
      p.front([[0.72, 0], [0.7, 0.35], [0.65, 0.4], [0.62, 0]], '#efe8dc');
    } },
  { id: 'macaroni', ja: 'マカロニペンギン', en: 'Macaroni penguin', de: 'Goldschopfpinguin', w: 1.04, foot: '#f0a08e', bill: { len: 0.16, r: 0.054, c: '#b2492c', stripe: '#f4a9a0' }, eye: '#a12a1c', flip: '#222a3a',
    paint: (p) => crestedBase(p),
    crest: { from: [0.16, 0.9], n: 13, len: 0.27, dir: [0.75, 0.24, -0.65], droop: 0.55, color: '#ff9d1c', fan: 0.5 } },
  { id: 'royal', ja: 'ロイヤルペンギン', en: 'Royal penguin', de: 'Haubenpinguin', w: 1.03, foot: '#f0a08e', bill: { len: 0.16, r: 0.052, c: '#c05a33', stripe: '#f4a9a0' }, eye: '#a12a1c', flip: '#2a3347',
    paint(p) {
      crestedBase(p, '#2a3347');
      p.front([[0.89, 0], [0.89, 0.45], [0.84, 0.95], [0.74, 1.2], [0.65, 1.05], [0.6, 0.9], [0.58, 0]], '#fbf8f0');
    },
    crest: { from: [0.18, 0.905], n: 12, len: 0.25, dir: [0.72, 0.26, -0.7], droop: 0.45, color: '#ffb52b', fan: 0.5 } },
  { id: 'southrock', ja: 'ミナミイワトビペンギン', en: 'Southern rockhopper penguin', de: 'Südlicher Felsenpinguin', w: 0.98, foot: '#f2a99c', bill: { len: 0.12, r: 0.042, c: '#d3542f' }, eye: '#e0281c', flip: '#202839',
    paint: (p) => crestedBase(p),
    crest: { from: [0.36, 0.875], n: 7, len: 0.24, dir: [0.95, 0.3, -0.35], droop: 0.35, color: '#ffe24a', fan: 0.35, spikes: true } },
  { id: 'northrock', ja: 'キタイワトビペンギン', en: 'Northern rockhopper penguin', de: 'Nördlicher Felsenpinguin', w: 0.98, foot: '#f2a99c', bill: { len: 0.12, r: 0.042, c: '#d3542f' }, eye: '#e0281c', flip: '#202839',
    paint: (p) => crestedBase(p),
    crest: { from: [0.38, 0.88], n: 15, len: 0.38, dir: [1.0, 0.3, -0.3], droop: 1.25, color: '#ffd92e', fan: 0.75, spikes: true } },
  { id: 'fiordland', ja: 'フィヨルドランドペンギン', en: 'Fiordland penguin', de: 'Dickschnabelpinguin', w: 1.02, foot: '#f0b0a2', bill: { len: 0.14, r: 0.046, c: '#cf5a35' }, eye: '#7c3b26', flip: '#243350',
    paint(p) {
      crestedBase(p, '#1d2a44');
      for (const y of [0.765, 0.735, 0.705]) p.line([[0.62, y], [0.85, y - 0.006], [1.02, y - 0.02]], 5, '#eef2f7');
    },
    crest: { from: [0.3, 0.87], n: 9, len: 0.26, dir: [0.85, 0.12, -0.6], droop: 0.6, color: '#ffe873', fan: 0.18 } },
  { id: 'snares', ja: 'スネアーズペンギン', en: 'Snares penguin', de: 'Snaresinselpinguin', w: 1.03, foot: '#f0a99a', bill: { len: 0.17, r: 0.054, c: '#a6472c', stripe: '#f7b7b0' }, eye: '#b8341f', flip: '#222c40',
    paint(p) {
      crestedBase(p);
      p.glow(0, 0.74, 0.3, 0.05, '#f6b3ad');
    },
    crest: { from: [0.3, 0.875], n: 7, len: 0.25, dir: [0.85, 0.18, -0.6], droop: 0.5, color: '#ffe13f', fan: 0.2 } },
  { id: 'erect', ja: 'シュレーターペンギン', en: 'Erect-crested penguin', de: 'Kronenpinguin', w: 1.0, foot: '#efab9e', bill: { len: 0.15, r: 0.04, c: '#8d3f2c', stripe: '#f5ede2' }, eye: '#6d3320', flip: '#1f2738',
    paint: (p) => crestedBase(p),
    crest: { from: [0.42, 0.87], n: 12, len: 0.2, dir: [0.55, 1.0, -0.15], droop: -0.1, color: '#fff06a', fan: 0.55, brush: true } },
];

const skins = new Map();
function skin(index) {
  if (skins.has(index)) return skins.get(index);
  const sp = SPECIES[index];
  const cv = document.createElement('canvas');
  cv.width = cv.height = TEX;
  const c = cv.getContext('2d');
  sp.paint(new Painter(c));
  const swatches = [sp.bill.c, sp.bill.stripe || sp.bill.c, sp.eye, '#0c0d11', '#ffffff', sp.ring || tint(sp.flip), sp.flip, WHITE, sp.foot, sp.crest ? sp.crest.color : '#000000', '#1a1d25'];
  swatches.forEach((s, i) => {
    c.fillStyle = s;
    c.fillRect(i * STRIP, TEX - STRIP, STRIP, STRIP);
  });
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
  const s = { mat, body: bodyGeometry(sp), flipL: flipperGeometry(1), flipR: flipperGeometry(-1), foot: footGeometry(), lids: lidGeometry() };
  skins.set(index, s);
  return s;
}
// 黒い顔でも目が沈まないよう、目のふちは体の色を明るくした色にする
function tint(hex) {
  return '#' + new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.3).getHexString();
}

// 単色パーツを色見本の座標に貼り付けながら結合する
class Parts {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
  }
  add(geo, swatch, matrix) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (matrix) g.applyMatrix4(matrix);
    this.p.push(...g.attributes.position.array);
    this.n.push(...g.attributes.normal.array);
    const count = g.attributes.position.count;
    if (swatch === null) this.u.push(...g.attributes.uv.array);
    else {
      for (let i = 0; i < count; i++) {
        const sw = typeof swatch === 'function' ? swatch(g, i - (i % 3)) : swatch;
        this.u.push(((sw + 0.5) * STRIP) / TEX, STRIP / 2 / TEX);
      }
    }
    return this;
  }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    return g;
  }
}
const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

function bodyGeometry(sp) {
  const n = 26;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const y = Y0 + (1 - Y0) * (0.5 - 0.5 * Math.cos((Math.PI * i) / n));
    pts.push(new THREE.Vector2(Math.max(0.0001, bodyRadius(y)), y));
  }
  const lathe = new THREE.LatheGeometry(pts, 28, Math.PI, Math.PI * 2);
  const uv = lathe.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, STRIP / TEX + uv.getY(i) * (1 - STRIP / TEX));
  const pos = lathe.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const k = wideness(pos.getY(i), sp.w);
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
  }
  const b = new Parts().add(lathe, null);

  const b0 = sp.bill;
  const by = 0.752;
  const bz = bodyRadius(by) - 0.025;
  const L = b0.len + 0.025;
  b.add(G.cone(b0.r, L, 10), 0, M(0, by + 0.004, bz + L / 2, Math.PI / 2 + 0.1, 0, 0, 1.05, 1, 0.8));
  b.add(G.cone(b0.r * 0.86, L * 0.82, 10), 1, M(0, by - b0.r * 0.42, bz + L * 0.39, Math.PI / 2 + 0.02, 0, 0, 1.02, 1, 0.55));

  for (const s of [1, -1]) {
    const phi = 0.5 * s;
    const ey = 0.822;
    const r = bodyRadius(ey);
    const x = Math.sin(phi) * r;
    const z = Math.cos(phi) * r;
    const face = (d, sx, sz) => M(x + Math.sin(phi) * d, ey, z + Math.cos(phi) * d, 0, phi, 0, sx, sx, sz);
    b.add(G.sph(0.046, 12, 8), 5, face(-0.006, 1, 0.28));
    b.add(G.sph(0.037, 12, 8), 2, face(0, 1, 0.42));
    b.add(G.sph(0.028, 12, 8), 3, face(0.006, 1, 0.42));
    b.add(G.sph(0.0095, 8, 6), 4, M(x + Math.sin(phi) * 0.016 + 0.008, ey + 0.013, z + Math.cos(phi) * 0.016, 0, 0, 0));
  }
  b.add(G.cone(0.075, 0.16, 6), 10, M(0, 0.1, -0.29 * sp.w, -2.05, 0, 0, 1.2, 1, 0.5));
  if (sp.crest) addCrest(b, sp.crest);
  return b.done();
}

// 寝ているときに目へかぶせる、まぶた
function lidGeometry() {
  const b = new Parts();
  for (const s of [1, -1]) {
    const phi = 0.5 * s;
    const ey = 0.822;
    const on = (d, y, rz, sx, sz) => M(Math.sin(phi) * (bodyRadius(ey) + d), ey + y, Math.cos(phi) * (bodyRadius(ey) + d), 0, phi, rz, sx, sx, sz);
    b.add(G.sph(0.05, 12, 8), 5, on(0.002, 0, 0, 1, 0.56));
    b.add(G.tor(0.029, 0.0065, 6, 12, Math.PI), 3, on(0.025, 0.008, Math.PI, 1, 1));
  }
  return b.done();
}

function addCrest(b, c) {
  const up = new THREE.Vector3(0, 1, 0);
  for (const s of [1, -1]) {
    for (let i = 0; i < c.n; i++) {
      const t = c.n > 1 ? i / (c.n - 1) : 0;
      const phi = (c.from[0] + t * (c.brush ? 1.0 : 0.75)) * s;
      const y = c.from[1] + (c.brush ? 0.012 * t : -0.006 * t);
      const r = bodyRadius(y) - 0.012;
      const root = new THREE.Vector3(Math.sin(phi) * r, y, Math.cos(phi) * r);
      const jitter = ((i * 37) % 11) / 11 - 0.5;
      const dir = new THREE.Vector3(c.dir[0] * s + jitter * c.fan * 0.4, c.dir[1] + (t - 0.4) * -c.fan * (c.brush ? 0.2 : 0.8), c.dir[2] + jitter * c.fan * 0.5).normalize();
      const len = c.len * (0.72 + 0.28 * Math.sin(Math.PI * (0.25 + t * 0.6)));
      // 1本の羽=折れ曲がった細い円錐2つ
      const half = len * 0.52;
      const mid = root.clone().addScaledVector(dir, half);
      const d2 = dir.clone().add(new THREE.Vector3(0, -c.droop, 0)).normalize();
      const thick = c.spikes ? 0.011 : 0.015;
      const seg = (from, d, l, r0, r1) => {
        const q = new THREE.Quaternion().setFromUnitVectors(up, d);
        const g = G.cyl(r1, r0, l, 5);
        b.add(g, 9, new THREE.Matrix4().compose(from.clone().addScaledVector(d, l / 2), q, new THREE.Vector3(1, 1, 1)));
      };
      seg(root, dir, half * 1.04, thick, thick * 0.85);
      seg(mid, d2, len - half, thick * 0.88, 0.001);
    }
  }
  // 飾り羽で背の高さが変わらないよう、頭頂の高さで止める
  for (let i = 1; i < b.p.length; i += 3) if (b.p[i] > 1) b.p[i] = 1;
}

function flipperGeometry(s) {
  const g = G.sph(1, 12, 10);
  g.applyMatrix4(M(0, -0.185, 0, 0, 0, 0, 0.034, 0.2, 0.088));
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = clamp(-pos.getY(i) / 0.385, 0, 1);
    pos.setZ(i, pos.getZ(i) * (1.05 - 0.35 * t) - t * t * 0.03);
  }
  return new Parts()
    .add(g, (q, i) => ((q.attributes.normal.getX(i) + q.attributes.normal.getX(i + 1) + q.attributes.normal.getX(i + 2)) * s > -0.6 ? 6 : 7))
    .done();
}
function footGeometry() {
  const b = new Parts();
  b.add(G.sph(1, 10, 6), 8, M(0, 0.022, 0.05, 0, 0, 0, 0.072, 0.022, 0.09));
  for (const a of [-0.45, 0, 0.45]) b.add(G.sph(1, 7, 5), 8, M(Math.sin(a) * 0.1, 0.02, 0.06 + Math.cos(a) * 0.09, 0, a, 0, 0.024, 0.02, 0.05));
  return b.done();
}

const shadowMat = new THREE.MeshBasicMaterial({ color: '#0a1030', transparent: true, opacity: 0.38, depthWrite: false });
const shadowGeo = new THREE.CircleGeometry(0.33, 20).rotateX(-Math.PI / 2);

function nameTag(text, mine) {
  const cv = document.createElement('canvas');
  const c = cv.getContext('2d');
  const font = (px) => (c.font = `700 ${px}px "Zen Maru Gothic", sans-serif`);
  const wide = (t, px) => (font(px), c.measureText(t).width);
  // 長い名前は2行に。それでも入らなければ字を小さくする
  const lines = wide(text, 44) > 600 ? twoLines(text) : [text];
  let size = 54;
  while (size > 24 && lines.some((l) => wide(l, size) > 600)) size -= 2;
  cv.width = 640;
  cv.height = 36 + 60 * lines.length;
  font(size);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = 13;
  c.strokeStyle = 'rgba(12,18,42,.88)';
  const y = (i) => 50 + i * 60;
  lines.forEach((l, i) => c.strokeText(l, 320, y(i)));
  c.fillStyle = mine ? '#ffdf8a' : '#ffffff';
  lines.forEach((l, i) => c.fillText(l, 320, y(i)));
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false }));
  s.renderOrder = 5;
  s.userData = { w: cv.width / 512, h: cv.height / 512 };
  return s;
}

// 寝ているときの「z」。3つが順に、頭の横からのぼっていく
let zMat = null;
function zSprite() {
  if (!zMat) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 96;
    const c = cv.getContext('2d');
    c.font = '700 92px "Zen Maru Gothic", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 14;
    c.strokeStyle = 'rgba(12,18,42,.88)';
    c.strokeText('z', 48, 40);
    c.fillStyle = '#cfe4ff';
    c.fillText('z', 48, 40);
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    zMat = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false });
  }
  const s = new THREE.Sprite(zMat);
  s.renderOrder = 6;
  return s;
}

const DUR = { __proto__: null, joy: 2.4, eat: 3.0, drink: 3.0, cheers: 3.8, wave: 2.4, bow: 2.2, clap: 2.4, dance: 4.2, lift: 5.6, toy: 3.6, jump: 0.74, roll: 1.7 };
const rollBall = new THREE.SphereGeometry(1, 14, 10); // 雪だるまにのせる雪玉
const rollMat = new THREE.MeshLambertMaterial({ color: '#f1f6ff', emissive: '#3b4669' });
export const ROLL_AT = 1.05; // 雪玉がとどく秒数
const JUMP = [0.1, 0.54, 0.52]; // しゃがむ秒数、足がつく秒数、高さ(メートル)
export const EMOTES = ['wave', 'bow', 'clap', 'dance']; // 表示名は i18n.js の emotes

export class Penguin {
  constructor(species, { name = '', mine = false, keeper = false } = {}) {
    const s = skin(species);
    this.species = species;
    this.root = new THREE.Group();
    this.tilt = new THREE.Group();
    this.root.add(this.tilt);
    this.body = new THREE.Mesh(s.body, s.mat);
    const w = SPECIES[species].w;
    const flipper = (geo, side) => {
      const m = new THREE.Mesh(geo, s.mat);
      m.position.set(side * (0.268 * (1 + (w - 1) * 0.8)), 0.6, 0.01);
      return m;
    };
    this.fl = flipper(s.flipL, 1);
    this.fr = flipper(s.flipR, -1);
    this.tilt.add(this.body, this.fl, this.fr);
    if (!keeper) {
      this.footL = new THREE.Mesh(s.foot, s.mat);
      this.footR = new THREE.Mesh(s.foot, s.mat);
      this.shadow = new THREE.Mesh(shadowGeo, shadowMat);
      this.shadow.position.y = 0.012;
      this.shadow.renderOrder = 1;
      this.root.add(this.footL, this.footR, this.shadow);
    }
    this.hand = new THREE.Group();
    this.hand.position.set(-0.4, 0.3, 0.2);
    this.tilt.add(this.hand);
    this.phase = Math.random() * 6;
    this.clock = Math.random() * 10;
    this.walk = 0;
    this.speed = 0;
    this.heading = 0;
    this.eye = null;
    this.eyeA = this.eyeK = 0;
    this.asleep = false; // true にすると、立ったまま眠る
    this.sleepK = 0;
    this.act = null;
    this.eq = {};
    this.worn = []; // 着ている物の形
    this.tall = 0; // ぼうしの高さ
    if (name) this.setName(name, mine);
  }
  setName(name, mine) {
    this.tag = nameTag(name, mine);
    this.root.add(this.tag);
  }
  get x() {
    return this.root.position.x;
  }
  get z() {
    return this.root.position.z;
  }
  place(x, z, heading = this.heading) {
    this.root.position.set(x, 0, z);
    this.heading = heading;
    this.root.rotation.y = heading;
  }
  // eq = { h:頭, g:めがね, n:首, b:上着, p:ズボン, f:くつ, d:手 } それぞれグッズid
  setEquip(eq = {}) {
    const old = this.eq;
    const now = {};
    for (const k of ['h', 'g', 'n', 'b', 'p', 'f', 'd']) if (SLOT[ITEM[eq[k]]?.use] === k) now[k] = eq[k];
    this.eq = now;
    if (now.d !== old.d) {
      this.hand.clear();
      if (now.d) this.hand.add(itemModel(now.d, 0.36));
    }
    if (now.f !== old.f && this.footL) {
      const s = skin(this.species);
      for (const m of [this.footL, this.footR]) {
        m.geometry = now.f ? shoeGeometry(now.f) : s.foot;
        m.material = now.f ? paint : s.mat;
      }
    }
    if (['h', 'g', 'n', 'b', 'p'].every((k) => now[k] === old[k])) return;
    this.#undress();
    const { body, arms, top } = outfit(now, SPECIES[this.species].w);
    this.tall = top - 1;
    for (const [m, on] of [[body, this.body], [arms?.[0], this.fl], [arms?.[1], this.fr]]) {
      if (!m) continue;
      on.add(m);
      this.worn.push(m);
    }
  }
  #undress() {
    for (const m of this.worn) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    this.worn = [];
  }
  // もともと向いていた方角。グッズを手に入れたときは少しのあいだ画面のほうを向き、終わるとここへ戻る
  get facing() {
    return this.act?.home ?? this.home ?? this.heading;
  }
  // face: しぐさのあいだ向く方角(省略すると今の向きのまま)
  play(kind, itemId, face) {
    const home = this.facing;
    this.stopAct();
    const toy = kind === 'toy' ? TOYS[itemId] : null;
    if (!DUR[kind] || (kind === 'toy' && !toy)) return;
    this.act = { kind, face, toy, t: 0, bites: 0, beat: -1, dur: toy?.dur || DUR[kind] };
    if (kind === 'joy' && Number.isFinite(face)) this.act.home = home;
    else this.home = undefined;
    if (kind === 'roll') {
      this.act.model = new THREE.Mesh(rollBall, rollMat);
      this.tilt.add(this.act.model);
    } else if (toy || ITEM[itemId]) {
      this.act.model = toy ? toyModel(itemId) : itemModel(itemId, { joy: 0.42, lift: 0.5 }[kind] || 0.3);
      (toy?.ground ? this.root : this.tilt).add(this.act.model);
    }
  }
  stopAct() {
    this.act?.model?.removeFromParent();
    this.act = null;
    this.body.rotation.set(0, 0, 0);
    this.tilt.rotation.set(0, 0, 0);
    this.tilt.scale.set(1, 1, 1);
  }
  // ペンギンから見た位置(右・上・前)に光の粒を出す
  #puff(sparks, x, y, z, o) {
    const [s, c] = [Math.sin(this.heading), Math.cos(this.heading)];
    sparks?.emit(this.x + x * c + z * s, this.root.position.y + y, this.z - x * s + z * c, o);
  }
  // sparks を渡すと、食べかすや喜びのきらきらも出す
  update(dt, camera, sparks) {
    this.clock += dt;
    this.walk += (clamp(this.speed / 1.6, 0, 1) - this.walk) * ease(12, dt);
    this.phase += dt * 9.5 * this.walk;
    const w = this.walk;
    const sw = Math.sin(this.phase);
    if (this.speed > 0.1) this.home = undefined;
    const face = this.act ? this.act.face : this.home;
    if (Number.isFinite(face)) this.heading += angleDiff(this.heading, face) * ease(9, dt);
    // eye(カメラの位置)があれば、立ちどまっているあいだ、そちらを向いて見せる。本当の向きは変えない
    this.eyeK += ((this.eye && !this.asleep && this.speed < 0.1 ? 1 : 0) - this.eyeK) * ease(8, dt);
    this.eyeA = this.eye ? Math.atan2(this.eye.x - this.x, this.eye.z - this.z) : this.eyeA;
    this.root.rotation.y = this.heading + (this.eyeK > 0.001 ? angleDiff(this.heading, this.eyeA) * this.eyeK : 0);
    this.tilt.rotation.z = sw * 0.13 * w;
    this.tilt.rotation.y = -sw * 0.07 * w;
    this.body.scale.y = 1;
    const breathe = Math.sin(this.clock * 2.1) * 0.03;
    let lift = 0.46 + breathe + w * 0.25;
    let swing = 0;
    let holdFwd = this.eq.d ? 0.5 : 0;
    let wave = null;
    let step = 0;
    let up = 0; // 足が地面からはなれている高さ
    let pose = null;
    if (this.talk > 0) {
      // しゃべっているあいだ、体が小さくはずむ
      this.talk -= dt;
      this.tilt.rotation.z += Math.sin(this.clock * 9) * 0.05;
      this.body.scale.y = 1 + Math.abs(Math.sin(this.clock * 9)) * 0.025;
    }
    if (this.footL) {
      this.footL.position.set(0.115, Math.max(0, sw) * 0.05 * w, sw * 0.07 * w);
      this.footR.position.set(-0.115, Math.max(0, -sw) * 0.05 * w, -sw * 0.07 * w);
    }
    this.hand.visible = !this.act || this.act.kind === 'jump';
    if (!this.act) this.tilt.rotation.x = 0;
    const nap = this.#sleep(dt, camera);
    lift -= nap * 0.22;
    if (this.act) {
      const a = this.act;
      a.t += dt;
      const fade = clamp(a.t / 0.25, 0, 1) * clamp((a.dur - a.t) / 0.3, 0, 1);
      if (a.kind === 'joy') {
        lift += fade * (1.3 + Math.sin(a.t * 17) * 0.42);
        this.tilt.rotation.y += Math.sin(a.t * 6.5) * 0.4 * fade;
        this.tilt.rotation.z += Math.sin(a.t * 13) * 0.09 * fade;
        holdFwd = 0;
        if (a.model) {
          a.model.position.set(0, 1.12 + Math.sin(a.t * 3) * 0.03, 0);
          a.model.scale.setScalar(a.model.userData.s * clamp(a.t * 5, 0, 1) * clamp((a.dur - a.t) * 5, 0.01, 1));
          a.model.rotation.y = a.t * 2.2;
        }
        if (sparks && Math.random() < dt * 16) sparks.emit(this.x, 1.35, this.z, { n: 2, speed: 0.7, up: 0.5, spread: 0.5, life: 0.8, size: 0.1 });
      } else if (a.kind === 'jump') {
        // うれしいジャンプ。のる・こえるための物ではないので、場所は変わらない
        const [t0, t1, high] = JUMP;
        const q = clamp((a.t - t0) / (t1 - t0), 0, 1);
        up = high * 4 * q * (1 - q);
        const squash = a.t < t0 ? Math.sin((a.t / t0) * Math.PI * 0.5) : a.t > t1 ? 1 - (a.t - t1) / (a.dur - t1) : -0.5 * (1 - q);
        this.tilt.scale.set(1 + squash * 0.07, 1 - squash * 0.13, 1 + squash * 0.07);
        const air = Math.sin(q * Math.PI);
        lift += air * (1.5 + Math.sin(a.t * 34) * 0.35);
        this.tilt.rotation.x = -0.1 * air;
        this.tilt.rotation.z *= 1 - air;
        holdFwd *= 1 - air;
        const land = a.t > t1 ? 1 : 0;
        if (land > a.bites) {
          a.bites = land;
          sparks?.emit(this.x, 0.06, this.z, { n: 9, color: '#e8f3ff', speed: 0.9, up: 0.25, life: 0.6, size: 0.13, spread: 0.35, gravity: 1.5 });
          sparks?.emit(this.x, 0.9, this.z, { n: 5, speed: 0.8, up: 0.5, life: 0.7, size: 0.11, spread: 0.5 });
        }
      } else if (a.kind === 'lift') {
        // 両手で高くかかげて、ゆっくり左右に見せる
        const k = fade * fade * (3 - 2 * fade);
        swing = (2.62 + Math.sin(a.t * 2.4) * 0.05) * k;
        lift = lift * (1 - k) + 0.16 * k;
        holdFwd = 0;
        this.tilt.rotation.y += Math.sin(a.t * 1.7) * (this.eye ? 0.12 : 0.7) * k; // 写真では正面のまま
        this.tilt.rotation.x = -0.07 * k;
        if (a.model) {
          a.model.position.set(0, 0.55 + 0.43 * k + Math.sin(a.t * 2.4) * 0.015, this.eq.h ? 0.42 : 0.3);
          a.model.scale.setScalar(a.model.userData.s * clamp(a.t * 5, 0.01, 1) * clamp((a.dur - a.t) * 5, 0.01, 1));
          a.model.rotation.y = Math.sin(a.t * 1.1) * (this.eye ? 0.15 : 0.5);
        }
        if (sparks && Math.random() < dt * 9) this.#puff(sparks, (Math.random() - 0.5) * 0.7, 1.25, 0.3, { n: 1, speed: 0.35, up: 0.4, spread: 0.4, life: 1, size: 0.13, gravity: 0.2 });
      } else if (a.kind === 'toy') {
        pose = { swingL: 0, swingR: 0, liftL: lift, liftR: lift, rx: 0, ry: 0, rz: 0, up: 0 };
        toyScale(a.model, a.t, a.dur);
        POSES[a.toy.do]({ m: a.model, t: a.t, k: fade, o: pose, y: a.toy,
          puff: (x, y, z, o) => a.dur - a.t > 0.3 && this.#puff(sparks, x, y, z, o),
          beat: (n) => Math.floor(n) > a.beat && ((a.beat = Math.floor(n)), true) });
        this.tilt.rotation.x = pose.rx;
        this.tilt.rotation.y += pose.ry;
        this.tilt.rotation.z += pose.rz;
        up = pose.up;
      } else if (a.kind === 'roll') {
        // 足もとの雪をころころ丸めて、ぽいっとのせる
        const k = clamp(a.t / 0.72, 0, 1);
        const q = clamp((a.t - 0.72) / (ROLL_AT - 0.72), 0, 1);
        const r = 0.05 + 0.12 * k;
        const down = clamp(a.t / 0.2, 0, 1) * (1 - q);
        this.tilt.rotation.x = 0.34 * down - 0.1 * Math.sin(q * Math.PI);
        swing = (0.75 + Math.sin(a.t * 19) * 0.32) * down + 1.9 * Math.sin(q * Math.PI * 0.6) * fade;
        lift = 0.1 + lift * (1 - fade);
        holdFwd = 0;
        a.model.visible = q < 1;
        a.model.scale.setScalar(r);
        a.model.position.set(0, r + 0.02 + q * 0.75 + Math.sin(q * Math.PI) * 0.3, 0.42 + q * 0.75);
        a.model.rotation.x = a.t * 9;
        if (a.t < 0.7 && Math.random() < dt * 22) this.#puff(sparks, (Math.random() - 0.5) * 0.3, 0.08, 0.45, { n: 1, color: '#e8f3ff', speed: 0.5, up: 0.4, life: 0.5, size: 0.13, gravity: 1.6 });
      } else if (a.kind === 'wave') {
        wave = fade * (2.35 + Math.sin(a.t * 11) * 0.38);
        this.tilt.rotation.z -= 0.1 * fade;
      } else if (a.kind === 'bow') {
        // ふかぶかと一礼
        const k = clamp(a.t / 0.5, 0, 1) * clamp((a.dur - a.t) / 0.6, 0, 1);
        this.tilt.rotation.x = 0.62 * k * k * (3 - 2 * k);
        swing = -0.45 * k;
      } else if (a.kind === 'clap') {
        swing = 1.35 * fade;
        lift = lift * (1 - fade) + fade * (-0.12 + Math.abs(Math.sin(a.t * 10)) * 0.6);
        holdFwd = 0;
      } else if (a.kind === 'dance') {
        const s = Math.sin(a.t * 7);
        this.tilt.rotation.z += s * 0.2 * fade;
        const q = clamp((a.t - 1.6) / 1.1, 0, 1);
        this.tilt.rotation.y += q * q * (3 - 2 * q) * Math.PI * 2;
        lift += fade * (0.8 + s * 0.35);
        holdFwd = 0;
        step = s * fade;
        if (sparks && Math.random() < dt * 9) sparks.emit(this.x, 1.1, this.z, { n: 1, color: ['#ffd97a', '#ff8fa8', '#8fdcff'][Math.floor(Math.random() * 3)], speed: 0.5, up: 0.7, spread: 0.7, size: 0.13, gravity: 0.2 });
      } else if (a.kind === 'cheers' && a.t < 1.3) {
        // 乾杯: カップを高くさし出して、かちん
        const k = clamp(a.t / 0.45, 0, 1);
        const clink = Math.exp(-(((a.t - 0.8) / 0.12) ** 2));
        swing = 1.9 * k;
        this.tilt.rotation.x = 0.16 * k + clink * 0.12;
        if (a.model) {
          a.model.position.set(0, 0.55 + 0.32 * k, 0.45 + 0.12 * k + clink * 0.12);
          a.model.rotation.x = 0;
        }
      } else {
        // 食べる・飲む: 3回に分けて口に運ぶ
        const drink = a.kind !== 'eat';
        const t0 = a.kind === 'cheers' ? a.t - 1.3 : a.t;
        const len = (a.kind === 'cheers' ? a.dur - 1.3 : a.dur) / 3;
        const k = (t0 % len) / len;
        const near = Math.sin(Math.min(1, k * 1.5) * Math.PI);
        const bite = Math.min(3, Math.floor(t0 / len + 0.45));
        swing = 0.95 * fade;
        this.tilt.rotation.x = (drink ? -0.2 : 0.14) * near * fade;
        if (a.model) {
          a.model.position.set(0, 0.52 + near * 0.12, 0.47 - near * 0.05);
          a.model.rotation.x = drink ? -near * 0.75 : 0;
          a.model.scale.setScalar(a.model.userData.s * (a.kind === 'eat' ? 1 - 0.29 * bite : 1) * Math.max(0.01, fade));
        }
        if (bite > a.bites) {
          a.bites = bite;
          const hx = Math.sin(this.heading);
          const hz = Math.cos(this.heading);
          sparks?.emit(this.x + hx * 0.45, 0.72, this.z + hz * 0.45, { n: 7, color: a.kind === 'eat' ? '#e8b878' : '#ffffff', speed: 0.45, up: a.kind === 'eat' ? 0.5 : 0.7, life: 0.6, size: 0.07, gravity: a.kind === 'eat' ? 2.4 : -0.2 });
        }
      }
      if (a.t >= a.dur) {
        this.home = a.home;
        this.stopAct();
      }
    }
    this.tilt.position.y = Math.abs(Math.cos(this.phase)) * 0.018 * w + up;
    this.fl.rotation.set(-swing, 0, lift);
    if (pose) {
      this.fl.rotation.set(-pose.swingL, 0, pose.liftL);
      this.fr.rotation.set(-pose.swingR, 0, -pose.liftR);
    } else if (wave === null) this.fr.rotation.set(-swing - holdFwd, 0, -lift - holdFwd * 0.35);
    else this.fr.rotation.set(0, 0, -Math.max(lift, wave));
    if (step && this.footL) {
      this.footL.position.y = Math.max(0, step) * 0.06;
      this.footR.position.y = Math.max(0, -step) * 0.06;
    }
    if (up && this.footL) {
      this.footL.position.y += up;
      this.footR.position.y += up;
    }
    this.shadow?.scale.setScalar(1 - up * 0.5);
    if (this.tag && camera) {
      const d = camera.position.distanceTo(this.root.position);
      const s = clamp(d / 7, 0.55, 2.6) * 1.55;
      const { w, h } = this.tag.userData;
      this.tag.scale.set(s * w, s * h, 1);
      this.top = this.tag.position.y = 1.1 + this.tall + s * (h / 2 - 0.024) + ({ joy: 0.42, lift: 0.52 }[this.act?.kind] || 0) + up;
    }
  }
  // 立ったまま眠る。うつらうつらと前へかたむいては、はっと戻る。戻り値は、眠りの深さ(0〜1)
  #sleep(dt, camera) {
    const on = this.asleep && !this.act && this.speed < 0.1;
    this.sleepK += ((on ? 1 : 0) - this.sleepK) * ease(on ? 2.2 : 9, dt);
    const k = this.sleepK;
    if (k < 0.02) {
      if (this.doze) this.#wake();
      return 0;
    }
    if (!this.doze) {
      const s = skin(this.species);
      this.doze = { t: 0, lids: new THREE.Mesh(s.lids, s.mat), z: [zSprite(), zSprite(), zSprite()] };
      this.body.add(this.doze.lids);
      this.root.add(...this.doze.z);
    }
    const { lids, z } = this.doze;
    const t = (this.doze.t += dt);
    lids.visible = k > 0.35;
    const q = (t % 6.5) / 6.5;
    const nod = q < 0.88 ? (q / 0.88) ** 2 : 1 - (q - 0.88) / 0.12;
    this.tilt.rotation.x += (0.07 + nod * 0.17) * k;
    this.tilt.rotation.z += Math.sin(t * 0.9) * 0.045 * k;
    this.body.scale.y *= 1 + Math.sin(t * 1.9) * 0.018 * k;
    // 画面から見て、いつも頭の右上へのぼるように
    const e = camera?.matrixWorld.elements;
    const a = (e ? Math.atan2(-e[2], e[0]) : 0) - this.root.rotation.y;
    z.forEach((m, i) => {
      const w = t / 3.3 - i / 3;
      const f = w - Math.floor(w);
      const side = 0.3 + f * 0.26 + Math.sin(f * 7 + i) * 0.035;
      m.visible = w > 0;
      m.position.set(Math.cos(a) * side, 0.92 + f * 0.62, -Math.sin(a) * side);
      m.scale.setScalar((0.13 + f * 0.15) * clamp(f * 6, 0.01, 1) * clamp((1 - f) * 4, 0.01, 1) * k);
    });
    return k;
  }
  #wake() {
    this.doze.lids.removeFromParent();
    for (const m of this.doze.z) m.removeFromParent();
    this.doze = null;
  }
  dispose() {
    this.stopAct();
    this.#undress();
    if (this.tag) {
      this.tag.material.map.dispose();
      this.tag.material.dispose();
    }
    this.root.removeFromParent();
  }
}

// エモートのボタン絵。自分のペンギンにそのポーズをさせて撮る。
export function emoteIcons(species, px = 144) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(px, px, false);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9b8a4', 2.2));
  const key = new THREE.DirectionalLight('#fff1da', 2);
  key.position.set(-1.5, 2.5, 3);
  scene.add(key);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 10);
  cam.position.set(0, 0.75, 3.1);
  cam.lookAt(0, 0.55, 0);
  const out = {};
  for (const [kind, at, turn] of [['wave', 0.8, 0.2], ['bow', 1.1, 0.9], ['clap', 1.05, 0.5], ['dance', 1.1, -0.2], ['lift', 1.0, 0]]) {
    const p = new Penguin(species);
    p.shadow.visible = false;
    p.place(0, 0, turn);
    p.play(kind, kind === 'lift' ? 'geschenk' : '');
    p.update(at);
    if (kind === 'lift') p.root.scale.setScalar(0.74); // 頭の上の物まで入るように
    scene.add(p.root);
    r.render(scene, cam);
    out[kind] = r.domElement.toDataURL('image/png');
    p.dispose();
  }
  r.dispose();
  r.forceContextLoss();
  return out;
}
