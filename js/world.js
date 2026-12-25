import * as THREE from '../vendor/three.min.js';
import { Batch, G, clamp, dotMaterial, paint, seeded, starShape } from './util.js';
import { ITEMS, STALLS } from './data.js';
import { itemGeometry } from './items3d.js';
import { Penguin } from './penguin.js';

// 広場は円形。中心にツリー、円周12等分の0番が入口、1番が掲示板、2〜11番が出店。
export const R_STALL = 13;
const R_WALK = 11.25;
const R_TREE = 3.3;
const TREE_H = 9.6;
export const SPAWN = { x: 0, z: 15.2 };

export const slotAngle = (i) => (i * Math.PI) / 6;
const at = (i, r) => {
  const a = slotAngle(i);
  return { x: Math.sin(a) * r, z: Math.cos(a) * r, a };
};
export const treeRadius = (y) => clamp(2.75 * (1 - (y - 0.7) / (TREE_H - 0.5)), 0, 2.75);

const solids = []; // 歩けない円 {x,z,r}

// 歩いた先を、入れる場所まで押し戻す
export function walkable(x, z) {
  if (z > R_WALK - 0.4 && Math.abs(x) < 1.6) {
    x = clamp(x, -1.35, 1.35);
    z = Math.min(z, 15.8);
  } else {
    const r = Math.hypot(x, z);
    if (r > R_WALK) {
      x *= R_WALK / r;
      z *= R_WALK / r;
    }
  }
  for (const s of solids) {
    const dx = x - s.x;
    const dz = z - s.z;
    const d = Math.hypot(dx, dz) || 0.001;
    if (d < s.r) {
      x = s.x + (dx / d) * s.r;
      z = s.z + (dz / d) * s.r;
    }
  }
  return [x, z];
}

const WOODS = ['#6d4526', '#7a4e2b', '#63401f', '#845632'];

function stall(b, s, signIndex, signs) {
  const p = at(s.slot, R_STALL);
  b.at(p.x, 0, p.z, p.a + Math.PI);
  b.add(G.box(4.3, 0.1, 2.3), '#4a2e18', 0, 0.05, 0);
  for (let i = 0; i < 8; i++) b.add(G.box(0.53, 2.3, 0.06), WOODS[(i * 3) % 4], -1.86 + i * 0.53, 1.2, -1.06, { k: 1.25 });
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) b.add(G.box(0.06, 1.5, 0.52), WOODS[(i + 1) % 4], sx * 2.08, 0.8, -0.8 + i * 0.52);
    for (const z of [-1.02, 1.0]) b.add(G.box(0.13, 2.4, 0.13), '#4f3119', sx * 2.05, 1.25, z);
    b.add(G.ext(new THREE.Shape([new THREE.Vector2(-1.2, 0), new THREE.Vector2(1.2, 0), new THREE.Vector2(0, 0.62)]), 0.06), '#6d4526', sx * 2.08, 2.4, 0, { r: [0, Math.PI / 2, 0] });
  }
  for (let i = 0; i < 8; i++) b.add(G.box(0.52, 0.72, 0.06), WOODS[(i * 5 + 1) % 4], -1.83 + i * 0.523, 0.42, 1.0);
  b.add(G.box(4.35, 0.08, 0.66), '#b07a45', 0, 0.8, 0.88);
  // 屋根(板+雪)
  for (const sz of [-1, 1]) {
    b.add(G.box(4.8, 0.07, 1.72), '#5a381d', 0, 2.75, sz * 0.75, { r: [sz * 0.44, 0, 0] });
    b.add(G.box(4.72, 0.13, 1.6), '#eaf2ff', 0, 2.85, sz * 0.72, { r: [sz * 0.44, 0, 0] });
  }
  b.add(G.cyl(0.12, 0.12, 4.72, 8), '#f6faff', 0, 3.17, 0, { r: [0, 0, Math.PI / 2] });
  for (let i = 0; i < 9; i++) b.add(G.sph(0.13, 7, 5), '#f6faff', -2.1 + i * 0.52, 2.46, 1.53, { s: [1.5, 0.7 + (i % 3) * 0.2, 0.8] });
  // しま模様の日よけ
  for (let i = 0; i < 14; i++) {
    const x = -2.02 + i * 0.311;
    const c = s.colors[i % 2];
    b.add(G.box(0.311, 0.26, 0.03), c, x, 2.27, 1.5, { k: 1.15 });
    b.add(G.cyl(0.1555, 0.1555, 0.03, 12), c, x, 2.14, 1.5, { r: [Math.PI / 2, 0, 0], k: 1.15 });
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
  const goods = ITEMS.filter((i) => i.shop === s.id);
  if (!s.game) {
    const n = goods.length * 2;
    for (let i = 0; i < n; i++) {
      const x = -1.75 + (i * 3.5) / (n - 1);
      if (Math.abs(x) < 0.3) continue;
      put(goods[i % goods.length].id, x, 0.84, 0.9 + (i % 2) * 0.08, goods[0].use === 'hold' ? 0.44 : 0.36, (i % 3) * 0.3 - 0.3);
    }
    for (const x of [-1.25, 1.25]) {
      b.add(G.box(1.3, 0.05, 0.3), '#b07a45', x, 1.5, -0.88);
      goods.slice(0, 3).forEach((g, i) => put(g.id, x - 0.42 + i * 0.42, 1.53, -0.88, 0.36));
    }
  } else if (s.id === 'schiess') {
    for (const [j, y] of [[0, 1.05], [1, 1.48], [2, 1.88]].entries()) {
      b.add(G.box(3.7, 0.05, 0.24), '#b07a45', 0, y[1], -0.9);
      for (let i = 0; i < 7; i++) {
        const x = -1.6 + i * 0.53;
        if (j % 2) b.add(G.ext(starShape(0.15, 0.07), 0.05), '#ffd34d', x, y[1] + 0.17, -0.88, { k: 1.4 });
        else {
          b.add(G.cyl(0.14, 0.14, 0.04, 14), '#fff4e2', x, y[1] + 0.17, -0.88, { r: [Math.PI / 2, 0, 0], k: 1.3 });
          b.add(G.cyl(0.07, 0.07, 0.05, 12), '#c22a36', x, y[1] + 0.17, -0.87, { r: [Math.PI / 2, 0, 0], k: 1.3 });
        }
      }
    }
    put('teddy', -1.6, 0.84, 0.9, 0.62, 0.3);
    put('teddy', 1.6, 0.84, 0.9, 0.62, -0.3);
    for (const x of [-0.7, 0.6]) b.add(G.box(0.07, 0.07, 0.8), '#3a2414', x, 0.9, 0.95, { r: [0, 0.5, 0] });
  } else if (s.id === 'ring') {
    for (let i = 0; i < 9; i++) {
      const [x, z] = [-1.3 + (i % 3) * 0.45, 0.68 + Math.floor(i / 3) * 0.2];
      b.add(G.cyl(0.02, 0.025, 0.24, 6), '#fff4e2', x, 0.95, z);
      if (i % 4 === 0) b.add(G.tor(0.09, 0.018, 5, 14), ['#c22a36', '#ffd34d', '#4aa3df'][i % 3], x, 0.88, z, { r: [Math.PI / 2, 0, 0] });
    }
    for (let i = 0; i < 6; i++) b.add(G.tor(0.2, 0.03, 6, 18), ['#c22a36', '#ffd34d', '#4aa3df'][i % 3], -1.5 + i * 0.6, 1.55 + (i % 2) * 0.25, -0.98, { k: 1.3 });
    put('rentier', 0.7, 0.84, 0.88, 0.66, -0.4);
    put('rentier', 1.55, 0.84, 0.88, 0.66, -0.7);
  } else {
    for (let i = 0; i < 24; i++) {
      const [x, y] = [-1.75 + (i % 8) * 0.5, 1.05 + Math.floor(i / 8) * 0.42];
      b.add(G.box(0.42, 0.35, 0.04), ['#c22a36', '#2f7d4f', '#24508c', '#d9a22e'][(i * 3 + Math.floor(i / 8)) % 4], x, y, -1.0, { k: 1.3 });
      b.add(G.ext(starShape(0.08, 0.035), 0.02), '#fff4e2', x, y, -0.96, { k: 1.4 });
    }
    ['goldp', 'lok', 'glocke'].forEach((id, i) => put(id, [-1.45, 0.75, 1.55][i], 0.84, 0.9, 0.56, -0.2));
  }
  // 看板
  b.add(G.box(3.1, 0.66, 0.07), '#3b2413', 0, 2.86, 1.62);
  const q = new THREE.PlaneGeometry(3.0, 0.56);
  const uv = q.attributes.uv;
  for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) + (signIndex % 2)) / 2, 1 - (Math.floor(signIndex / 2) + 1 - uv.getY(i)) / 6);
  q.translate(0, 2.86, 1.665).rotateY(p.a + Math.PI).translate(p.x, 0, p.z);
  signs.push(q);
  b.at();
}

function signTexture() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 1152;
  const c = cv.getContext('2d');
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const board = (i, color) => {
    const [x, y] = [(i % 2) * 512, Math.floor(i / 2) * 192];
    c.fillStyle = color;
    c.fillRect(x, y, 512, 192);
    c.strokeStyle = '#ffe2a3';
    c.lineWidth = 5;
    c.strokeRect(x + 10, y + 12, 492, 168);
    return [x + 256, y];
  };
  const fit = (text, font, size, x, y, max) => {
    do c.font = font.replace('$', size);
    while (c.measureText(text).width > max && (size -= 2) > 12);
    c.fillText(text, x, y);
  };
  const draw = () => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    STALLS.forEach((s, i) => {
      const dark = s.id === 'los' ? s.colors[1] : s.colors[0];
      const [x, y] = board(i, dark);
      c.fillStyle = '#fff6e0';
      fit(s.de, '700 $px "Grenze Gotisch", serif', 88, x, y + 70, 460);
      c.fillStyle = '#ffe2a3';
      fit(s.ja, '700 $px "Kaisei Decol", serif', 48, x, y + 142, 440);
    });
    const [x, y] = board(10, '#17483a');
    c.fillStyle = '#fff6e0';
    fit('Weihnachtsmarkt', '700 $px "Grenze Gotisch", serif', 80, x, y + 70, 460);
    c.fillStyle = '#ffe2a3';
    fit('ペンギンのクリスマスマーケット', '700 $px "Kaisei Decol", serif', 40, x, y + 142, 460);
    map.needsUpdate = true;
  };
  draw();
  return { map, draw };
}

function groundTexture() {
  const N = 2048;
  const M = 44; // メートル
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const c = cv.getContext('2d');
  const k = N / M;
  const rnd = seeded(7);
  c.fillStyle = '#8ea6d4';
  c.fillRect(0, 0, N, N);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = rnd() > 0.5 ? 'rgba(190,208,240,.28)' : 'rgba(92,116,172,.16)';
    c.beginPath();
    c.ellipse(rnd() * N, rnd() * N, 12 + rnd() * 70, 8 + rnd() * 40, rnd() * 3, 0, 7);
    c.fill();
  }
  c.translate(N / 2, N / 2);
  const cobble = (x, y, w, h, rot) => {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    const v = rnd();
    c.fillStyle = v < 0.12 ? '#b9c9e8' : `hsl(${222 + rnd() * 16} ${15 + rnd() * 10}% ${36 + rnd() * 13}%)`;
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, w, h, 5);
    c.fill();
    c.fillStyle = 'rgba(215,228,255,.13)';
    c.fillRect(-w / 2 + 3, -h / 2 + 2, w - 6, 3);
    c.restore();
  };
  // 石だたみ:同心円の並び。ふちは雪にとけこませる。
  c.fillStyle = '#39456c';
  c.beginPath();
  c.arc(0, 0, 11.6 * k, 0, 7);
  c.arc(0, 0, 3.0 * k, 0, 7, true);
  c.fill();
  c.fillRect(-1.9 * k, 11 * k, 3.8 * k, 7 * k);
  for (let r = 3.2; r < 11.7; r += 0.42) {
    const n = Math.round((Math.PI * 2 * r) / 0.52);
    for (let i = 0; i < n; i++) {
      const a = ((i + (Math.round(r / 0.42) % 2) * 0.5) / n) * Math.PI * 2;
      if (r > 10.9 && rnd() < 0.35) continue;
      cobble(Math.sin(a) * r * k, Math.cos(a) * r * k, 0.46 * k, 0.36 * k, -a);
    }
  }
  for (let z = 11.7; z < 18; z += 0.42) for (let x = -1.7; x <= 1.7; x += 0.5) cobble((x + ((z / 0.42) % 2 > 1 ? 0.12 : -0.12)) * k, z * k, 0.45 * k, 0.36 * k, 0);
  // 吹きだまり
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 7;
    const r = rnd() < 0.7 ? 11.5 + rnd() * 0.9 : 2.6 + rnd() * 0.6;
    if (Math.cos(a) > 0.98 && r > 5) continue;
    c.fillStyle = 'rgba(176,196,232,.85)';
    c.beginPath();
    c.ellipse(Math.sin(a) * r * k, Math.cos(a) * r * k, (0.3 + rnd() * 0.6) * k, (0.2 + rnd() * 0.25) * k, -a, 0, 7);
    c.fill();
  }
  // 店のあかりが落ちる場所
  c.globalCompositeOperation = 'soft-light';
  const pool = (x, z, r, color, n = 1) => {
    const g = c.createRadialGradient(x * k, z * k, 0, x * k, z * k, r * k);
    g.addColorStop(0, color);
    g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
    c.fillStyle = g;
    for (let i = 0; i < n; i++) c.fillRect((x - r) * k, (z - r) * k, r * 2 * k, r * 2 * k);
  };
  for (let i = 1; i < 12; i++) {
    const p = at(i, 10.8);
    pool(p.x, p.z, 4.2, 'rgba(255,170,70,.95)', 2);
  }
  pool(0, 0, 8, 'rgba(255,196,110,.9)', 2);
  pool(0, 13, 4, 'rgba(255,180,90,.9)', 1);
  c.globalCompositeOperation = 'lighter';
  for (let i = 1; i < 12; i++) {
    const p = at(i, 11);
    pool(p.x, p.z, 3.4, 'rgba(120,62,12,.42)');
  }
  pool(0, 0, 6.5, 'rgba(110,66,18,.4)');
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function fir(b, x, z, h, snow = true) {
  b.add(G.cyl(0.07, 0.1, 0.4, 6), '#4a2e18', x, 0.2, z);
  for (let i = 0; i < 4; i++) {
    const t = i / 4;
    b.add(G.cone(h * 0.3 * (1 - t * 0.72), h * 0.36, 8), i % 2 ? '#1f5a3c' : '#24664a', x, 0.35 + h * (0.14 + t * 0.7), z);
    if (snow) b.add(G.cone(h * 0.17 * (1 - t * 0.72), h * 0.2, 8), '#dfeaff', x, 0.35 + h * (0.225 + t * 0.7), z);
  }
}

// 木組みの家(ファッハヴェルク)
function house(b, x, z, ry, w, h, rnd) {
  const wall = ['#e8d6b4', '#d9b98e', '#c98d6d', '#b9c4b0', '#e4c98f', '#c9a5a0'][Math.floor(rnd() * 6)];
  const d = 3;
  b.at(x, 0, z, ry);
  b.add(G.box(w, h, d), wall, 0, h / 2, 0, { k: 0.72 });
  const rh = w * 0.62;
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rh)]);
  b.add(G.ext(tri, d), wall, 0, h, 0, { k: 0.72 });
  const slope = Math.hypot(w / 2, rh) + 0.35;
  const ang = Math.atan2(rh, w / 2);
  for (const s of [-1, 1]) b.add(G.box(slope, 0.2, d + 0.5), '#c9d8f4', s * (w / 4 + 0.08), h + rh / 2 + 0.06, 0, { r: [0, 0, -s * ang] });
  const f = d / 2 + 0.03;
  const beam = (bx, by, bw, bh, r = 0) => b.add(G.box(bw, bh, 0.06), '#46291a', bx, by, f, { r: [0, 0, r] });
  const rows = Math.max(2, Math.round(h / 1.6));
  for (let i = 0; i <= rows; i++) beam(0, (h * i) / rows, w, 0.13);
  const cols = Math.round(w / 1.15);
  for (let i = 0; i <= cols; i++) beam(-w / 2 + (w * i) / cols, h / 2, 0.12, h);
  beam(0, h + rh * 0.4, 0.12, rh * 0.8);
  for (const s of [-1, 1]) beam(s * w * 0.13, h + rh * 0.24, 0.1, rh * 0.6, s * 0.6);
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const wx = -w / 2 + (w * (i + 0.5)) / cols;
    const wy = (h * (r + 0.5)) / rows;
    if (rnd() < 0.72) {
      b.add(G.box(0.5, 0.68, 0.07), rnd() < 0.8 ? '#ffc766' : '#ff9a4a', wx, wy, f, { k: 5 });
      b.add(G.box(0.05, 0.68, 0.09), '#46291a', wx, wy, f);
      b.add(G.box(0.62, 0.09, 0.16), '#eaf2ff', wx, wy - 0.38, f);
    } else beam(wx, wy, 0.1, h / rows, rnd() < 0.5 ? 0.6 : -0.6);
  }
  b.at();
}

function bigTree() {
  const g = new THREE.Group();
  const rnd = seeded(3);
  const list = [];
  for (let y = 0.95; y < TREE_H - 0.2; y += 0.27) {
    const r = treeRadius(y);
    const n = Math.max(6, Math.round(r * 15));
    for (let i = 0; i < n; i++) list.push([(i / n) * Math.PI * 2 + rnd() * 0.3 + y * 2, y + rnd() * 0.16, r]);
  }
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  const cone = new THREE.ConeGeometry(0.3, 1, 6, 1, true).translate(0, -0.5, 0).rotateX(Math.PI);
  const mesh = new THREE.InstancedMesh(cone, mat, list.length);
  const o = new THREE.Object3D();
  const col = new THREE.Color();
  o.rotation.order = 'YXZ';
  list.forEach(([a, y, r], i) => {
    const L = Math.max(0.45, r * 0.5 + 0.12) * (0.85 + rnd() * 0.3);
    o.position.set(Math.sin(a) * (r - L * 0.8), y + L * 0.3, Math.cos(a) * (r - L * 0.8));
    // 円錐の先(+y)を外側やや下へ向ける
    o.rotation.set(Math.PI / 2 + 0.36 + rnd() * 0.12, a, 0);
    o.scale.set(0.55 + r * 0.14, L, 0.4 + r * 0.06);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    if (rnd() < 0.07) col.set('#b9d3e6');
    else col.setHSL(0.4 + rnd() * 0.035, 0.5, 0.13 + rnd() * 0.1);
    mesh.setColorAt(i, col);
  });
  g.add(mesh);
  const b = new Batch();
  b.add(G.cyl(0.32, 0.42, 1.6, 10), '#4a2e18', 0, 0.8, 0);
  b.add(G.cone(1.5, TREE_H - 1, 12), '#1f5f40', 0, TREE_H / 2 + 0.3, 0);
  b.add(G.cyl(1.55, 1.7, 0.34, 20), '#6a4426', 0, 0.17, 0);
  b.add(G.cyl(1.5, 1.55, 0.12, 20), '#e4edff', 0, 0.38, 0);
  // 低い柵
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    b.add(G.box(0.09, 0.42, 0.05), '#d9b98a', Math.sin(a) * 2.95, 0.21, Math.cos(a) * 2.95, { r: [0, a, 0] });
  }
  b.add(G.tor(2.95, 0.035, 5, 48), '#d9b98a', 0, 0.32, 0, { r: [Math.PI / 2, 0, 0] });
  // 根もとのプレゼント
  const gift = ['#b3202c', '#24508c', '#d9a22e', '#2f7d4f', '#8a3b78'];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    const s = 0.3 + rnd() * 0.25;
    const [x, z] = [Math.sin(a) * 2.25, Math.cos(a) * 2.25];
    b.add(G.box(s, s, s), gift[i % 5], x, s / 2, z, { r: [0, a, 0], k: 1.2 });
    b.add(G.box(s * 1.04, s * 1.04, 0.07), '#fff0c8', x, s / 2, z, { r: [0, a, 0] });
    b.add(G.sph(0.07, 6, 5), '#fff0c8', x, s + 0.04, z, { s: [1.6, 0.8, 1] });
  }
  b.add(G.ext(starShape(0.62, 0.27), 0.16), '#ffd44f', 0, TREE_H + 0.62, 0, { k: 2.4 });
  b.add(G.ext(starShape(0.62, 0.27), 0.16), '#ffd44f', 0, TREE_H + 0.62, 0, { k: 2.4, r: [0, Math.PI / 2, 0] });
  const solid = b.mesh(paint.clone());
  g.add(solid);
  return { group: g, mats: [mat, solid.material] };
}

function dots(list, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((d) => d.slice(0, 3)), 3));
  const c = new THREE.Color();
  g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap((d) => (c.set(d[3]), [c.r, c.g, c.b])), 3));
  g.setAttribute('size', new THREE.Float32BufferAttribute(list.map((d) => d[4]), 1));
  const p = new THREE.Points(g, mat);
  p.frustumCulled = false;
  return p;
}

export function buildWorld() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#26345f', 24, 62);
  const rnd = seeded(21);

  // 空
  const sky = new THREE.SphereGeometry(90, 24, 16);
  const sp = sky.attributes.position;
  const sc = [];
  const [low, mid, top] = ['#5b5f92', '#27356a', '#0d1536'].map((c) => new THREE.Color(c));
  const c0 = new THREE.Color();
  for (let i = 0; i < sp.count; i++) {
    const t = sp.getY(i) / 90;
    c0.copy(low).lerp(mid, clamp(t / 0.25, 0, 1)).lerp(top, clamp((t - 0.2) / 0.55, 0, 1));
    sc.push(c0.r, c0.g, c0.b);
  }
  sky.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  scene.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));

  scene.add(new THREE.HemisphereLight('#a9bdf0', '#8d6a4a', 1.35));
  const moon = new THREE.DirectionalLight('#c6d6ff', 1.0);
  moon.position.set(-8, 14, 9);
  scene.add(moon);
  const treeLight = new THREE.PointLight('#ffc98a', 42, 16, 1.5);
  treeLight.position.set(0, 4.2, 0);
  scene.add(treeLight);
  // いちばん近い店から差すあかり(1灯だけ動かして使い回す)
  const shopLight = new THREE.PointLight('#ffae5c', 16, 7, 1.5);
  scene.add(shopLight);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(44, 44).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: groundTexture() }));
  scene.add(ground);
  const far = new THREE.Mesh(new THREE.RingGeometry(21.5, 90, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8ea6d4' }));
  far.position.y = -0.03;
  scene.add(far);

  const b = new Batch();
  const signGeos = [];
  STALLS.forEach((s, i) => stall(b, s, i, signGeos));

  // 入口の門
  const gate = at(0, 12.4);
  for (const s of [-1, 1]) {
    b.add(G.box(0.34, 4.1, 0.34), '#6d4526', s * 2.0, 2.05, gate.z);
    b.add(G.box(0.46, 0.14, 0.46), '#eaf2ff', s * 2.0, 4.15, gate.z);
    b.add(G.box(0.24, 0.32, 0.24), '#ffc766', s * 2.0, 4.4, gate.z, { k: 2 });
    b.add(G.cone(0.22, 0.2, 4), '#eaf2ff', s * 2.0, 4.66, gate.z, { r: [0, Math.PI / 4, 0] });
    for (let i = 0; i < 13; i++) b.add(G.cone(0.12, 0.34, 5), '#256640', s * 2.0 + Math.sin(i * 1.4) * 0.2, 0.3 + i * 0.3, gate.z + Math.cos(i * 1.4) * 0.2, { r: [Math.cos(i) * 0.6, 0, Math.sin(i) * 0.6] });
  }
  b.add(G.tor(2.0, 0.1, 7, 30, Math.PI), '#6d4526', 0, 3.95, gate.z);
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * Math.PI;
    b.add(G.cone(0.14, 0.4, 5), i % 2 ? '#2e7a4a' : '#256640', Math.cos(a) * 2.02, 3.95 + Math.sin(a) * 2.02, gate.z, { r: [0.5 * (i % 3 - 1), 0, a + 0.4] });
    if (i % 2) b.add(G.sph(0.06, 6, 5), i % 4 === 1 ? '#ffb93c' : '#ff5a48', Math.cos(a) * 2.04, 3.95 + Math.sin(a) * 2.04, gate.z + 0.17, { k: 2.2 });
  }
  b.add(G.box(3.7, 0.98, 0.1), '#3b2413', 0, 4.5, gate.z);
  for (const s of [0, 1]) {
    const q = new THREE.PlaneGeometry(3.56, 0.86);
    const uv = q.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 6);
    signGeos.push(q.translate(0, 4.5, 0.06).rotateY(s * Math.PI).translate(0, 0, gate.z));
  }

  // 店と店のあいだ
  for (let i = 0; i < 12; i++) {
    const p = at(i + 0.5, 13.4);
    fir(b, p.x, p.z, 1.7 + (i % 3) * 0.4);
    for (let k = 0; k < 3; k++) b.add(G.sph(0.5, 9, 6), '#dbe7ff', p.x + (rnd() - 0.5) * 1.4, 0.05, p.z + (rnd() - 0.5) * 1.2, { s: [1.3, 0.5, 1] });
  }
  // 立ち飲みテーブル
  for (const [x, z] of [[-6.6, 2.4], [6.4, -3.4], [-3.6, -6.8]]) {
    solids.push({ x, z, r: 0.78 });
    b.add(G.cyl(0.42, 0.42, 0.05, 18), '#b07a45', x, 0.74, z);
    b.add(G.cyl(0.05, 0.05, 0.72, 8), '#4f3119', x, 0.37, z);
    b.add(G.cyl(0.26, 0.3, 0.05, 14), '#4f3119', x, 0.03, z);
    b.add(itemGeometry('gluehwein'), null, x + 0.17, 0.76, z + 0.1, { s: 0.2 });
    b.add(itemGeometry('schoko'), null, x - 0.18, 0.76, z + 0.04, { s: 0.2, r: [0, 1.5, 0] });
    b.add(G.cyl(0.05, 0.05, 0.1, 8), '#fff3da', x, 0.81, z - 0.14);
    b.add(G.sph(0.03, 6, 5), '#ffc04a', x, 0.9, z - 0.14, { k: 3 });
  }
  // 街灯
  for (const i of [1.5, 4.5, 7.5, 10.5]) {
    const p = at(i, 8.6);
    solids.push({ x: p.x, z: p.z, r: 0.42 });
    b.add(G.cyl(0.05, 0.08, 2.5, 8), '#23293c', p.x, 1.25, p.z);
    b.add(G.cyl(0.16, 0.1, 0.3, 6), '#ffd080', p.x, 2.62, p.z, { k: 2.4 });
    b.add(G.cone(0.24, 0.2, 6), '#eaf2ff', p.x, 2.87, p.z);
    b.add(G.tor(0.17, 0.045, 6, 16), '#2e7a4a', p.x, 2.1, p.z, { r: [Math.PI / 2, 0, 0] });
    b.add(G.sph(0.06, 6, 5), '#c22a36', p.x, 2.1, p.z + 0.18);
  }
  // 雪だるま
  {
    const { x, z, a } = at(11.5, 10.5);
    solids.push({ x, z, r: 0.75 });
    b.at(x, 0, z, a + Math.PI);
    b.add(G.sph(0.46, 14, 10), '#f2f7ff', 0, 0.38, 0);
    b.add(G.sph(0.34, 14, 10), '#f2f7ff', 0, 0.98, 0);
    b.add(G.cone(0.05, 0.3, 7), '#ff8f2e', 0, 1.0, 0.42, { r: [Math.PI / 2, 0, 0] });
    for (const s of [-1, 1]) {
      b.add(G.sph(0.035, 6, 5), '#1c1d24', s * 0.12, 1.08, 0.3);
      b.add(G.cyl(0.02, 0.03, 0.6, 5), '#5a381d', s * 0.6, 0.62, 0, { r: [0, 0, s * -1.0] });
    }
    for (const y of [0.35, 0.52]) b.add(G.sph(0.035, 6, 5), '#1c1d24', 0, y, 0.45);
    b.add(G.tor(0.3, 0.06, 7, 18), '#1d4f91', 0, 0.74, 0, { r: [Math.PI / 2, 0, 0] });
    b.add(G.cyl(0.36, 0.36, 0.04, 16), '#23293c', 0, 1.24, 0);
    b.add(G.cyl(0.22, 0.22, 0.32, 14), '#23293c', 0, 1.4, 0);
    b.add(G.cyl(0.225, 0.225, 0.07, 14), '#c22a36', 0, 1.29, 0);
    b.at();
  }
  // 町なみ
  for (let i = 0; i < 17; i++) {
    const a = 0.62 + (i / 16) * (Math.PI * 2 - 1.24);
    const r = 21.5 + (i % 3) * 1.6;
    house(b, Math.sin(a) * r, Math.cos(a) * r, a + Math.PI, 4.2 + rnd() * 1.4, 3.6 + rnd() * 2.6, rnd);
  }
  for (let i = 0; i < 26; i++) {
    const a = 0.5 + rnd() * (Math.PI * 2 - 1);
    fir(b, Math.sin(a) * (17.6 + rnd() * 1.8), Math.cos(a) * (17.6 + rnd() * 1.8), 2.6 + rnd() * 2);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) fir(b, s * (4.2 + rnd() * 5), 15.5 + i * 1.6, 2.4 + rnd() * 1.8);
  // 教会
  b.at(-9, 0, -33, 0.25);
  b.add(G.box(5, 15, 5), '#a9a3ad', 0, 7.5, 0, { k: 0.7 });
  b.add(G.cone(3.9, 10, 4), '#4d6b78', 0, 20, 0, { r: [0, Math.PI / 4, 0] });
  b.add(G.sph(0.3, 6, 5), '#ffd44f', 0, 25.2, 0, { k: 2 });
  b.add(G.cyl(1.2, 1.2, 0.2, 20), '#ffe7a8', 0, 12, 2.5, { r: [Math.PI / 2, 0, 0], k: 1.4 });
  for (const x of [-1.2, 1.2]) b.add(G.box(0.8, 2.4, 0.2), '#ffc766', x, 7, 2.5, { k: 1.4 });
  b.at();
  scene.add(b.mesh());

  // 看板
  const sign = signTexture();
  const sb = { p: [], n: [], u: [] };
  for (const q of signGeos) {
    const g = q.toNonIndexed();
    sb.p.push(...g.attributes.position.array);
    sb.u.push(...g.attributes.uv.array);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sb.p, 3));
  sg.setAttribute('uv', new THREE.Float32BufferAttribute(sb.u, 2));
  scene.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: sign.map })));

  // 店員さん
  const keepers = STALLS.map((s, i) => {
    const p = at(s.slot, R_STALL - 0.12);
    const k = new Penguin(s.keeper, { keeper: true });
    k.place(p.x, p.z, p.a + Math.PI);
    k.root.position.y = 0.42;
    k.setEquip(i % 3 === 0 ? { h: 'muetze' } : i % 3 === 1 ? { n: 'schal' } : { h: 'ohren' });
    scene.add(k.root);
    return k;
  });

  // ツリーと電飾
  const tree = bigTree();
  scene.add(tree.group);
  solids.push({ x: 0, z: 0, r: R_TREE });
  const bulbs = [];
  const colors = ['#ffcf6b', '#ffcf6b', '#ff6a55', '#7fd4ff', '#ffcf6b', '#8dffb0'];
  const treeBulbs = [[0, TREE_H + 0.62, 0, '#ffdf80', 1.4]]; // 先頭は頂上の星
  const BULBS = 420;
  for (let i = 0; i < BULBS; i++) {
    const y = 1.1 + (TREE_H - 1.6) * (1 - Math.sqrt(1 - i / BULBS));
    const a = i * 0.47;
    const r = treeRadius(y) * 1.0 + 0.1;
    treeBulbs.push([Math.sin(a) * r, y - 0.1, Math.cos(a) * r, colors[i % 6], 0.3]);
  }
  const wires = [];
  for (let i = 0; i < 12; i++) {
    const p = at(i, i === 0 ? 12.4 : 11.7);
    const y1 = i === 0 ? 6 : i === 1 ? 3.3 : 2.6;
    let prev = null;
    for (let k = 0; k <= 18; k++) {
      const t = k / 18;
      const q = [p.x * t, TREE_H + 0.1 + (y1 - TREE_H - 0.1) * t - Math.sin(t * Math.PI) * 1.5, p.z * t];
      if (prev) wires.push(...prev, ...q);
      prev = q;
      if (k > 1) bulbs.push([...q, k % 3 ? '#ffc863' : '#ffe3a8', 0.36]);
    }
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#141a30' })));
  const lightMat = dotMaterial({ twinkle: true });
  scene.add(dots(bulbs, lightMat));
  const treeDots = dots(treeBulbs, lightMat);
  scene.add(treeDots);
  const glows = [];
  for (const s of STALLS) {
    const p = at(s.slot, R_STALL - 0.4);
    glows.push([p.x, 2.0, p.z, '#7a4414', 4.6]);
  }
  for (const i of [1.5, 4.5, 7.5, 10.5]) {
    const p = at(i, 8.6);
    glows.push([p.x, 2.62, p.z, '#8a5a20', 2.4]);
  }
  for (let i = 0; i < 200; i++) {
    const a = rnd() * 7;
    const y = 0.16 + rnd() * 0.8;
    const q = Math.sqrt(1 - y * y);
    glows.push([Math.sin(a) * q * 84, y * 84, Math.cos(a) * q * 84, rnd() < 0.2 ? '#ffe9c4' : '#cfdcff', 0.5 + rnd() * 0.9]);
  }
  const glowMat = dotMaterial();
  scene.add(dots(glows, glowMat));
  // 月
  const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(4, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false }));
  moonDisc.position.set(34, 42, -62);
  scene.add(moonDisc);

  // 雪(頂点シェーダーだけで動かす)
  const N = 620;
  const seed = new Float32Array(N * 3).map(() => Math.random());
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(seed, 3));
  const snowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: { value: 0 }, c: { value: new THREE.Vector3() }, h: { value: 800 } },
    vertexShader: `uniform float t; uniform float h; uniform vec3 c; varying float a;
      void main(){ vec3 b = vec3(26.0, 13.0, 26.0); vec3 q = position * b;
      q.y -= t * (0.55 + fract(position.x * 17.0) * 0.5); q.x += sin(t * 0.6 + position.z * 40.0) * 0.6; q.z += cos(t * 0.5 + position.x * 40.0) * 0.5;
      q = mod(q - c, b) - b * 0.5 + c; q.y = max(q.y, 0.0);
      vec4 p = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * p; a = smoothstep(0.6, 2.5, -p.z);
      gl_PointSize = min(14.0, (0.035 + fract(position.y * 31.0) * 0.045) * h * projectionMatrix[1][1] * 0.5 / max(0.1, -p.z)); }`,
    fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(0.95, 0.97, 1.0, a * 0.85 * smoothstep(1.0, 0.4, d)); }`,
  });
  const snow = new THREE.Points(snowGeo, snowMat);
  snow.frustumCulled = false;
  scene.add(snow);

  const spots = STALLS.map((s) => ({ ...at(s.slot, 10.9), r: 1.9, kind: 'stall', stall: s }));
  const brd = at(1, 10.6);
  spots.push({ ...brd, r: 1.9, kind: 'board' });

  // みんなの成果でツリーが明るくなる。lit=豆電球(グッズの合計)、warm=全体の明るさ(カードの枚数)。どちらも0〜1
  const glow = { lit: 0, warm: 0, litNow: 0, warmNow: 0 };

  let fade = 1;
  return {
    setGlow(g) {
      Object.assign(glow, g);
    },
    scene,
    spots,
    boardAt: at(1, 12.5),
    redrawSigns: sign.draw,
    get seeThrough() {
      return fade < 0.9;
    },
    nearest(x, z) {
      let best = null;
      let bd = 1;
      for (const s of spots) {
        const d = Math.hypot(s.x - x, s.z - z) / s.r;
        if (d < bd) [bd, best] = [d, s];
      }
      if (!best && Math.hypot(x, z) < 4.7) best = { kind: 'tree', x: 0, z: 0 };
      return best;
    },
    keeperOf: (id) => keepers[STALLS.findIndex((s) => s.id === id)],
    resize(h) {
      for (const m of [lightMat, glowMat, snowMat]) m.uniforms.h.value = h;
    },
    update(dt, t, camera, focus) {
      lightMat.uniforms.t.value = t;
      snowMat.uniforms.t.value = t;
      snowMat.uniforms.c.value.copy(camera.position);
      glow.litNow += (glow.lit - glow.litNow) * Math.min(1, dt * 1.2);
      glow.warmNow += (glow.warm - glow.warmNow) * Math.min(1, dt * 1.2);
      // 灯りは根もとから上へともっていく
      treeDots.geometry.setDrawRange(0, 1 + Math.round(BULBS * (0.14 + 0.86 * glow.litNow)));
      treeDots.geometry.attributes.size.array[0] = 1.4 + glow.litNow * 3.4;
      treeDots.geometry.attributes.size.needsUpdate = true;
      treeLight.intensity = 24 + glow.litNow * 12 + glow.warmNow * 50 + Math.sin(t * 3.1) * 2;
      for (const k of keepers) {
        const dx = focus.x - k.x;
        const dz = focus.z - k.z;
        const base = Math.atan2(-k.x, -k.z);
        const want = Math.hypot(dx, dz) < 5 ? Math.atan2(dx, dz) : base;
        const off = clamp(Math.atan2(Math.sin(want - base), Math.cos(want - base)), -0.8, 0.8);
        k.heading += Math.atan2(Math.sin(base + off - k.heading), Math.cos(base + off - k.heading)) * Math.min(1, dt * 4);
        k.update(dt);
      }
      const a = Math.round(Math.atan2(focus.x, focus.z) / (Math.PI / 6));
      const p = at(a, 11.2);
      shopLight.position.lerp(new THREE.Vector3(p.x, 1.9, p.z), Math.min(1, dt * 5));
      // ツリーがペンギンを隠すときは透かす
      const cx = camera.position.x;
      const cz = camera.position.z;
      const dx = focus.x - cx;
      const dz = focus.z - cz;
      const u = clamp(-(cx * dx + cz * dz) / (dx * dx + dz * dz || 1), 0, 1);
      const near = Math.hypot(cx + dx * u, cz + dz * u);
      const h = camera.position.y + (focus.y - camera.position.y) * u;
      const hide = focus.fade !== false && near < treeRadius(h) + 1.1; // 飾りのぶん、葉より外側から透かし始める
      fade += ((hide ? 0.16 : 1) - fade) * Math.min(1, dt * 7);
      for (const m of tree.mats) {
        const clear = fade < 0.985;
        if (m.transparent !== clear) {
          m.transparent = clear;
          m.depthWrite = !clear;
          m.needsUpdate = true;
        }
        m.opacity = clear ? fade : 1;
      }
    },
  };
}
