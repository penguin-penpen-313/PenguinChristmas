import * as THREE from '../vendor/three.min.js';
import { CART, CART_GOODS, SNOWMAN } from './data.js';
import { itemGeometry } from './items3d.js';
import { Penguin } from './penguin.js';
import { Batch, G, clamp, ease } from './util.js';
import { tube } from './wares3d.js';

// 雪の日だけ、門を入ってすぐの広場に出るもの。左に「そり屋」、右に「みんなの雪だるま」。
// そり屋は時刻(weather.js)だけで決まる。雪だるまの育ちぐあい(n)は、net.js が全員にそろえて届ける。

const PI = Math.PI;
const SNOW = '#f2f7ff';
const WOOD = ['#7a4e2b', '#6d4526', '#845632'];
const CART_AT = { x: -3.3, z: 5.85 };
const MAN_AT = { x: 3.1, z: 6.0 };
const DOOR = { x: 0, z: 11.4 }; // 2つとも、門のほうを向く
const facing = (p) => Math.atan2(DOOR.x - p.x, DOOR.z - p.z);
const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
const pop = (k) => (k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2); // すこし行きすぎてから止まる

// ---------- そり屋 ----------
function cartMesh() {
  const b = new Batch();
  const [c1, c2] = CART.colors;
  // そりの足
  for (const s of [-1, 1]) {
    b.add(tube([[-1.25, 0.07, s * 0.42], [0.7, 0.07, s * 0.42], [1.15, 0.16, s * 0.42], [1.36, 0.45, s * 0.42], [1.2, 0.68, s * 0.42], [1.05, 0.58, s * 0.42]], 0.045, 40, 7), '#c22a36');
    for (const x of [-0.95, 0, 0.8]) b.add(G.box(0.07, 0.3, 0.07), '#c22a36', x, 0.2, s * 0.42);
  }
  b.add(G.box(2.3, 0.08, 1.1), WOOD[0], -0.05, 0.36, 0);
  // 品物をならべる台
  for (let i = 0; i < 6; i++) b.add(G.box(0.36, 0.44, 0.06), WOOD[i % 3], -0.96 + i * 0.365, 0.6, 0.52);
  for (const s of [-1, 1]) b.add(G.box(0.06, 0.44, 0.44), WOOD[1], -0.05 + s * 1.09, 0.6, 0.32);
  b.add(G.box(2.3, 0.06, 0.46), '#b07a45', -0.05, 0.84, 0.34);
  b.add(G.box(2.32, 0.04, 0.1), SNOW, -0.05, 0.865, 0.55);
  // 柱としま模様の屋根
  for (const x of [-1.1, 1.0]) for (const z of [-0.48, 0.48]) b.add(G.box(0.07, 1.7, 0.07), '#4f3119', x, 1.2, z);
  for (let i = 0; i < 10; i++) {
    const x = -1.2 + i * 0.256;
    for (const s of [-1, 1]) b.add(G.box(0.256, 0.04, 0.78), i % 2 ? c2 : c1, x, 2.2, s * 0.32, { r: [s * 0.42, 0, 0], k: 1.1 });
    b.add(G.cyl(0.128, 0.128, 0.03, 12), i % 2 ? c2 : c1, x, 2.03, 0.68, { r: [PI / 2, 0, 0], k: 1.1 });
  }
  b.add(G.box(2.64, 0.07, 0.62), SNOW, -0.05, 2.3, 0.24, { r: [0.42, 0, 0] });
  b.add(G.box(2.64, 0.07, 0.62), SNOW, -0.05, 2.3, -0.24, { r: [-0.42, 0, 0] });
  b.add(G.cyl(0.09, 0.09, 2.66, 8), '#ffffff', -0.05, 2.42, 0, { r: [0, 0, PI / 2] });
  // ランプと、つらら
  for (const x of [-0.85, 0.75]) {
    b.add(G.cyl(0.01, 0.01, 0.22, 4), '#222222', x, 1.98, 0.4);
    b.add(G.sph(0.08, 8, 6), '#ffd27a', x, 1.83, 0.4, { k: 2.6 });
  }
  for (let i = 0; i < 11; i++) b.add(G.cone(0.022, 0.12 + (i % 3) * 0.06, 6), '#cfeaff', -1.18 + i * 0.226, 1.86 - (i % 3) * 0.03, 0.68, { r: [PI, 0, 0], k: 1.3 });
  // 5つの品物を、台の上に大きく、うしろの棚に小さく
  CART_GOODS.forEach((id, i) => {
    b.add(itemGeometry(id), null, -0.93 + i * 0.44, 0.88, 0.32, { s: 0.38, r: [0, (i % 2) * 0.4 - 0.2, 0] });
    b.add(itemGeometry(CART_GOODS[(i + 2) % 5]), null, -0.85 + i * 0.4, 1.38, -0.4, { s: 0.28 });
  });
  b.add(G.box(2.1, 0.04, 0.26), '#b07a45', -0.05, 1.36, -0.4);
  b.add(G.box(1.86, 0.42, 0.05), '#3b2413', -0.05, 2.42, 0.62);
  return b.mesh();
}

class Cart {
  constructor(scene, sparks, signs) {
    Object.assign(this, { scene, sparks, signs, t: 0, on: false });
    const a = facing(CART_AT);
    this.solid = { ...CART_AT, r: 0 };
    this.spot = { x: CART_AT.x + Math.sin(a) * 1.35, z: CART_AT.z + Math.cos(a) * 1.35, r: 1.35, kind: 'stall', stall: CART, off: true };
    this.a = a;
  }
  // はじめて雪が降ったときに作る
  #build() {
    this.g = new THREE.Group();
    this.g.position.set(CART_AT.x, 0, CART_AT.z);
    this.g.rotation.y = this.a;
    this.g.add(cartMesh());
    this.signs.set(11, CART);
    this.g.add(new THREE.Mesh(this.signs.plane(11, 1.78, 0.35).translate(-0.05, 2.42, 0.65), this.signs.mat));
    this.scene.add(this.g);
    this.keeper = new Penguin(CART.keeper, { keeper: true });
    this.keeper.place(CART_AT.x + Math.sin(this.a) * -0.02, CART_AT.z + Math.cos(this.a) * -0.02, this.a);
    this.keeper.base = this.a;
    this.keeper.setEquip(CART.wear);
    this.scene.add(this.keeper.root);
  }
  update(dt, on, first) {
    if (on && !this.g) this.#build();
    if (!this.g) return;
    if (on !== this.on) {
      this.on = on;
      this.spot.off = !on;
      this.solid.r = on ? 1.3 : 0;
      if (!first) this.sparks.emit(CART_AT.x, 1, CART_AT.z, { n: 70, color: '#e8f3ff', speed: 1.9, up: 0.7, life: 1.4, size: 0.34, spread: 2, gravity: 0.5 });
    }
    this.t = first ? +on : clamp(this.t + (on ? dt : -dt) / 0.8, 0, 1);
    const k = Math.max(0.001, pop(this.t));
    this.g.visible = this.keeper.root.visible = this.t > 0;
    this.g.scale.set(k, k, k);
    this.keeper.root.scale.setScalar(k);
    this.keeper.root.position.y = 0.4 * k;
  }
}

// ---------- みんなの雪だるま ----------
const ballMat = new THREE.MeshLambertMaterial({ color: '#f1f6ff', emissive: '#3b4669' });
// 手で固めたような、すこしでこぼこの玉(半径1)
function ballGeometry(seed) {
  const g = new THREE.SphereGeometry(1, 28, 20);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 + 0.022 * Math.sin(x * 5.1 + seed) * Math.sin(y * 4.3 + seed * 2) + 0.018 * Math.sin(z * 6.7 + x * 3 + seed);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}
const deco = (f) => {
  const b = new Batch();
  f(b);
  return b.mesh();
};

class Snowman {
  constructor(scene, sparks) {
    Object.assign(this, { sparks, n: 0, p: 0, bump: 1, size: 0 });
    this.solid = { ...MAN_AT, r: 0 };
    this.spot = { ...MAN_AT, r: 2.3, kind: 'snowman', off: true };
    const g = (this.g = new THREE.Group());
    g.position.set(MAN_AT.x, 0, MAN_AT.z);
    g.rotation.y = facing(MAN_AT);
    g.visible = false;
    this.balls = [0, 1.7, 3.1].map((s) => new THREE.Mesh(ballGeometry(s), ballMat));
    // 飾りは、のる玉の半径を1とした大きさで作る
    const button = (b, y, z) => b.add(G.sph(0.075, 9, 7), '#1c1d24', 0, y, z);
    this.arms = deco((b) => {
      for (const s of [-1, 1]) {
        b.add(tube([[s * 0.85, 0.2, 0], [s * 1.5, 0.62, 0.1], [s * 2.0, 0.98, 0.2]], 0.055, 10, 6), '#5a381d');
        for (const [dx, dy] of [[0.28, 0.02], [0.05, 0.3], [-0.12, 0.26]]) b.add(tube([[s * 1.85, 0.88, 0.17], [s * (1.95 + dx), 1.0 + dy, 0.24]], 0.035, 4, 5), '#5a381d');
      }
      button(b, 0.42, 0.93);
      button(b, 0.02, 1.02);
      button(b, -0.38, 0.95);
    });
    this.face = deco((b) => {
      for (const s of [-1, 1]) {
        b.add(G.sph(0.11, 9, 7), '#1c1d24', s * 0.36, 0.26, 0.9);
        b.add(G.sph(0.12, 9, 7), '#ff9fb0', s * 0.6, -0.1, 0.78, { s: [1, 0.7, 0.35] });
      }
      b.add(G.cone(0.13, 0.85, 10), '#ff8f2e', 0, 0.03, 1.35, { r: [PI / 2, 0, 0] });
      for (let i = -2; i <= 2; i++) b.add(G.sph(0.055, 7, 6), '#1c1d24', i * 0.15, -0.38 + i * i * 0.035, 0.93 - i * i * 0.02);
    });
    this.dress = deco((b) => {
      b.add(G.cyl(0.62, 0.8, 0.95, 24), '#3f8fc9', 0.06, 1.28, 0, { r: [0, 0, -0.12] });
      b.add(G.tor(0.8, 0.07, 7, 28), '#e9eef5', 0, 0.82, 0, { r: [PI / 2, 0.12, 0] });
      b.add(G.tor(0.72, 0.045, 7, 28), '#ffd34d', 0.05, 1.22, 0, { r: [PI / 2, 0.12, 0] });
      b.add(G.tor(1.0, 0.23, 9, 28), '#c22a36', 0, -0.72, 0, { r: [PI / 2, 0, 0] });
      b.add(G.box(0.42, 0.95, 0.14), '#c22a36', 0.5, -1.2, 1.18, { r: [-0.22, 0.4, 0.1] });
      for (const y of [-1.38, -1.54]) b.add(G.box(0.43, 0.08, 0.16), '#fff4e2', 0.5 - (y + 1.2) * 0.1, y, 1.18 - (y + 1.2) * 0.22, { r: [-0.22, 0.4, 0.1] });
    });
    g.add(...this.balls, this.arms, this.face, this.dress);
    scene.add(g);
  }
  // n=いままでにのせた雪の数。ふえたら、ぽんとはずむ
  set(n) {
    if (n === this.n) return;
    const grew = n > this.n;
    this.n = n;
    if (!grew) return void (this.p = 0);
    this.bump = 0;
    this.sparks.emit(MAN_AT.x, this.top * 0.8, MAN_AT.z, { n: 16, color: '#e8f3ff', speed: 0.9, up: 0.5, life: 0.8, size: 0.2, spread: 0.6, gravity: 1.2 });
  }
  get done() {
    return this.n >= SNOWMAN.need;
  }
  get top() {
    return this.balls[2].visible ? this.balls[2].position.y + this.balls[2].scale.y : 0.6;
  }
  // w=天気。積もりはじめると小さな雪の山ができ、とけると、だんだん小さくなって消える
  update(dt, w, first) {
    const want = w.on ? seg(w.cover, 0.02, 0.1) : seg(w.cover, 0, 0.4);
    this.size += (want - this.size) * (first ? 1 : ease(2.5, dt));
    const live = this.size > 0.03;
    this.g.visible = live;
    this.spot.off = !live || this.done || (!w.on && w.cover < 0.4);
    if (!live) {
      this.solid.r = 0;
      return;
    }
    this.p += (Math.min(1, this.n / SNOWMAN.need) - this.p) * (first ? 1 : ease(6, dt));
    this.bump = Math.min(1, this.bump + dt * 2.4);
    const hop = Math.sin(this.bump * PI * 2) * 0.05 * (1 - this.bump);
    this.g.scale.set(this.size * (1 + hop), this.size * (1 - hop), this.size * (1 + hop));
    const { p } = this;
    const [b1, b2, b3] = this.balls;
    const r1 = 0.34 + 0.32 * seg(p, 0, 0.42) ** 0.7;
    const r2 = 0.48 * seg(p, 0.4, 0.72) ** 0.6;
    const r3 = 0.35 * seg(p, 0.7, 0.92) ** 0.6;
    const flat = 0.45 + 0.47 * seg(p, 0, 0.2); // はじめは、こんもりした山
    b1.scale.set(r1 * (1.25 - 0.25 * seg(p, 0, 0.3)), r1 * flat, r1 * (1.25 - 0.25 * seg(p, 0, 0.3)));
    b1.position.y = r1 * flat * 0.86;
    b2.visible = r2 > 0.02;
    b2.scale.setScalar(Math.max(0.001, r2));
    b2.position.y = b1.position.y + r1 * flat * 0.72 + r2 * 0.62;
    b3.visible = r3 > 0.02;
    b3.scale.setScalar(Math.max(0.001, r3));
    b3.position.y = b2.position.y + r2 * 0.74 + r3 * 0.66;
    for (const [m, on, at] of [[this.arms, p > 0.74, b2], [this.face, p > 0.93, b3], [this.dress, this.done && p > 0.97, b3]]) {
      m.visible = on;
      m.position.copy(at.position);
      m.scale.copy(at.scale);
    }
    this.solid.r = (0.45 + r1 * 0.75) * Math.min(1, this.size * 1.2);
  }
}

export class SnowDay {
  constructor(scene, sparks, signs) {
    this.cart = new Cart(scene, sparks, signs);
    this.man = new Snowman(scene, sparks);
    this.first = true;
  }
  get spots() {
    return [this.cart.spot, this.man.spot];
  }
  get solids() {
    return [this.cart.solid, this.man.solid];
  }
  update(dt, w) {
    this.cart.update(dt, w.on, this.first);
    this.man.update(dt, w, this.first);
    this.first = false;
  }
}
