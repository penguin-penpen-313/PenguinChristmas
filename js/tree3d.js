import * as THREE from '../vendor/three.min.js';
import { Batch, G, clamp, dotMaterial, ease, seeded, starShape } from './util.js';
import { TREE, treeHeight } from './data.js';
import { outdoor, snowy } from './weather.js';

// まんなかのツリー。飾りの数で高さが変わり、時刻で雰囲気(mood.js)が変わる。
// 形は高さ UNIT メートルの見本として作り、いまの大きさ SIZE に合わせてのばしちぢみさせる。
export const UNIT = 9.6;
export const SIZE = { h: treeHeight(0), sy: 1, sw: 1, deco: 1, star: 1 }; // h=高さ sy=たての倍率 sw=よこの倍率 deco=飾りの倍率 star=星の倍率
export const unitRadius = (y) => clamp(2.75 * (1 - (y - 0.7) / (UNIT - 0.5)), 0, 2.75);
export const treeRadius = (y) => unitRadius(y / SIZE.sy) * SIZE.sw;
export const TRUNK = { x: 0, z: 0, r: 3.3 }; // 歩けない円
function setSize(h) {
  SIZE.h = h;
  SIZE.sy = h / UNIT;
  SIZE.sw = SIZE.sy ** 0.75; // 太るより、背がのびるほうを大きく
  SIZE.deco = clamp(0.4 + h * 0.086, 0.6, 1); // 7メートルから先は、飾りの大きさは同じ
  SIZE.star = 0.25 + SIZE.sw * 0.75;
  TRUNK.r = 3.3 * SIZE.sw;
}
setSize(SIZE.h);
const top = () => SIZE.h + 0.62 * SIZE.star; // 星の高さ

const BULBS = 640;
const WHITE = new THREE.Color('#ffffff');
const HUES = Array.from({ length: 96 }, (_, i) => new THREE.Color().setHSL(i / 96, 1, 0.62));
const smooth = (k) => k * k * (3 - 2 * k);

function leaves() {
  const rnd = seeded(3);
  const list = [];
  for (let y = 0.95; y < UNIT - 0.2; y += 0.27) {
    const r = unitRadius(y);
    const n = Math.max(6, Math.round(r * 15));
    for (let i = 0; i < n; i++) list.push([(i / n) * Math.PI * 2 + rnd() * 0.3 + y * 2, y + rnd() * 0.16, r]);
  }
  const mat = snowy(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { leaf: true });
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
  return mesh;
}
// 台、低い柵、根もとのプレゼント
function foot() {
  const rnd = seeded(5);
  const b = new Batch();
  b.add(G.cyl(1.55, 1.7, 0.34, 20), '#6a4426', 0, 0.17, 0);
  b.add(G.cyl(1.5, 1.55, 0.12, 20), '#e4edff', 0, 0.38, 0);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    b.add(G.box(0.09, 0.42, 0.05), '#d9b98a', Math.sin(a) * 2.95, 0.21, Math.cos(a) * 2.95, { r: [0, a, 0] });
  }
  b.add(G.tor(2.95, 0.035, 5, 48), '#d9b98a', 0, 0.32, 0, { r: [Math.PI / 2, 0, 0] });
  const gift = ['#b3202c', '#24508c', '#d9a22e', '#2f7d4f', '#8a3b78'];
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    const s = 0.3 + rnd() * 0.25;
    const [x, z] = [Math.sin(a) * 2.25, Math.cos(a) * 2.25];
    b.add(G.box(s, s, s), gift[i % 5], x, s / 2, z, { r: [0, a, 0], k: 1.2 });
    b.add(G.box(s * 1.04, s * 1.04, 0.07), '#fff0c8', x, s / 2, z, { r: [0, a, 0] });
    b.add(G.sph(0.07, 6, 5), '#fff0c8', x, s + 0.04, z, { s: [1.6, 0.8, 1] });
  }
  return b.mesh(outdoor);
}
export function dots(list, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((d) => d.slice(0, 3)), 3));
  const c = new THREE.Color();
  g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap((d) => (c.set(d[3]), [c.r, c.g, c.b])), 3));
  g.setAttribute('size', new THREE.Float32BufferAttribute(list.map((d) => d[4]), 1));
  const p = new THREE.Points(g, mat);
  p.frustumCulled = false;
  return p;
}

export class Tree {
  // ends: 電飾の線の先(店や門)の位置 [[x, y, z], …]
  constructor(scene, ends) {
    this.want = SIZE.h;
    this.level = 1; // 豆電球のうち、ともっている割合
    this.spots = []; // 飾りの位置(見本の寸法)
    this.flashK = 0;
    this.starAt = new THREE.Vector3(0, top(), 0);

    this.crown = new THREE.Group();
    this.leaves = leaves();
    this.core = new THREE.Mesh(new THREE.ConeGeometry(1.5, UNIT - 1, 12).translate(0, UNIT / 2 + 0.3, 0), snowy(new THREE.MeshLambertMaterial({ color: '#1f5f40' }), { leaf: true }));
    this.coreC = this.core.material.color.clone();
    this.crown.add(this.leaves, this.core, new Batch().add(G.cyl(0.32, 0.42, 1.6, 10), '#4a2e18', 0, 0.8, 0).mesh());
    this.foot = foot();
    const s = new Batch();
    for (const r of [0, Math.PI / 2]) s.add(G.ext(starShape(0.62, 0.27), 0.16), '#ffffff', 0, 0, 0, { r: [0, r, 0] });
    this.star = new THREE.Mesh(s.geometry(), new THREE.MeshLambertMaterial());
    scene.add(this.crown, this.foot, this.star);

    this.mat = dotMaterial({ twinkle: true });
    this.bulbs = [];
    for (let i = 0; i < BULBS; i++) {
      const y = 1.1 + (UNIT - 1.6) * (1 - Math.sqrt(1 - i / BULBS));
      const a = i * 0.47;
      const r = unitRadius(y) + 0.1;
      this.bulbs.push({ x: Math.sin(a) * r, y: y - 0.1, z: Math.cos(a) * r, a: (a / (Math.PI * 2)) % 1, v: (y - 0.1) / UNIT, now: 1, want: 1 });
    }
    this.dots = dots(this.bulbs.map((b) => [b.x, b.y, b.z, '#ffffff', 0.3]), this.mat);
    this.crown.add(this.dots);
    this.glow = dots([[0, 0, 0, '#ffffff', 5]], this.mat);
    scene.add(this.glow);

    // ツリーのてっぺんから店へのびる電飾。木がのびたら引きなおす
    this.ends = ends;
    this.wire = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(ends.length * 18 * 6), 3)), new THREE.LineBasicMaterial({ color: '#141a30' }));
    this.wire.frustumCulled = false;
    this.wireDots = dots(ends.flatMap(() => Array.from({ length: 17 }, (_, k) => [0, 0, 0, (k + 2) % 3 ? '#ffc863' : '#ffe3a8', 0.36])), this.mat);
    scene.add(this.wire, this.wireDots);

    this.light = new THREE.PointLight('#ffc98a', 42, 16, 1.5);
    scene.add(this.light);
    this.#fit();
  }
  // n=飾りの数(h で高さをじかに決めてもよい)、spots=飾りの位置。now=true なら、のびる動きを見せずにその大きさへ
  set({ n = 0, h = treeHeight(n), spots = [], now = false }) {
    this.want = h;
    this.spots = spots;
    const g = (h - TREE.low) / (TREE.high - TREE.low);
    this.level = clamp(0.3 + g * 1.5, 0, 1);
    this.bulbs.forEach((b, i) => {
      b.want = (i * 0.618) % 1 < this.level || spots.some((p) => (p.x - b.x) ** 2 + (p.y - b.y) ** 2 + (p.z - b.z) ** 2 < 0.52) ? 1 : 0;
    });
    if (now) {
      setSize(h);
      this.#fit();
    }
  }
  // 星と広場をぱっと明るくする
  flash(k = 1) {
    this.flashK = k;
  }
  #fit() {
    const { h, sy, sw } = SIZE;
    this.fitted = h;
    this.crown.scale.set(sw, sy, sw);
    this.foot.scale.setScalar(sw);
    this.star.position.y = top();
    this.star.scale.setScalar(SIZE.star);
    this.starAt.y = top();
    this.glow.position.y = top();
    this.light.position.set(0, h * 0.44, 0);
    this.light.distance = 14 + h * 0.3;
    const line = this.wire.geometry.attributes.position;
    const bulb = this.wireDots.geometry.attributes.position;
    let i = 0;
    let j = 0;
    const y0 = h + 0.1;
    for (const [x, y, z] of this.ends) {
      let p = null;
      for (let k = 0; k <= 18; k++) {
        const t = k / 18;
        const q = [x * t, y0 + (y - y0) * t - Math.sin(t * Math.PI) * (0.3 + h * 0.11), z * t];
        if (p) {
          line.setXYZ(i++, ...p);
          line.setXYZ(i++, ...q);
        }
        p = q;
        if (k > 1) bulb.setXYZ(j++, ...q);
      }
    }
    line.needsUpdate = bulb.needsUpdate = true;
  }
  // m = { a, b, k } 前の雰囲気から今の雰囲気へ、どこまでうつったか
  update(dt, t, m) {
    this.mat.uniforms.t.value = t;
    // 飾りがふえると、少しずつのびる
    const d = this.want - SIZE.h;
    if (Math.abs(d) > 0.004) setSize(SIZE.h + d * ease(0.7, dt));
    if (Math.abs(SIZE.h - this.fitted) > 0.004) this.#fit();
    this.flashK = Math.max(0, this.flashK - dt * 0.5);

    const soft = Math.min(1, dt * 1.6);
    const { color, size } = this.dots.geometry.attributes;
    const [one, two] = [new THREE.Color(), new THREE.Color()];
    const big = clamp(0.3 + SIZE.sw * 0.75, 0.5, 0.85 + SIZE.sw * 0.15);
    this.bulbs.forEach((b, i) => {
      b.now += (b.want - b.now) * soft;
      size.array[i] = (0.09 + 0.38 * b.now) * big;
      // 色は根もとから上へ、順にうつりかわる
      const k = smooth(clamp(m.k * 1.8 - b.v * 0.8, 0, 1));
      if (k < 1) paint(one, m.a, b, i, t);
      if (k > 0) paint(two, m.b, b, i, t);
      if (k === 0) two.copy(one);
      else if (k < 1) two.lerpColors(one, two, k);
      color.setXYZ(i, two.r, two.g, two.b);
    });
    size.needsUpdate = color.needsUpdate = true;

    const k = smooth(m.k);
    this.leaves.material.color.lerpColors(m.a.leafC, m.b.leafC, k);
    this.core.material.color.copy(this.coreC).multiply(this.leaves.material.color);
    const last = smooth(clamp(m.k * 5 - 4, 0, 1)); // 星は最後に染まる
    one.lerpColors(m.a.starC, m.b.starC, last);
    this.star.material.color.copy(one).multiplyScalar(2);
    const g = this.glow.geometry.attributes;
    g.color.setXYZ(0, one.r, one.g, one.b);
    g.size.setX(0, (2.2 + 2.6 * this.level) * SIZE.star + this.flashK * 5);
    g.color.needsUpdate = g.size.needsUpdate = true;
    this.light.color.lerpColors(m.a.lightC, m.b.lightC, k);
    this.light.intensity = (26 + this.level * 34) * SIZE.sy + this.flashK * 30 + Math.sin(t * 3.1) * 2;
  }
}

// 雰囲気 m のときの、豆電球 b の色
function paint(out, m, b, i, t) {
  let k = 1;
  if (m.move === 'rainbow') {
    const h = (((b.a + b.v * 0.6 - t * 0.05) % 1) + 1) % 1;
    out.copy(HUES[Math.floor(h * 96)]);
    return;
  }
  out.copy(m.bulbC[i % 6]);
  if (m.move === 'candle') k = 0.78 + 0.3 * Math.sin(t * (2.6 + (i % 5) * 0.7) + i * 1.7) * Math.sin(t * 1.3 + i);
  else if (m.move === 'wave') k = 0.72 + 0.5 * Math.sin(b.v * 10 - t * 1.5 + b.a * Math.PI * 4);
  else if (m.move === 'fall') {
    const p = (b.v * 1.3 + t * 0.14 + ((b.a * 5) % 1) * 0.9) % 1;
    k = 0.55 + 1.1 * p ** 7;
    if (p > 0.93) out.lerp(WHITE, 0.6);
  }
  out.multiplyScalar(k);
}
