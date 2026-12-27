import * as THREE from '../vendor/three.min.js';
import { Batch, G, angleDiff, clamp, ease, heartShape, lerp, paint, starShape } from './util.js';
import { GAMES } from './data.js';
import { t as tr } from './i18n.js';
import { itemGeometry } from './items3d.js';
import { Penguin } from './penguin.js';
import { Hearts, Meter, Stage, V, counter, garland, mix, night, pick, planks, rand, sightMesh } from './stage.js';

// 縁日の遊びを、クリスマスマーケット風に作りかえた6つ。どれも中身が毎回変わる。
const PI = Math.PI;
const flat = { r: [PI / 2, 0, 0] };
const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, ...o });

// ==================== 金魚すくい ====================
// 押しているあいだ、ウエハースのポイが水に入る。はなすとすくいあげる。水の中で長く、速く動かすほどふやける
const FISH = {
  red: { r: 0.1, speed: 0.34, weight: 0.12, k: 0 },
  black: { r: 0.12, speed: 0.26, weight: 0.22, k: 1 },
  gold: { r: 0.09, speed: 0.72, weight: 0.18, k: 2 },
};
const POOL = 1.0;
const NET = 0.2; // ポイの半径。大きいほどやさしい
const SOAK = 0.055; // 水の中で1秒に弱る割合。小さいほどやさしい
function fishGeometry(body, fin, boss) {
  const b = new Batch();
  const c = Array.isArray(body) ? body : [body];
  for (let i = 0; i < 6; i++) b.add(G.sph(0.42 * Math.sin(PI * (0.25 + i * 0.12)), 10, 7), c[i % c.length], 0, 0, 0.55 - i * 0.25, { s: [0.85, 0.62, 0.75], k: 1.15 });
  for (const s of [-1, 1]) {
    b.add(G.sph(0.4, 8, 6), fin, s * 0.2, 0, -1.12, { s: [0.45, 0.16, 1.25], r: [0, s * -0.45, 0] });
    b.add(G.sph(0.3, 8, 6), fin, s * 0.45, -0.02, 0.16, { s: [1, 0.12, 0.55], r: [0, s * 0.6, 0] });
    b.add(G.sph(boss ? 0.07 : 0.1, 7, 5), '#1c1d24', s * 0.3, 0.12, 0.58);
  }
  b.add(G.sph(0.22, 8, 6), fin, 0, 0.27, -0.05, { s: [0.2, 0.7, 1.5] });
  return b.geometry();
}
export class Scoop extends Stage {
  constructor(aspect, touch) {
    super('#16283c');
    const g = GAMES.teich;
    this.nets = g.nets;
    this.time = g.time;
    this.t = 0;
    this.hint = tr(touch ? 'scoopTouch' : 'scoopPc');
    const b = new Batch();
    for (let i = 0; i < 12; i++) b.add(G.box(0.49, 0.1, 9), i % 2 ? '#6d4a30' : '#634229', -2.75 + i * 0.5, -0.4, 0);
    b.add(new THREE.CylinderGeometry(1.16, 1.06, 0.34, 40, 1, true), '#8a5a30', 0, -0.17, 0);
    b.add(G.tor(1.11, 0.055, 8, 48), '#c22a36', 0, 0.02, 0, flat);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * PI * 2;
      b.add(G.cone(0.055, 0.2, 5), i % 2 ? '#2e7a4a' : '#256640', Math.cos(a) * 1.12, 0.07, Math.sin(a) * 1.12, { r: [PI / 2, 0, -a] });
      if (i % 2) b.add(G.sph(0.03, 6, 5), i % 4 === 1 ? '#ffb93c' : '#ff6a55', Math.cos(a) * 1.13, 0.12, Math.sin(a) * 1.13, { k: 2.2 });
    }
    b.add(G.cyl(1.1, 1.1, 0.02, 40), '#2a86c4', 0, -0.2, 0, { k: 1.1 });
    for (let i = 0; i < 22; i++) b.add(G.sph(0.035 + (i % 3) * 0.012, 6, 5), ['#d8eaf5', '#a7c4d8', '#7fa6c0'][i % 3], Math.cos(i * 2.4) * Math.sqrt((i + 1) / 23) * 0.98, -0.18, Math.sin(i * 2.4) * Math.sqrt((i + 1) / 23) * 0.98, { s: [1, 0.4, 1] });
    this.scene.add(b.mesh());
    this.water = new THREE.Mesh(new THREE.CircleGeometry(1.07, 48).rotateX(-PI / 2), basic('#8fd4ff', { opacity: 0.13, depthWrite: false }));
    this.water.position.y = 0.0;
    this.scene.add(this.water);
    // 水面のきらきら
    const s = new Batch();
    for (let i = 0; i < 16; i++) s.add(G.tor(0.09 + (i % 3) * 0.05, 0.005, 4, 14, 1.6), '#ffffff', Math.cos(i * 2.4) * Math.sqrt(i / 16) * 0.95, 0.006, Math.sin(i * 2.4) * Math.sqrt(i / 16) * 0.95, { r: [PI / 2, 0, i] });
    this.shine = new THREE.Mesh(s.geometry(), basic('#ffffff', { opacity: 0.35 }));
    this.scene.add(this.shine);
    this.geo = { red: fishGeometry('#ff5a2c', '#ffb08a'), black: fishGeometry('#343a4c', '#7a84a0'), gold: fishGeometry('#ffc93c', '#fff0b0'), boss: fishGeometry(['#f0452c', '#fffaf0', '#fffaf0', '#f0452c'], '#ffe3d6', true) };
    this.fish = [];
    const n = Math.round(rand(9, 12));
    for (let i = 0; i < n; i++) this.#add(pick(['red', 'red', 'red', 'black', 'black', i < 6 ? 'gold' : 'red']));
    this.bossAt = rand(8, 18);
    // ポイ
    const h = new Batch();
    h.add(G.tor(NET, 0.018, 7, 32), '#c22a36', 0, 0, 0, flat);
    h.add(G.box(0.045, 0.02, 0.42), '#c22a36', 0, 0, NET + 0.2);
    this.net = new THREE.Group();
    this.net.add(h.mesh());
    this.paper = new THREE.Mesh(new THREE.CircleGeometry(NET, 30).rotateX(-PI / 2), basic('#ffe9c0', { opacity: 0.9, side: THREE.DoubleSide }));
    this.net.add(this.paper);
    const r = new Batch();
    for (let i = 0; i < 5; i++) r.add(G.box(0.012, 0.004, 0.13), '#7a4a26', Math.sin(i * 1.9) * 0.08, 0.006, Math.cos(i * 1.9) * 0.08, { r: [0, i * 1.3, 0] });
    this.rips = r.mesh();
    this.net.add(this.rips);
    this.scene.add(this.net);
    this.pos = V(0, 0, 0.3);
    this.want = V(0, 0, 0.3);
    this.floor = new THREE.Plane(V(0, 1, 0), 0);
    this.hp = 1;
    this.dip = false;
    this.lift = 0;
    this.resize(aspect);
  }
  resize(aspect) {
    this.frame(aspect, 2.36, V(0, 0, 0.04), V(0, 1, 0.42), 2.5, 2.5);
  }
  #add(kind) {
    const f = FISH[kind];
    const m = new THREE.Mesh(this.geo[kind], paint);
    m.scale.setScalar(f.r);
    this.scene.add(m);
    const a = rand(0, 7);
    const q = Math.sqrt(Math.random()) * 0.8;
    this.fish.push({ kind, f, m, x: Math.cos(a) * q, z: Math.sin(a) * q, a: rand(0, 7), turn: 0, dash: 0, ph: rand(0, 7), born: 0 });
  }
  #callBoss() {
    const m = new THREE.Mesh(this.geo.boss, paint);
    m.scale.setScalar(0.24);
    this.scene.add(m);
    this.boss = { kind: 'boss', f: { r: 0.24, speed: 0.42, weight: 0.3 }, m, x: 0, z: -0.8, a: 0, turn: 0, dash: 0, ph: 0, born: 0, hp: 3, hearts: new Hearts(this.scene, 3) };
    this.boss.hearts.set(3);
    this.fish.push(this.boss);
    this.pop(V(0, 0.1, -0.5), tr('scoopBoss'));
    this.sound?.('boss');
  }
  #to(x, y, touch) {
    const p = this.hitPlane(x, y, this.floor);
    if (!p) return;
    if (touch) p.z -= 0.3; // 指でポイがかくれないように、少し奥へ
    const r = Math.hypot(p.x, p.z);
    if (r > POOL) p.multiplyScalar(POOL / r);
    this.want.set(p.x, 0, p.z);
  }
  down(x, y, touch) {
    this.#to(x, y, touch);
    if (touch && !this.dip) this.pos.copy(this.want);
    this.held = touch;
    this.#dip();
  }
  move(x, y, touch) {
    if (!touch || this.held) this.#to(x, y, touch);
  }
  up() {
    this.held = false;
    this.#scoop();
  }
  cancel() {
    this.held = this.dip = false;
  }
  steer(x, y, dt) {
    this.want.x += x * dt * 1.1;
    this.want.z -= y * dt * 1.1;
    const r = Math.hypot(this.want.x, this.want.z);
    if (r > POOL) this.want.multiplyScalar(POOL / r);
  }
  fire() {
    if (this.dip) this.#scoop();
    else this.#dip();
  }
  #dip() {
    if (this.dip || this.lift > 0 || this.nets <= 0 || this.time <= 0) return;
    this.dip = true;
    this.sound?.('splash');
  }
  #scoop() {
    if (!this.dip) return;
    this.dip = false;
    this.lift = 0.55;
    // まん中に近い魚から順に、ポイがもつだけすくう
    const near = this.fish.map((q) => [Math.hypot(q.x - this.pos.x, q.z - this.pos.z), q]).filter(([d, q]) => d < NET * (q === this.boss ? 1.5 : 0.95)).sort((a, b) => a[0] - b[0]);
    let got = 0;
    for (const [d, q] of near.slice(0, 3)) {
      this.hp -= q.f.weight * (0.55 + (d / NET) * 0.75);
      if (q === this.boss) {
        q.hp--;
        q.hearts.set(q.hp);
        q.dash = 1.2;
        if (q.hp > 0) {
          this.gain(V(q.x, 0.15, q.z), 1, 1);
          this.sound?.('hit');
          break;
        }
      }
      if (this.hp <= 0 && q !== this.boss) break;
      got++;
      this.#catch(q);
    }
    if (this.hp <= 0) this.#rip();
    else if (!near.length) this.sound?.('miss');
    else if (got) this.sound?.('hit');
  }
  #catch(q) {
    const g = GAMES.teich;
    this.fish.splice(this.fish.indexOf(q), 1);
    q.fly = 0;
    (this.caught ||= []).push(q);
    const at = V(q.x, 0.15, q.z);
    if (q === this.boss) {
      q.hearts.g.visible = false;
      this.gain(at, g.boss, 4);
      this.burst(at, ['#ffd97a', '#8fd4ff', '#ff8a6a'], 26, 1.8);
      this.sound?.('win');
      return;
    }
    this.gain(at, g.coins[q.f.k], q.f.k + 1);
    if (q.kind === 'gold') this.burst(at, '#ffe08a', 12, 1.2);
    setTimeout(() => !this.done && this.#add(pick(['red', 'red', 'black', 'gold'])), 1500);
  }
  #rip() {
    this.nets--;
    this.held = this.dip = false;
    this.lift = 0.9;
    this.torn = true;
    this.pop(this.pos.clone().setY(0.15), tr('scoopRip'));
    this.burst(this.pos.clone().setY(0.08), '#ffe9c0', 12, 0.9, 0.05);
    this.sound?.('crack');
  }
  update(dt) {
    this.t += dt;
    this.time = Math.max(0, this.time - dt);
    this.updateBits(dt);
    if (this.time <= 0 && this.dip) this.#scoop();
    const before = this.pos.clone();
    this.pos.lerp(this.want, ease(this.dip ? 9 : 14, dt));
    const v = this.pos.distanceTo(before) / Math.max(dt, 0.001);
    if (this.dip) {
      this.hp -= dt * (SOAK + Math.max(0, v - 0.25) * 0.2);
      if (this.hp <= 0) this.#rip();
    }
    if (this.lift > 0) {
      this.lift -= dt;
      if (this.lift <= 0 && this.torn) {
        this.torn = false;
        this.hp = 1;
      }
    } else if (this.held && !this.dip) this.#dip(); // ポイが上がりきる前に押していた
    const y = this.dip ? -0.045 : 0.09 + Math.sin(clamp(this.lift / 0.55, 0, 1) * PI) * 0.16;
    this.net.position.set(this.pos.x, lerp(this.net.position.y, y, ease(16, dt)), this.pos.z);
    this.net.visible = this.nets > 0;
    const hp = clamp(this.hp, 0, 1);
    this.paper.visible = !this.torn;
    this.paper.material.color.set('#8fc4dd').lerp(new THREE.Color('#ffe9c0'), hp);
    this.paper.material.opacity = 0.3 + hp * 0.6;
    this.rips.visible = !this.torn && hp < 0.5;
    this.rips.scale.setScalar(1 + (0.5 - hp));
    this.shine.rotation.y = Math.sin(this.t * 0.4) * 0.3;
    this.shine.material.opacity = 0.25 + Math.sin(this.t * 1.7) * 0.12;
    if (!this.boss && this.t > this.bossAt && this.time > 9) this.#callBoss();
    for (const q of this.fish) this.#swim(q, dt, v);
    for (const q of this.caught || []) {
      q.fly += dt;
      q.m.position.set(q.x, 0.1 + q.fly * 2.2, q.z + q.fly * 0.9);
      q.m.rotation.x = -q.fly * 5;
      q.m.scale.setScalar(q.f.r * Math.max(0.01, 1 - q.fly * 1.3));
      if (q.fly > 0.75) this.scene.remove(q.m);
    }
    this.caught = this.caught?.filter((q) => q.fly <= 0.75);
    if (this.nets <= 0 || this.time <= 0) this.end = (this.end ?? 0.9) - dt;
    if (this.end < 0) this.done = true;
  }
  #swim(q, dt, v) {
    q.born += dt;
    q.turn += rand(-6, 6) * dt;
    q.turn *= 0.97;
    let a = q.a + q.turn * dt * 2;
    const r = Math.hypot(q.x, q.z);
    const edge = 0.94 - q.f.r;
    if (r > edge * 0.8) a += angleDiff(a, Math.atan2(-q.x, -q.z)) * dt * 3.2;
    // 水の中のポイから逃げる。そっと動かせば気づかれにくい
    const [dx, dz] = [q.x - this.pos.x, q.z - this.pos.z];
    if (this.dip && Math.hypot(dx, dz) < 0.46 && v > 0.5) {
      a += angleDiff(a, Math.atan2(dx, dz)) * dt * 6;
      q.dash = Math.max(q.dash, 0.5);
    }
    if (Math.random() < dt * 0.18) q.dash = 0.6;
    q.dash = Math.max(0, q.dash - dt);
    q.a = a;
    const s = q.f.speed * (q.dash > 0 ? 2.1 : 0.75 + 0.35 * Math.sin(this.t * 1.1 + q.ph));
    q.x += Math.sin(a) * s * dt;
    q.z += Math.cos(a) * s * dt;
    const r2 = Math.hypot(q.x, q.z);
    if (r2 > edge) {
      q.x *= edge / r2;
      q.z *= edge / r2;
    }
    q.m.position.set(q.x, -0.06, q.z);
    q.m.rotation.set(0, a + Math.sin(this.t * (6 + s * 9) + q.ph) * 0.2, 0);
    q.m.scale.setScalar(q.f.r * clamp(q.born * 2, 0.01, 1));
    if (q.hearts) q.hearts.g.position.set(q.x, 0.2, q.z - 0.3);
  }
  get status() {
    return tr('scoopStatus', this.nets, Math.ceil(this.time));
  }
}

// ==================== 雪だるま落とし ====================
// 針が緑のところに来た瞬間にたたくと、いちばん下の段がぬける
const LAYERS = ['#c22a36', '#ffd34d', '#4aa3df', '#2f9a5f', '#ff8fb0', '#b58cff', '#ff9d4a'];
const DH = 0.17;
export class SnowStack extends Stage {
  constructor(aspect, touch) {
    super('#1c2a44', true);
    const g = GAMES.turm;
    this.time = g.time;
    this.miss = g.miss;
    this.round = 0;
    this.hint = tr(touch ? 'stackTouch' : 'stackPc');
    this.tap = true;
    const b = new Batch();
    planks(b, 5.2, 5, -1.1, -0.1, ['#2a3f66', '#30476f', '#25385b']);
    b.add(G.box(5.2, 0.1, 3), '#e9f2ff', 0, -0.05, 0);
    counter(b, -0.1, 1.5, '#33486e');
    b.add(G.cyl(0.62, 0.7, 0.14, 30), '#8a5a30', 0, 0.07, 0);
    garland(b, 4.7, 3.0, -0.95);
    for (let i = 0; i < 9; i++) b.add(G.sph(0.3, 10, 7), '#f7fbff', -2.3 + i * 0.58, 0, -0.8, { s: [1.3, 0.5, 0.8] });
    this.scene.add(b.mesh());
    const m = new Batch();
    m.add(G.cyl(0.13, 0.13, 0.4, 16), '#8a5a30', 0, 0, 0, { r: [0, 0, PI / 2] });
    for (const x of [-0.17, 0.17]) m.add(G.cyl(0.137, 0.137, 0.05, 16), '#c22a36', x, 0, 0, { r: [0, 0, PI / 2] });
    m.add(G.cyl(0.03, 0.035, 0.75, 8), '#d2a066', 0.02, -0.02, 0.4, flat);
    this.mallet = m.mesh();
    this.scene.add(this.mallet);
    this.swing = 0;
    this.meter = new Meter(this.scene, 1.68, V(0, 2.3, 0.45), 1);
    this.head = new THREE.Mesh(itemGeometry('schneem'), paint);
    this.head.scale.setScalar(0.72);
    this.scene.add(this.head);
    this.layers = [];
    this.flying = [];
    this.shake = 0;
    this.#build();
    this.resize(aspect);
  }
  #build() {
    this.round++;
    const n = Math.min(7, 4 + this.round + Math.round(rand(-0.4, 0.9)));
    const gold = Math.floor(rand(0, n));
    const ice = this.round > 1 || Math.random() < 0.5 ? Math.floor(rand(1, n)) : -1;
    const colors = mix(LAYERS);
    for (let i = 0; i < n; i++) {
      const kind = i === ice ? 'ice' : i === gold ? 'gold' : 'plain';
      const b = new Batch();
      const c = kind === 'ice' ? '#bfe6ff' : kind === 'gold' ? '#ffc93c' : colors[i % colors.length];
      const r = 0.36 + rand(-0.03, 0.03);
      b.add(G.cyl(r, r, DH * 0.94, 30), c, 0, 0, 0, { k: kind === 'gold' ? 1.4 : kind === 'ice' ? 1.2 : 1.05 });
      if (kind === 'plain') for (let k = 0; k < 9; k++) b.add(G.sph(0.028, 6, 5), '#ffffff', Math.cos((k / 9) * PI * 2) * r, 0, Math.sin((k / 9) * PI * 2) * r);
      else if (kind === 'gold') for (let k = 0; k < 6; k++) b.add(G.ext(starShape(0.06, 0.027), 0.02), '#fff6d0', Math.sin((k / 6) * PI * 2) * r, 0, Math.cos((k / 6) * PI * 2) * r, { r: [0, (k / 6) * PI * 2, 0], k: 1.3 });
      else for (let k = 0; k < 7; k++) b.add(G.cone(0.04, 0.12, 5), '#ffffff', Math.cos(k * 0.9) * r, -DH * 0.4, Math.sin(k * 0.9) * r, { r: [PI, 0, 0], k: 1.2 });
      const m = b.mesh();
      this.scene.add(m);
      this.layers.push({ m, kind, hp: kind === 'ice' ? 2 : 1, y: 0.14 + DH * (i + 0.5) + 1.2 + i * 0.12, v: 0 });
    }
    this.hy = 0.14 + DH * n + 2.4;
    this.hv = 0;
    this.#set();
  }
  // 進むほど、当たりがせまく針が速く。値は少しずつちがう
  #set() {
    const k = this.count * 0.017 + this.round * 0.06;
    this.meter.reset(clamp(rand(0.36, 0.46) - k, 0.15, 0.46), 0.08, rand(0.9, 1.2) + k * 1.6);
  }
  resize(aspect) {
    this.frame(aspect, 2.3, V(0, 1.2, 0), V(0, 0.22, 1), 3.4, 3.1);
  }
  down() {
    this.fire();
  }
  fire() {
    if (this.swing > 0 || this.time <= 0 || this.miss <= 0 || !this.layers.length || this.layers[0].y > 0.14 + DH * 0.5 + 0.15) return;
    this.swing = 0.42;
    this.hitNow = this.meter.stop();
  }
  #strike({ hit }) {
    const g = GAMES.turm;
    const q = this.layers[0];
    const at = V(0.1, q.y + 0.1, 0.45);
    if (!hit) {
      this.miss--;
      this.shake = 1;
      this.sound?.('miss');
      this.pop(at, tr(this.miss > 0 ? 'stackWobble' : 'stackFall'));
      if (this.miss <= 0) this.#collapse();
      return;
    }
    if (--q.hp > 0 && hit < 2) {
      this.shake = 0.4;
      this.sound?.('crack');
      this.pop(at, tr('stackIce'));
      this.burst(at, '#dff3ff', 14, 1.3);
      return;
    }
    this.layers.shift();
    this.flying.push({ m: q.m, v: V(-3.4, 0.7, rand(-0.3, 0.6)), w: rand(-9, 9), t: 0 });
    this.gain(at, q.kind === 'gold' ? g.gold : g.coins[hit - 1], hit);
    if (hit > 1 || q.kind === 'gold') this.burst(at, ['#ffe08a', '#fff6d0'], 14);
    this.sound?.('bonk');
    if (this.layers.length) this.#set();
    else {
      this.pop(V(0, 1.2, 0.4), tr('stackClear', g.clear));
      this.coins += g.clear;
      this.count += 2;
      this.sound?.('win');
      this.burst(V(0, 0.7, 0.4), ['#ff6a55', '#ffd34d', '#7fd4ff', '#8dffb0'], 30, 2.2);
      this.time = Math.min(this.time + 4, 40);
      this.wait = 1.1;
    }
  }
  #collapse() {
    for (const [i, q] of this.layers.entries()) this.flying.push({ m: q.m, v: V(rand(-1.4, 1.4), 1 + i * 0.25, rand(0, 1.2)), w: rand(-5, 5), t: 0 });
    this.layers = [];
    this.fallen = 0.001;
    this.sound?.('crack');
  }
  update(dt) {
    this.time = Math.max(0, this.time - dt);
    this.updateBits(dt);
    this.meter.update(dt);
    if (this.swing > 0) {
      const was = this.swing;
      this.swing -= dt;
      if (was > 0.24 && this.swing <= 0.24) this.#strike(this.hitNow);
    }
    const k = this.swing > 0.24 ? (0.42 - this.swing) / 0.18 : Math.max(0, this.swing) / 0.24;
    this.mallet.position.set(lerp(1.0, 0.52, k * k), 0.14 + DH * 0.5, 0.15);
    this.mallet.rotation.y = lerp(0.7, 0, k);
    this.shake = Math.max(0, this.shake - dt * 1.4);
    const sway = Math.sin(this.time * 24) * this.shake * 0.05;
    let base = 0.14;
    this.layers.forEach((q, i) => {
      const want = base + DH * (i + 0.5);
      q.v -= dt * 16;
      q.y += q.v * dt;
      if (q.y < want) {
        q.y = want;
        q.v = Math.max(0, -q.v * 0.18 - 0.2);
      }
      q.m.position.set(sway * (i + 1) * 0.5, q.y, 0);
      q.m.rotation.y += dt * 0.15;
    });
    base += DH * this.layers.length;
    this.hv -= dt * 16;
    this.hy = Math.max(base, this.hy + this.hv * dt);
    if (this.hy === base) this.hv = 0;
    if (this.fallen) this.fallen += dt;
    this.head.position.set(sway * (this.layers.length + 1) * 0.5 + (this.fallen ? this.fallen * 0.5 : 0), this.hy, 0);
    this.head.rotation.z = this.fallen ? -Math.min(1.5, this.fallen * 2.4) : -sway * 0.6;
    for (const f of this.flying) {
      f.t += dt;
      f.v.y -= dt * 6;
      f.m.position.addScaledVector(f.v, dt);
      f.m.position.y = Math.max(DH / 2, f.m.position.y);
      f.m.rotation.z += f.w * dt * (f.m.position.y > DH ? 1 : 0.2);
      if (f.t > 1.4) this.scene.remove(f.m);
    }
    this.flying = this.flying.filter((f) => f.t <= 1.4);
    if (this.wait > 0 && (this.wait -= dt) <= 0 && this.time > 0) this.#build();
    if ((this.time <= 0 && this.swing <= 0) || this.miss <= 0) this.end = (this.end ?? 1) - dt;
    if (this.end < 0) this.done = true;
  }
  get status() {
    return tr('stackStatus', this.miss, Math.ceil(this.time));
  }
}

// ==================== クッキーの型ぬき ====================
// 線にそって、ゆっくりなぞる。はみ出したり急いだりするとひびが入る
const shape = (f) => {
  const s = new THREE.Shape();
  f(s);
  s.closePath();
  return s;
};
// value=きれいにぬけたときのコイン。むずかしい形ほど高い
export const COOKIES = [
  { value: 5, s: () => heartShape(1.15) },
  { value: 5, s: () => shape((s) => { s.absarc(0, 0, 0.58, PI * 0.3, PI * 1.7, false); s.absarc(0.3, 0, 0.5, PI * 1.58, PI * 0.42, true); }) },
  { value: 6, s: () => shape((s) => { s.moveTo(-0.62, 0); s.bezierCurveTo(-0.4, 0.42, 0.1, 0.4, 0.3, 0.1); s.lineTo(0.62, 0.34); s.lineTo(0.5, 0); s.lineTo(0.62, -0.34); s.lineTo(0.3, -0.1); s.bezierCurveTo(0.1, -0.4, -0.4, -0.42, -0.62, 0); }) },
  { value: 6, s: () => shape((s) => { s.moveTo(-0.1, 0.55); s.bezierCurveTo(-0.45, 0.5, -0.25, -0.05, -0.58, -0.32); s.lineTo(-0.15, -0.32); s.quadraticCurveTo(0, -0.62, 0.15, -0.32); s.lineTo(0.58, -0.32); s.bezierCurveTo(0.25, -0.05, 0.45, 0.5, 0.1, 0.55); s.quadraticCurveTo(0, 0.68, -0.1, 0.55); }) },
  { value: 7, s: () => shape((s) => [[-0.1, -0.62], [-0.1, -0.42], [-0.52, -0.42], [-0.24, -0.08], [-0.4, -0.08], [-0.16, 0.24], [-0.27, 0.24], [0, 0.66], [0.27, 0.24], [0.16, 0.24], [0.4, -0.08], [0.24, -0.08], [0.52, -0.42], [0.1, -0.42], [0.1, -0.62]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p))) },
  { value: 7, s: () => starShape(0.66, 0.29) },
  { value: 8, s: () => shape((s) => { s.moveTo(0, 0.66); s.bezierCurveTo(0.3, 0.66, 0.3, 0.4, 0.3, 0.3); s.lineTo(0.56, -0.1); s.lineTo(0.38, -0.08); s.bezierCurveTo(0.42, -0.35, 0.3, -0.48, 0.24, -0.5); s.lineTo(0.38, -0.62); s.lineTo(0, -0.56); s.lineTo(-0.38, -0.62); s.lineTo(-0.24, -0.5); s.bezierCurveTo(-0.3, -0.48, -0.42, -0.35, -0.38, -0.08); s.lineTo(-0.56, -0.1); s.lineTo(-0.3, 0.3); s.bezierCurveTo(-0.3, 0.4, -0.3, 0.66, 0, 0.66); }) },
];
const NEAR = 0.105; // 線をなぞれる広さ(メートル)。大きいほどやさしい
const OFF = 0.17; // これだけ線からはなれると、ひびが入る
export class CookieCut extends Stage {
  constructor(aspect, touch) {
    super('#33261c');
    const g = GAMES.keks;
    this.time = g.time;
    this.touch = touch;
    this.hint = tr(touch ? 'cookieTouch' : 'cookiePc');
    const b = new Batch();
    for (let i = 0; i < 12; i++) b.add(G.box(0.49, 0.1, 5), i % 2 ? '#8a5a30' : '#7d5029', -2.75 + i * 0.5, -0.12, 0);
    for (const [x, z, id, s, r] of [[-0.95, -0.98, 'keksm', 0.5, 0.4], [0.98, -0.95, 'ausst', 0.46, -0.5], [0.98, 1.05, 'kekst', 0.5, 0.6]]) b.add(itemGeometry(id), null, x, -0.04, z, { s, r: [-PI / 2, 0, r] });
    this.scene.add(b.mesh());
    this.queue = mix(COOKIES).slice(0, g.cookies);
    this.dots = new THREE.InstancedMesh(G.sph(0.021, 8, 6), new THREE.MeshBasicMaterial(), 150);
    this.dots.frustumCulled = false;
    this.scene.add(this.dots);
    const n = new Batch();
    n.add(G.cone(0.02, 0.16, 8), '#dfe6ee', 0, 0.08, 0, { r: [PI, 0, 0], k: 1.3 });
    n.add(G.cyl(0.035, 0.028, 0.26, 10), '#c22a36', 0, 0.28, 0);
    n.add(G.sph(0.035, 8, 6), '#ffd34d', 0, 0.42, 0);
    this.needle = n.mesh();
    this.needle.rotation.set(0.5, 0, -0.5);
    this.scene.add(this.needle);
    this.floor = new THREE.Plane(V(0, 1, 0), 0);
    this.t = 0;
    this.speed = 0;
    this.#next();
    this.resize(aspect);
  }
  #next() {
    const c = this.queue.shift();
    if (this.dough) {
      this.old = { g: this.dough, t: 0 };
      this.dough = null;
    }
    if (!c) {
      this.end = 0.9;
      return;
    }
    this.cookie = c;
    const s = c.s();
    const turn = rand(-0.35, 0.35); // 向きも少しずつちがう
    const all = s.getSpacedPoints(118).slice(0, -1);
    this.pts = all.map((p) => ({ x: p.x * Math.cos(turn) - p.y * Math.sin(turn), z: -(p.x * Math.sin(turn) + p.y * Math.cos(turn)), on: false }));
    const b = new Batch();
    const color = pick(['#e2b06a', '#d99f58', '#c98a4a', '#b87a46']);
    b.add(G.cyl(0.97, 1.0, 0.07, 44), color, 0, -0.035, 0);
    for (let i = 0; i < 26; i++) b.add(G.sph(0.014, 5, 4), '#fff3da', Math.cos(i * 2.4) * Math.sqrt(i / 26) * 0.93, 0.002, Math.sin(i * 2.4) * Math.sqrt(i / 26) * 0.93);
    this.dough = new THREE.Group();
    this.dough.add(b.mesh());
    this.scene.add(this.dough);
    this.piece = new THREE.Mesh(new Batch().add(G.ext(s, 0.07), color, 0, 0, 0, { r: [-PI / 2, 0, 0], k: 1.12 }).geometry(), paint);
    this.piece.rotation.y = turn;
    this.piece.visible = false;
    this.scene.add(this.piece);
    // ぬいたあとの穴
    this.hole = new Batch().add(G.ext(s, 0.004), '#5a3216', 0, 0.004, 0, { r: [-PI / 2, turn, 0] }).mesh();
    this.hole.rotation.y = 0;
    this.hole.visible = false;
    this.dough.add(this.hole);
    this.cracks = 0;
    this.limit = rand(1.5, 2.1); // 生地のもろさ。速くなぞれる限度
    this.on = false;
    this.cool = 0;
    this.pos = V(this.pts[0].x, 0, this.pts[0].z);
    this.want = this.pos.clone();
    this.press = false;
    this.#paint();
  }
  #paint() {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    this.pts.forEach((p, i) => {
      o.position.set(p.x, 0.008, p.z);
      o.scale.set(1, 0.4, 1).multiplyScalar(p.on ? 1.35 : 1);
      o.updateMatrix();
      this.dots.setMatrixAt(i, o.matrix);
      this.dots.setColorAt(i, c.set(p.on ? '#fff6d8' : '#6a3a18'));
    });
    this.dots.count = this.pts.length;
    this.dots.instanceMatrix.needsUpdate = true;
    this.dots.instanceColor.needsUpdate = true;
  }
  resize(aspect) {
    this.frame(aspect, 2.2, V(0, 0, 0.02), V(0, 1, 0.3), 2.3, 2.15);
  }
  #to(x, y, touch) {
    const p = this.hitPlane(x, y, this.floor);
    if (!p) return;
    if (touch) p.z -= 0.26; // 針は指の少し上に
    this.want.set(clamp(p.x, -1.1, 1.1), 0, clamp(p.z, -1.1, 1.1));
  }
  down(x, y, touch) {
    this.#to(x, y, touch);
    this.pos.copy(this.want);
    this.press = true;
    this.on = false;
  }
  move(x, y, touch) {
    this.#to(x, y, touch);
  }
  up() {
    this.press = false;
    this.on = false;
  }
  cancel() {
    this.up();
  }
  steer(x, y, dt) {
    this.want.x = clamp(this.want.x + x * dt * 0.62, -1.1, 1.1);
    this.want.z = clamp(this.want.z - y * dt * 0.62, -1.1, 1.1);
  }
  fire() {
    this.press = !this.press;
    this.on = false;
  }
  #near(x, z) {
    let best = Infinity;
    for (const p of this.pts) best = Math.min(best, Math.hypot(p.x - x, p.z - z));
    return best;
  }
  #crack() {
    this.cool = 0.9;
    this.on = false;
    this.cracks++;
    this.sound?.('crack');
    const b = new Batch();
    let [x, z, a] = [this.pos.x, this.pos.z, rand(0, 7)];
    for (let i = 0; i < 6; i++) {
      const L = rand(0.07, 0.15);
      b.add(G.box(0.022, 0.006, L), '#3a200e', x + (Math.sin(a) * L) / 2, 0.006, z + (Math.cos(a) * L) / 2, { r: [0, a, 0] });
      x += Math.sin(a) * L;
      z += Math.cos(a) * L;
      a += rand(-0.9, 0.9);
    }
    this.dough.add(b.mesh());
    this.pop(this.pos.clone().setY(0.1), tr('cookieCrack', GAMES.keks.cracks - this.cracks));
    this.burst(this.pos.clone().setY(0.04), '#e2b06a', 9, 0.9, 0.025);
    if (this.cracks >= GAMES.keks.cracks) {
      this.pop(V(0, 0.1, -0.3), tr('cookieBroken'));
      this.gain(V(0, 0.1, 0.25), 1, 1);
      this.#finish(false);
    }
  }
  #finish(ok) {
    this.press = false;
    this.wait = 1.25;
    this.ok = ok;
    this.piece.visible = this.hole.visible = ok;
    this.dots.visible = false;
    if (!ok) return;
    const v = Math.max(1, this.cookie.value - this.cracks);
    this.gain(V(0, 0.2, 0), v, Math.max(1, 4 - this.cracks));
    this.pop(V(0, 0.2, -0.45), tr(this.cracks ? 'cookieGood' : 'cookiePerfect'));
    this.burst(V(0, 0.1, 0), ['#ffe08a', '#fff6d8', '#ff8fa8'], 26, 1.7);
    this.sound?.('win');
  }
  update(dt) {
    this.t += dt;
    this.updateBits(dt);
    if (this.old) {
      this.old.t += dt;
      this.old.g.position.x = this.old.t ** 2 * 9;
      if (this.old.t > 0.8) {
        this.scene.remove(this.old.g);
        this.old = null;
      }
    }
    if (this.wait > 0) {
      this.wait -= dt;
      if (this.ok) {
        const k = 1.25 - this.wait;
        this.piece.position.y = Math.sin(Math.min(1, k * 1.6) * PI * 0.5) * 0.5;
        this.piece.rotation.y += dt * 2.6;
      } else this.dough.rotation.z = Math.sin((1.25 - this.wait) * 20) * 0.02;
      if (this.wait <= 0) {
        this.scene.remove(this.piece);
        this.dots.visible = true;
        this.#next();
      }
    } else if (this.end === undefined) {
      this.time = Math.max(0, this.time - dt);
      this.#carve(dt);
      if (this.time <= 0 && !this.wait) this.end = 0.6;
    }
    this.needle.position.set(this.pos.x, this.press ? 0 : 0.12 + Math.sin(this.t * 4) * 0.015, this.pos.z);
    this.needle.visible = !(this.wait > 0) && this.end === undefined;
    if (this.end !== undefined && (this.end -= dt) < 0) this.done = true;
  }
  #carve(dt) {
    const from = this.pos.clone();
    this.pos.lerp(this.want, ease(22, dt));
    const L = this.pos.distanceTo(from);
    this.speed += (L / Math.max(dt, 0.001) - this.speed) * ease(14, dt);
    this.cool = Math.max(0, this.cool - dt);
    if (!this.press || this.cool > 0) return;
    // 速く動いても飛ばないよう、通った道を細かく見る
    const n = Math.max(1, Math.ceil(L / 0.03));
    let changed = false;
    for (let i = 1; i <= n; i++) {
      const x = lerp(from.x, this.pos.x, i / n);
      const z = lerp(from.z, this.pos.z, i / n);
      const d = this.#near(x, z);
      if (d < NEAR) this.on = true;
      if (this.on && d > OFF) return this.#crack();
      if (!this.on) continue;
      for (const p of this.pts) {
        if (p.on || Math.hypot(p.x - x, p.z - z) > NEAR) continue;
        p.on = changed = true;
      }
    }
    if (this.on && this.speed > this.limit) return this.#crack();
    if (!changed) return;
    this.#paint();
    if (Math.random() < 0.3) this.burst(this.pos.clone().setY(0.02), '#e2b06a', 1, 0.4, 0.014);
    if (this.pts.filter((p) => !p.on).length <= 1) this.#finish(true);
  }
  get status() {
    return tr('cookieStatus', Math.round((this.pts.filter((p) => p.on).length / this.pts.length) * 100), Math.ceil(this.time));
  }
}

// ==================== 雪玉で缶たおし ====================
// 積み方は毎回変わる。支えをなくした缶はくずれ落ちる
const CW = 0.215;
const CH = 0.23;
const STACKS = [
  () => [4, 3, 2, 1].flatMap((n, r) => Array.from({ length: n }, (_, i) => [i - (n - 1) / 2, r])),
  () => [5, 4, 3].flatMap((n, r) => Array.from({ length: n }, (_, i) => [i - (n - 1) / 2, r])),
  () => [0, 1, 2].flatMap((r) => [-1.5, -0.5, 0.5, 1.5].map((x) => [x, r])), // 壁
  () => [...[-2, -1, 0, 1, 2].map((x) => [x, 0]), ...[-2, 0, 2].map((x) => [x, 1]), [-2, 2], [2, 2], [0, 2], [0, 3]], // お城
  () => [-1.8, 1.8].flatMap((c) => [[c - 0.5, 0], [c + 0.5, 0], [c, 1], [c, 2]]), // ふたつの塔
  () => [3, 2, 3].flatMap((n, r) => (r === 2 ? [[-0.5, 2], [0.5, 2], [0, 3]] : Array.from({ length: n }, (_, i) => [i - (n - 1) / 2, r]))), // くびれた塔
  () => [[-2.5, 0], [-1.5, 0], [-0.5, 0], [0.5, 0], [1.5, 0], [2.5, 0], [-2, 1], [2, 1], [0, 1]], // 横長
];
export class CanToss extends Stage {
  constructor(aspect, touch) {
    super('#14261e');
    const g = GAMES.dose;
    this.left = g.balls;
    this.hint = tr(touch ? 'cansTouch' : 'cansPc');
    const b = new Batch();
    planks(b, 5.2, 5.4, -0.7, -0.6, ['#23513a', '#285a41', '#1f4833']);
    b.add(G.box(5.2, 0.14, 0.9), '#6d4526', 0, 0.02, 1.35);
    counter(b, -0.04, 1.78);
    garland(b, 4.7, 2.45, 0.1);
    for (let i = 0; i < 5; i++) b.add(G.sph(0.09, 9, 7), '#f7fbff', 0.5 + (i % 3) * 0.17, 0.15 + (i > 2 ? 0.13 : 0), 1.4);
    this.scene.add(b.mesh());
    const s = new Batch();
    s.add(G.box(1.7, 0.07, 0.4), '#b98350', 0, -0.035, 0);
    s.add(G.box(1.7, 0.14, 0.03), '#e9d2a4', 0, -0.13, 0.19);
    for (const x of [-0.7, 0.7]) s.add(G.box(0.08, 0.6, 0.08), '#6d4526', x, -0.35, 0);
    this.shelf = s.mesh();
    this.scene.add(this.shelf);
    this.geo = {};
    for (const [k, c, c2] of [['a', '#c22a36', '#fff4e2'], ['b', '#2f7fc0', '#fff4e2'], ['c', '#ffd34d', '#c22a36'], ['gold', '#ffc93c', '#fff2c0'], ['heavy', '#59616e', '#c9d3dc']]) {
      const q = new Batch();
      q.add(G.cyl(0.1, 0.1, CH * 0.96, 20), c, 0, 0, 0, { k: k === 'gold' ? 1.6 : 1.1 });
      q.add(G.cyl(0.102, 0.102, 0.07, 20), c2, 0, 0, 0);
      for (const y of [-1, 1]) q.add(G.tor(0.097, 0.009, 5, 20), '#eef3f8', 0, (y * CH) / 2.1, 0, flat);
      if (k === 'gold') q.add(G.ext(starShape(0.06, 0.027), 0.02), '#c98a14', 0, 0, 0.1);
      if (k === 'heavy') for (let i = 0; i < 6; i++) q.add(G.sph(0.014, 5, 4), '#23293c', Math.cos(i * 1.05) * 0.103, 0, Math.sin(i * 1.05) * 0.103);
      this.geo[k] = q.geometry();
    }
    this.ballGeo = new Batch().add(G.sph(0.075, 12, 9), '#f7fbff', 0, 0, 0, { k: 1.1 }).geometry();
    this.order = mix(STACKS);
    this.round = 0;
    this.t = 0;
    this.cans = [];
    this.balls = [];
    this.aim = V(0, 1, 0);
    this.plane = new THREE.Plane(V(0, 0, 1), 0);
    this.sight = sightMesh();
    if (touch) this.sight.scale.setScalar(1.7);
    this.scene.add(this.sight);
    this.#build();
    this.resize(aspect);
  }
  #build() {
    const list = this.order[this.round % this.order.length]();
    const gold = Math.floor(rand(0, list.length));
    const heavy = this.round || Math.random() < 0.6 ? Math.floor(rand(0, list.length)) : -1;
    this.sway = this.round ? { a: rand(0.16, 0.34), w: rand(0.8, 1.4) } : { a: 0, w: 1 };
    this.y0 = rand(0.62, 0.9);
    this.cans = list.map(([x, r], i) => {
      const kind = i === gold ? 'gold' : i === heavy ? 'heavy' : 'x';
      const m = new THREE.Mesh(this.geo[kind === 'x' ? pick(['a', 'b', 'c']) : kind], paint);
      m.rotation.y = rand(0, 7);
      this.scene.add(m);
      return { x: x * CW, r, kind, m, hp: kind === 'heavy' ? 2 : 1, drop: 0.5 + r * 0.12, wob: 0 };
    });
    this.round++;
    this.fresh = 0;
  }
  resize(aspect) {
    this.frame(aspect, 2.2, V(0, 1.15, 0), V(0, 0.08, 1), 3.2, 2.6);
    this.span = Math.min(1.6, 1.05 * Math.max(1, aspect));
  }
  move(x, y, touch) {
    const p = this.hitPlane(x, y, this.plane);
    if (p) this.aim.set(p.x, Math.max(0.3, p.y), 0);
    this.sight.scale.setScalar(touch ? 1.7 : 1);
  }
  // 射的と同じ。指は離すと投げる
  down(x, y, touch) {
    this.move(x, y, touch);
    if (touch) this.held = true;
    else this.fire();
  }
  up() {
    if (this.held) this.fire();
    this.held = false;
  }
  cancel() {
    this.held = false;
  }
  steer(x, y, dt) {
    this.aim.x = clamp(this.aim.x + x * 1.4 * dt, -this.span, this.span);
    this.aim.y = clamp(this.aim.y + y * 1.3 * dt, 0.5, 2.1);
    this.sight.scale.setScalar(1);
  }
  fire() {
    if (this.left <= 0 || this.balls.length || this.fresh < 0.6) return;
    this.left--;
    const m = new THREE.Mesh(this.ballGeo, paint);
    this.scene.add(m);
    this.balls.push({ m, from: V(0.25, 0.5, this.camera.position.z - 1.1), to: this.aim.clone(), t: 0 });
    this.sound?.('pop');
  }
  #knock(c, v) {
    c.fly = { v, w: V(rand(-9, 9), rand(-6, 6), rand(-9, 9)), t: 0 };
    const g = GAMES.dose;
    this.gain(c.m.position, c.kind === 'gold' ? g.gold : g.coins, c.kind === 'gold' ? 2 : 1);
    if (c.kind === 'gold') this.burst(c.m.position, '#ffe08a', 14);
  }
  update(dt) {
    this.t += dt;
    this.fresh += dt;
    this.updateBits(dt);
    this.sight.position.copy(this.aim);
    const sx = Math.sin(this.t * this.sway.w) * this.sway.a;
    this.shelf.position.set(sx, this.y0, 0);
    for (const b of this.balls) {
      b.t += dt / 0.34;
      const k = Math.min(1, b.t);
      b.m.position.lerpVectors(b.from, b.to, k);
      b.m.position.y += Math.sin(k * PI) * 0.22;
      if (k < 1) continue;
      b.done = true;
      this.scene.remove(b.m);
      this.#splash(b.to);
    }
    this.balls = this.balls.filter((b) => !b.done);
    const stand = this.cans.filter((c) => !c.fly);
    // 支えのなくなった缶は落ちる
    for (const c of stand) {
      if (!c.r || c.hung > 0) continue;
      const s = stand.filter((q) => q.r === c.r - 1 && !q.fly).map((q) => q.x - c.x).filter((d) => Math.abs(d) < CW * 0.8);
      if (s.some((d) => Math.abs(d) < 0.03) || (s.some((d) => d < 0) && s.some((d) => d > 0))) continue;
      c.fall = (c.fall || 0) + dt;
      if (c.fall > 0.12) {
        this.#knock(c, V(rand(-0.7, 0.7), 0.3, rand(0.1, 0.8)));
        this.sound?.('can');
      }
    }
    for (const c of this.cans) {
      if (c.fly) {
        c.fly.t += dt;
        c.fly.v.y -= dt * 6.5;
        c.m.position.addScaledVector(c.fly.v, dt);
        c.m.rotation.x += c.fly.w.x * dt;
        c.m.rotation.z += c.fly.w.z * dt;
        if (c.fly.t > 1.3) this.scene.remove(c.m);
        continue;
      }
      c.drop = Math.max(0, c.drop - dt);
      c.wob = Math.max(0, c.wob - dt * 2);
      c.m.position.set(sx + c.x, this.y0 + CH * (c.r + 0.5) + c.drop ** 2 * 5, 0);
      c.m.rotation.x = 0;
      c.m.rotation.z = Math.sin(this.t * 30) * c.wob * 0.12;
    }
    if (!stand.length && !this.balls.length && this.end === undefined) {
      this.wait = (this.wait ?? 0) + dt;
      if (this.wait > 0.9) {
        this.wait = undefined;
        this.left++;
        this.coins += GAMES.dose.clear;
        this.pop(V(0, 1.7, 0.1), tr('cansClear', GAMES.dose.clear));
        this.sound?.('win');
        this.#build();
      }
      return;
    }
    if (this.left <= 0 && !this.balls.length) this.end = (this.end ?? 1.1) - dt;
    if (this.end < 0) this.done = true;
  }
  #splash(p) {
    this.burst(p, '#f7fbff', 20, 1.6, 0.045);
    let hit = false;
    for (const c of this.cans) {
      if (c.fly) continue;
      const [dx, dy] = [c.m.position.x - p.x, c.m.position.y - p.y];
      if (Math.abs(dx) > 0.165 || Math.abs(dy) > 0.165) continue;
      hit = true;
      if (--c.hp > 0) {
        c.wob = 1;
        this.pop(c.m.position, tr('cansHeavy'));
        continue;
      }
      this.#knock(c, V(dx * 7 + rand(-0.4, 0.4), 1.6 + dy * 5, rand(-1.6, -0.6)));
    }
    this.sound?.(hit ? 'can' : 'miss');
  }
  get status() {
    return tr('cansStatus', this.left);
  }
}

// ==================== 力だめしハンマー ====================
// 自分のペンギンが打つ。針がまん中に近いほど、玉が高く上がる
const LEVELS = ['ente', 'pingu', 'rentier', 'weihn', 'glocke'];
const TOP = 2.95;
export class Striker extends Stage {
  constructor(aspect, touch, { sp = 0, eq = {} } = {}) {
    super('#26172e', true);
    this.left = GAMES.lukas.swings;
    this.hint = tr(touch ? 'hammerTouch' : 'hammerPc');
    this.tap = true;
    const b = new Batch();
    planks(b, 6, 4.6, -1.2, -0.1, ['#4a2348', '#532a51', '#411f40']);
    b.add(G.box(6, 0.1, 5), '#e9f2ff', 0, -0.05, 0.6);
    garland(b, 5.4, 3.75, -1.05);
    b.add(G.box(0.62, 0.1, 0.7), '#5a381d', 0.5, 0.05, 0.1);
    b.add(G.box(0.42, TOP + 0.35, 0.12), '#b8232f', 0.5, (TOP + 0.35) / 2, -0.06);
    b.add(G.box(0.14, TOP, 0.14), '#fff4e2', 0.5, TOP / 2 + 0.1, -0.04);
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) b.add(G.sph(0.03, 6, 5), i % 2 ? '#ffb93c' : '#ff6a55', 0.5 + s * 0.2, 0.3 + i * 0.25, 0.01, { k: 2.2 });
    for (const [i, id] of LEVELS.entries()) {
      const y = 0.42 + (i / 4) * (TOP - 0.42);
      if (i < 4) {
        b.add(G.box(0.4, 0.02, 0.16), '#ffd34d', 0.5, y, -0.03, { k: 1.3 });
        b.add(itemGeometry(id), null, 0.93, y - 0.13, 0, { s: 0.32, r: [0, -0.3, 0] });
      }
    }
    b.add(G.cyl(0.2, 0.2, 0.09, 18), '#e0283c', 0.08, 0.05, 0.4);
    b.add(G.box(0.5, 0.05, 0.1), '#8a5a30', 0.27, 0.03, 0.29, { r: [0, 0.5, 0] });
    this.scene.add(b.mesh());
    this.bell = new THREE.Mesh(itemGeometry('glocke'), paint);
    this.bell.scale.setScalar(0.42);
    this.bell.position.set(0.5, TOP + 0.12, 0);
    this.scene.add(this.bell);
    this.puck = new Batch().add(G.cyl(0.1, 0.1, 0.09, 16), '#2b2e38', 0, 0, 0, flat).add(G.cyl(0.06, 0.06, 0.1, 14), '#ffd34d', 0, 0, 0, { r: [PI / 2, 0, 0], k: 1.4 }).mesh();
    this.scene.add(this.puck);
    this.me = new Penguin(sp);
    this.me.place(-0.62, 0.3, PI / 2);
    this.me.setEquip({ ...eq, d: undefined });
    this.scene.add(this.me.root);
    this.hammer = new THREE.Group();
    const h = new THREE.Mesh(itemGeometry('holzh'), paint);
    h.scale.setScalar(0.95);
    this.hammer.add(h);
    this.scene.add(this.hammer);
    this.meter = new Meter(this.scene, 1.55, V(0, 0.16, 0.95), 1);
    this.py = 0.2;
    this.swing = 0;
    this.t = 0;
    this.#set();
    this.resize(aspect);
  }
  #set() {
    // 3回目は重いハンマー。当たりはせまいが、もらえるコインが2倍
    this.heavy = this.left === 1;
    const k = GAMES.lukas.swings - this.left;
    this.meter.reset(this.heavy ? rand(0.24, 0.32) : rand(0.32, 0.44), this.heavy ? 0.075 : 0.1, rand(1, 1.35) + k * 0.25);
    this.hammer.scale.setScalar(this.heavy ? 1.3 : 1);
    this.hammer.position.set(this.heavy ? -0.84 : -0.68, this.heavy ? 0.44 : 0.36, 0.42); // 頭がちょうど台に当たる手の位置
    if (this.heavy) this.pop(V(-0.3, 1.5, 0.4), tr('hammerHeavy'));
  }
  resize(aspect) {
    this.frame(aspect, 2.2, V(0, 1.56, 0), V(0, 0.06, 1), 3.4, 4.3);
    // 横長の画面では、下の説明と重ならないように左の壁へ
    this.meter.g.position.set(...(aspect > 1 ? [-1.75, 1.9, 0.3] : [0, 0.16, 0.95]));
  }
  down() {
    this.fire();
  }
  fire() {
    if (this.swing || this.rise || this.left <= 0) return;
    this.left--;
    this.swing = 0.001;
    const { hit, off } = this.meter.stop();
    const z = this.meter.zw / 2;
    this.power = hit === 2 ? 1 : hit === 1 ? lerp(0.95, 0.6, clamp(off / z, 0, 1)) : clamp(0.55 - (off - z) * 1.1, 0.08, 0.55);
  }
  update(dt) {
    this.t += dt;
    this.updateBits(dt);
    this.meter.update(this.swing || this.rise ? 0 : dt);
    if (this.swing) {
      this.swing += dt;
      if (this.swing > 0.3 && !this.rise) {
        this.rise = 0.001;
        this.sound?.('bonk');
        this.burst(V(0.08, 0.12, 0.5), '#f7fbff', 14, 1.4);
      }
    }
    // ふりかぶって、下ろす
    const s = this.swing;
    const a = !s ? 0.25 + Math.sin(this.t * 2) * 0.05 : s < 0.16 ? lerp(0.25, 1.0, s / 0.16) : s < 0.3 ? lerp(1.0, -1.6, (s - 0.16) / 0.14) : lerp(-1.6, 0.25, clamp((s - 0.75) / 0.5, 0, 1));
    this.hammer.rotation.z = a;
    this.me.fl.rotation.set(-1.5, 0, 0.5);
    if (this.rise) {
      this.rise += dt;
      const h = 0.2 + (TOP - 0.2) * this.power ** 1.1;
      const T = 0.32 + this.power * 0.38;
      if (this.rise < T) this.py = lerp(0.2, h, 1 - (1 - this.rise / T) ** 2);
      else {
        if (!this.scored) this.#score(h);
        const f = this.rise - T - 0.35;
        if (f > 0) this.py = Math.max(0.2, h - f * f * 5);
        if (this.py <= 0.2 && f > 0.35) this.#reset();
      }
    }
    this.puck.position.set(0.5, this.py, 0.07);
    this.bell.rotation.z = this.ring > 0 ? Math.sin(this.t * 34) * 0.35 * this.ring : 0;
    this.ring = Math.max(0, (this.ring || 0) - dt * 0.9);
    this.me.update(dt, null, null);
    this.me.fl.rotation.x = this.me.act ? this.me.fl.rotation.x : -1.1 - a * 0.5;
    if (this.end !== undefined && (this.end -= dt) < 0) this.done = true;
  }
  #score(h) {
    this.scored = true;
    const p = this.power;
    const lv = p >= 1 ? 4 : p >= 0.8 ? 3 : p >= 0.6 ? 2 : p >= 0.35 ? 1 : 0;
    const c = GAMES.lukas.coins[lv] * (this.heavy ? 2 : 1);
    const at = V(0.15, h, 0.2);
    if (c) this.gain(at, c, lv);
    else this.pop(at, tr('hammerWeak'));
    if (lv === 4) {
      this.ring = 1;
      this.pop(V(0, TOP - 0.45, 0.2), tr('hammerBell'));
      this.burst(V(0.5, TOP, 0.2), ['#ffe08a', '#ff8fa8', '#8fdcff'], 34, 2.4);
      this.me.play('dance');
      this.sound?.('bell');
    } else {
      this.me.play(lv > 1 ? 'clap' : 'bow');
      this.sound?.(lv > 1 ? 'hit' : 'miss');
    }
  }
  #reset() {
    this.swing = this.rise = 0;
    this.scored = false;
    if (this.left > 0) this.#set();
    else this.end = 0.7;
  }
  get status() {
    return tr('hammerStatus', this.left);
  }
  dispose() {
    this.me.dispose();
    super.dispose();
  }
}

// ==================== いたずら小人たたき ====================
const HOLES = Array.from({ length: 9 }, (_, i) => ({ x: ((i % 3) - 1) * 0.66, z: (Math.floor(i / 3) - 1) * 0.6 }));
const GRIP = 0.66; // ハンマーの柄の長さ
const SWING = 0.24; // ひとふりの秒数
const GNOMES = {
  red: { id: 'wichtel', hp: 1, k: 0, up: 1.25 },
  blue: { id: 'frech', hp: 1, k: 1, up: 0.85 },
  helm: { id: 'wichtel', hp: 2, k: 2, up: 1.7 },
  gold: { id: 'wichtel', hp: 1, up: 0.75 },
  santa: { id: 'weihn', hp: 1, up: 1.3 },
  boss: { id: 'frech', hp: 9, up: 1.6 },
};
export class GnomeWhack extends Stage {
  constructor(aspect, touch) {
    super('#1c2440', true);
    const g = GAMES.wichtel;
    this.time = this.total = g.time;
    this.hint = tr(touch ? 'gnomeTouch' : 'gnomePc');
    this.tap = true;
    const b = new Batch();
    night(b, -4.5);
    b.add(G.box(4.4, 0.2, 4.4), '#7a3a30', 0, -0.1, 0.4);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) b.add(G.box(0.5, 0.05, 0.5), ['#8d4438', '#83402f', '#974b3e'][(i * 2 + j) % 3], -2.1 + i * 0.52 + (j % 2) * 0.26, 0.0, -1.55 + j * 0.5, { r: [0.08, 0, 0] });
    for (const h of HOLES) {
      b.add(G.box(0.5, 0.42, 0.06), '#a5553f', h.x, 0.2, h.z + 0.22);
      b.add(G.box(0.5, 0.42, 0.06), '#8f4635', h.x, 0.2, h.z - 0.22);
      for (const s of [-1, 1]) b.add(G.box(0.06, 0.42, 0.5), '#9a4d3a', h.x + s * 0.22, 0.2, h.z);
      for (const s of [-1, 1]) {
        b.add(G.box(0.56, 0.07, 0.1), '#f3f8ff', h.x, 0.43, h.z + s * 0.23);
        b.add(G.box(0.1, 0.07, 0.56), '#f3f8ff', h.x + s * 0.23, 0.43, h.z);
        b.add(G.box(0.2, 0.012, 0.01), '#e0b08a', h.x + s * 0.1, 0.2 + s * 0.06, h.z + 0.253);
      }
      b.add(G.box(0.4, 0.02, 0.4), '#170d0c', h.x, 0.02, h.z);
    }
    for (let i = 0; i < 12; i++) b.add(G.sph(0.24, 9, 6), '#eef5ff', -2 + i * 0.37, 0.02, i % 2 ? -1.15 : 1.12, { s: [1.3, 0.4, 0.7] });
    this.scene.add(b.mesh());
    this.gold = new THREE.MeshLambertMaterial({ color: '#ffc93c', emissive: '#7a5200' });
    this.bucket = new Batch().add(G.cyl(0.36, 0.42, 0.42, 16), '#8fa3b5', 0, 0.86, 0, { k: 1.1 }).add(G.tor(0.42, 0.03, 5, 18), '#dfe6ee', 0, 0.66, 0, flat).add(G.tor(0.3, 0.02, 5, 14, PI), '#dfe6ee', 0, 1.0, 0).geometry();
    // ハンマー。原点は手もとで、頭は奥(-z)。ふり下ろすと、頭の平らな面が下を向く
    const m = new Batch();
    m.add(G.cyl(0.13, 0.13, 0.34, 18), '#ff6a7a', 0, 0, -GRIP);
    for (const y of [-0.14, 0.14]) m.add(G.cyl(0.138, 0.138, 0.05, 18), '#ffd34d', 0, y, -GRIP);
    m.add(G.cyl(0.028, 0.034, GRIP, 8), '#d2a066', 0, 0, -GRIP / 2, flat);
    m.add(G.sph(0.045, 8, 6), '#8a5a30', 0, 0, 0);
    this.mallet = m.mesh();
    this.mallet.rotation.order = 'YXZ';
    this.scene.add(this.mallet);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.35, 34).rotateX(-PI / 2), basic('#fff3b0', { opacity: 0.9, depthTest: false }));
    this.ring.visible = !touch;
    this.ring.renderOrder = 4;
    this.scene.add(this.ring);
    this.plane = new THREE.Plane(V(0, 1, 0), -0.6);
    this.cur = { x: 0, z: 0 };
    this.at = 4;
    this.swing = 0;
    this.hitY = 0.5;
    this.up1 = new Array(9).fill(null);
    this.next = 0.5;
    this.out = [];
    this.t = 0;
    this.bossAt = rand(8, 11); // のこりがこの秒数になったら、親分が出てくる
    this.resize(aspect);
  }
  resize(aspect) {
    this.frame(aspect, 2.5, V(0, 0.2, 0.02), V(0, 1.05, 1), 2.9, 2.7);
  }
  #show(kind, hp) {
    const free = HOLES.map((_, i) => i).filter((i) => !this.up1[i]);
    if (!free.length) return;
    const i = pick(free);
    const s = GNOMES[kind];
    const g = new THREE.Group();
    g.add(new THREE.Mesh(itemGeometry(s.id), kind === 'gold' ? this.gold : paint));
    if (kind === 'helm') g.add(new THREE.Mesh(this.bucket, paint));
    const size = kind === 'boss' ? 0.86 : 0.56;
    g.scale.setScalar(size);
    this.scene.add(g);
    // 終わりに近づくほど、引っこむのが早い
    const quick = 1 - 0.3 * (1 - this.time / this.total);
    this.up1[i] = { kind, s, g, size, hp: hp ?? s.hp, t: 0, stay: s.up * quick * rand(0.85, 1.2), i, hurt: 0 };
  }
  // 画面に見えている小人の体をさわったら、その小人。背の高い大物の頭をたたいても、うしろの煙突にはならない。
  // どの体でもなければ、いちばん近い煙突
  #aim(x, y) {
    const wide = this.camera.aspect;
    const see = (px, py, pz) => {
      const v = V(px, py, pz).project(this.camera);
      return [v.x * wide, v.y];
    };
    let [best, near] = [null, 1];
    this.up1.forEach((q, i) => {
      if (!q || q.beaten) return;
      const h = HOLES[i];
      const top = q.g.position.y + q.size * 0.78;
      const [ax, ay] = see(h.x, 0.45, h.z);
      const [bx, by] = see(h.x, Math.max(0.5, top), h.z);
      const reach = (see(h.x + q.size * 0.5, top, h.z)[0] - bx) * (q.kind === 'boss' ? 1.25 : 1);
      const k = clamp(((x * wide - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1), 0, 1);
      const d = Math.hypot(x * wide - ax - (bx - ax) * k, y - ay - (by - ay) * k) / reach;
      if (d < near) [best, near] = [i, d];
    });
    if (best !== null) return best;
    const p = this.hitPlane(x, y, this.plane);
    if (!p) return null;
    const i = HOLES.map((h, k) => [Math.hypot(h.x - p.x, h.z - p.z), k]).sort((a, b) => a[0] - b[0])[0];
    return i[0] < 0.42 ? i[1] : null;
  }
  move(x, y, touch) {
    const i = this.#aim(x, y);
    if (i !== null) this.#point(i);
    this.ring.visible = !touch;
  }
  #point(i) {
    this.at = i;
    this.cur = { ...HOLES[i] };
  }
  down(x, y, touch) {
    const i = this.#aim(x, y);
    this.ring.visible = !touch;
    if (i === null) return;
    this.#point(i);
    this.#whack();
  }
  steer(x, y, dt) {
    this.cur.x = clamp(this.cur.x + x * dt * 2.8, -0.66, 0.66);
    this.cur.z = clamp(this.cur.z - y * dt * 2.6, -0.6, 0.6);
    this.at = HOLES.map((h, k) => [Math.hypot(h.x - this.cur.x, h.z - this.cur.z), k]).sort((a, b) => a[0] - b[0])[0][1];
    this.ring.visible = true;
  }
  fire() {
    this.#whack();
  }
  #whack() {
    if (this.time <= 0 || this.swing > SWING - 0.03) return; // 連打は、1つも落とさない
    this.swing = SWING;
    this.hitAt = this.at;
    const q = this.up1[this.at];
    const h = HOLES[this.at];
    const up = q && !q.beaten && q.t >= 0.05 && !(q.sink > 0.45); // 引っこみはじめでも、頭が見えていれば当たり
    this.hitY = up ? q.g.position.y + q.size * 0.86 : 0.48;
    const at = V(h.x, up ? this.hitY : 0.75, h.z);
    if (!up) {
      this.sound?.('miss');
      return;
    }
    const g = GAMES.wichtel;
    if (q.kind === 'santa') {
      q.gone = q.beaten = true;
      this.coins = Math.max(0, this.coins - g.santa);
      this.pop(at, tr('gnomeSanta', g.santa));
      this.sound?.('miss');
      return;
    }
    q.hp--;
    q.hurt = 1;
    this.sound?.('bonk');
    if (q.kind === 'boss') {
      this.bossHp = q.hp;
      this.hearts.set(q.hp);
      q.stay = Math.min(q.stay + 0.12, 2.4); // たたかれると、少しふらつく
      if (q.hp > 0) this.pop(at.clone().add(V(q.hp % 2 ? 0.42 : -0.42, -0.1, 0)), tr('gnomeLeft', q.hp));
      if (q.hp <= 0) {
        q.gone = q.beaten = true;
        this.gain(at, g.boss, 3);
        this.burst(at, ['#ffd97a', '#ff6a55', '#7fd4ff'], 34, 2.4);
        this.sound?.('win');
        this.hearts.g.visible = false;
      }
      this.burst(at, '#fff3c8', 5, 1);
      return;
    }
    if (q.hp > 0) {
      q.g.children[1].visible = false; // バケツが飛んでいく
      const b = new THREE.Mesh(this.bucket, paint);
      b.scale.setScalar(q.size);
      b.position.copy(q.g.position);
      this.scene.add(b);
      this.out.push({ m: b, v: V(rand(-1.4, 1.4), 3, 0.6), t: 0 });
      q.stay += 0.35;
      this.pop(at, tr('gnomeBucket'));
      return;
    }
    q.gone = q.beaten = true;
    this.gain(at, q.kind === 'gold' ? g.gold : g.coins[q.s.k], q.kind === 'gold' ? 3 : q.s.hp);
    this.burst(at, q.kind === 'gold' ? '#ffe08a' : ['#fff3c8', '#ff8fa8'], q.kind === 'gold' ? 18 : 8, 1.4);
  }
  update(dt) {
    this.t += dt;
    this.time = Math.max(0, this.time - dt);
    this.updateBits(dt);
    this.swing = Math.max(0, this.swing - dt);
    this.next -= dt;
    const live = this.time > 0.3;
    if (live && !this.hearts && this.time < this.bossAt) {
      this.hearts = new Hearts(this.scene, GNOMES.boss.hp);
      this.hearts.g.scale.setScalar(0.95);
      this.bossHp = GNOMES.boss.hp;
      this.pop(V(0, 0.9, -0.2), tr('gnomeBoss'));
      this.sound?.('boss');
      this.bossNext = 0.7;
    }
    if (this.bossHp > 0 && live && !this.up1.some((q) => q?.kind === 'boss') && (this.bossNext -= dt) < 0) {
      this.#show('boss', this.bossHp);
      this.bossNext = rand(0.25, 0.6);
    }
    if (live && this.next < 0) {
      this.#show(pick(['red', 'red', 'red', 'red', 'blue', 'blue', 'helm', 'santa', 'santa', Math.random() < 0.5 ? 'gold' : 'red']));
      // ときどき一度にたくさん出る
      this.next = Math.random() < 0.16 ? 0.08 : rand(0.8, 1.45) * (0.8 + 0.45 * (this.time / this.total));
    }
    this.up1.forEach((q, i) => {
      if (!q) return;
      q.t += dt;
      q.hurt = Math.max(0, q.hurt - dt * 4);
      if (!live || q.t > q.stay) q.gone = true;
      if (q.gone) q.sink = (q.sink || 0) + dt * 5.5;
      const k = clamp(q.t * 6, 0, 1) - (q.sink || 0);
      const h = HOLES[i];
      const high = q.kind === 'boss' ? 0.32 : 0.36;
      q.g.position.set(h.x, -0.62 * (q.size / 0.56) + (high + 0.62 * (q.size / 0.56)) * clamp(k, 0, 1), h.z + 0.02);
      q.g.rotation.set(0, Math.sin(this.t * 7 + i) * 0.25, 0);
      q.g.scale.set(q.size * (1 + q.hurt * 0.2), q.size * (1 - q.hurt * 0.3), q.size * (1 + q.hurt * 0.2));
      if (q.kind === 'boss' && this.hearts) this.hearts.g.position.set(h.x, q.g.position.y + 1.02, h.z);
      if (q.sink > 1) {
        this.scene.remove(q.g);
        this.up1[i] = null;
      }
    });
    if (this.hearts) this.hearts.g.visible = this.bossHp > 0 && this.up1.some((q) => q?.kind === 'boss');
    for (const o of this.out) {
      o.t += dt;
      o.v.y -= dt * 7;
      o.m.position.addScaledVector(o.v, dt);
      o.m.rotation.x += dt * 8;
      if (o.t > 1.2) this.scene.remove(o.m);
    }
    this.out = this.out.filter((o) => o.t <= 1.2);
    const h = HOLES[this.swing > 0 ? this.hitAt : this.at];
    // すばやく下ろして、ゆっくり上げる。s=1 で頭の平らな面が当たる
    const f = SWING - this.swing;
    const s = this.swing <= 0 ? 0 : f < 0.045 ? 0.4 + (f / 0.045) * 0.6 : 1 - ((f - 0.045) / (SWING - 0.045)) ** 2;
    const turn = 0.38;
    const high = lerp(this.hitY + 0.34, this.hitY + 0.03, s);
    this.mallet.visible = this.swing > 0 || this.ring.visible;
    this.mallet.position.set(h.x + Math.sin(turn) * GRIP + (1 - s) * 0.16, high, h.z + Math.cos(turn) * GRIP + (1 - s) * 0.08);
    this.mallet.rotation.set((1 - s) * 0.95, turn, 0);
    this.ring.position.set(h.x, 0.5, h.z);
    if (this.time <= 0) this.end = (this.end ?? 0.7) - dt;
    if (this.end < 0) this.done = true;
  }
  get status() {
    return tr('gnomeStatus', Math.ceil(this.time));
  }
  dispose() {
    this.gold.dispose();
    super.dispose();
  }
}
