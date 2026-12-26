import * as THREE from '../vendor/three.min.js';
import { Batch, G, clamp, ease, paint, starShape } from './util.js';
import { GAMES } from './data.js';
import { t as tr } from './i18n.js';
import { itemGeometry } from './items3d.js';
import { Hearts, Stage, V, counter, garland, mix, pick, planks, rand, sightMesh } from './stage.js';

// 射的と輪投げ。的も棒も、ならびと動きが毎回変わる。ほかの6つの遊びは games2.js

// 的の種類。r=大きさ w=下・中・上の段での出やすさ
const KINDS = {
  man: { r: 0.2, w: [6, 1, 0] },
  star: { r: 0.175, w: [1, 5, 1] },
  bell: { r: 0.15, w: [0, 1, 5] },
  gold: { r: 0.15, w: [0.1, 0.25, 0.5] }, // 金の星: めずらしい高得点
  cork: { r: 0.17, w: [0.6, 0.6, 0.6] }, // コルクのおまけ
};
const ROWS = [
  { y: 0.4, speed: 0.36, gap: 0.86, n: 5 },
  { y: 1.0, speed: 0.52, gap: 1.0, n: 5 },
  { y: 1.6, speed: 0.72, gap: 1.35, n: 4 },
];
const HIT = 1.3; // 当たり判定の広さ(的の半径の何倍か)。大きいほどやさしい
const RING_HIT = 0.15; // 輪が棒に入る広さ(メートル)。大きいほどやさしい
const SWAY = 0.75; // 輪投げの手のふるえ。小さいほどやさしい
const BOSSES = ['nuss', 'raeucher', 'frech', 'schorn', 'schneem'];

const cache = {};
function targetGeometry(kind) {
  if (cache[kind]) return cache[kind];
  const b = new Batch();
  const star = (c, c2, k) => {
    b.add(G.ext(starShape(1.05, 0.5), 0.2), c, 0, 0, 0, { k });
    b.add(G.ext(starShape(0.62, 0.3), 0.06), c2, 0, 0, 0.12, { k });
  };
  if (kind === 'man') {
    // ジンジャーブレッドマン
    const c = '#a8662f';
    b.add(G.cyl(0.42, 0.42, 0.16, 18), c, 0, 0.55, 0, { r: [Math.PI / 2, 0, 0] });
    b.add(G.box(0.55, 0.75, 0.16), c, 0, -0.05, 0);
    for (const s of [-1, 1]) {
      b.add(G.cyl(0.16, 0.16, 0.16, 12), c, s * 0.62, 0.12, 0, { r: [Math.PI / 2, 0, 0] });
      b.add(G.box(0.5, 0.28, 0.16), c, s * 0.4, 0.12, 0);
      b.add(G.box(0.26, 0.55, 0.16), c, s * 0.2, -0.62, 0, { r: [0, 0, s * 0.18] });
      b.add(G.sph(0.06, 7, 5), '#ffffff', s * 0.15, 0.63, 0.1);
      b.add(G.box(0.24, 0.05, 0.03), '#ffffff', s * 0.22, -0.78, 0.09, { r: [0, 0, s * 0.18] });
    }
    b.add(G.tor(0.16, 0.03, 5, 10, Math.PI), '#ffffff', 0, 0.52, 0.09, { r: [0, 0, Math.PI] });
    for (const y of [0.15, -0.12]) b.add(G.sph(0.065, 7, 5), '#e0283c', 0, y, 0.1);
  } else if (kind === 'star') star('#5fb0ff', '#e6f4ff', 1.15);
  else if (kind === 'gold') star('#ffc93c', '#fff2c0', 1.7);
  else if (kind === 'cork') {
    b.add(G.cyl(0.95, 0.95, 0.16, 22), '#c22a36', 0, 0, 0, { r: [Math.PI / 2, 0, 0], k: 1.1 });
    b.add(G.cyl(0.76, 0.76, 0.18, 22), '#fff4e2', 0, 0, 0, { r: [Math.PI / 2, 0, 0] });
    b.add(G.cyl(0.24, 0.34, 0.6, 12), '#c9945a', -0.16, 0, 0.14, { r: [0, 0, 0.3] });
    for (const r of [0, Math.PI / 2]) b.add(G.box(0.42, 0.12, 0.05), '#2f7d4f', 0.38, 0.3, 0.14, { r: [0, 0, r] });
  } else {
    b.add(G.lathe([[0, 0.85], [0.3, 0.8], [0.45, 0.4], [0.55, 0], [0.9, -0.5], [0.95, -0.6]], 16), '#f0b429', 0, 0, 0, { k: 1.25 });
    b.add(G.sph(0.2, 8, 6), '#b07c18', 0, -0.62, 0);
    b.add(G.sph(0.24, 8, 6), '#e0283c', 0, 0.95, 0, { s: [1.8, 0.8, 0.8] });
  }
  return (cache[kind] = b.geometry());
}
function anyKind(row) {
  let r = Math.random() * Object.values(KINDS).reduce((s, k) => s + k.w[row], 0);
  return Object.keys(KINDS).find((k) => (r -= KINDS[k].w[row]) < 0) || 'star';
}

export class Shooting extends Stage {
  constructor(aspect, touch) {
    super();
    const g = GAMES.schiess;
    this.left = g.shots;
    this.time = g.time;
    this.t = 0;
    this.hint = tr(touch ? 'shootTouch' : 'shootPc');
    const b = new Batch();
    planks(b, 5.2, 5.4, -0.55, -0.6, ['#8c2632', '#97303b', '#7c1f2b']);
    // 段ごとの速さ・向き・動き方は毎回変わる
    const ways = mix(['slide', 'slide', 'stop', 'swing']);
    this.rows = ROWS.map((r, i) => ({ ...r, speed: r.speed * rand(0.8, 1.2) * pick([-1, 1]), way: ways[i], s: 0, ph: rand(0, 6) }));
    for (const r of this.rows) {
      b.add(G.box(5, 0.07, 0.42), '#b98350', 0, r.y - 0.035, -0.05);
      b.add(G.box(5, 0.16, 0.03), '#e9d2a4', 0, r.y - 0.12, 0.17);
    }
    garland(b, 4.7, 2.42, 0.2);
    b.add(G.box(5.2, 0.14, 0.9), '#6d4526', 0, 0.02, 1.35);
    counter(b, -0.04, 1.78);
    this.scene.add(b.mesh());
    this.targets = this.rows.flatMap((r, row) => Array.from({ length: r.n }, (_, i) => {
      const m = new THREE.Mesh(targetGeometry('star'), paint);
      this.scene.add(m);
      const q = { row, r, m, x: (i - r.n / 2 + 0.5) * r.gap + rand(-0.08, 0.08), down: 0 };
      this.#dress(q);
      return q;
    }));
    this.corkGeo = new Batch().add(G.cyl(0.05, 0.065, 0.13, 10), '#d8a768', 0, 0, 0, { r: [Math.PI / 2, 0, 0] }).geometry();
    const gun = new Batch();
    gun.add(G.cyl(0.035, 0.04, 0.75, 10), '#3a3f4c', 0, 0, -0.35, { r: [Math.PI / 2, 0, 0] });
    gun.add(G.box(0.09, 0.13, 0.45), '#7a4a26', 0, -0.05, 0.05);
    gun.add(G.box(0.08, 0.2, 0.3), '#7a4a26', 0, -0.13, 0.32, { r: [0.4, 0, 0] });
    gun.add(G.cyl(0.05, 0.045, 0.08, 10), '#d8a768', 0, 0, -0.74, { r: [Math.PI / 2, 0, 0] });
    this.gun = gun.mesh();
    this.scene.add(this.gun);
    this.corks = [];
    this.sight = sightMesh();
    if (touch) this.sight.scale.setScalar(1.7); // 指のまわりに見えるように
    this.scene.add(this.sight);
    this.aim = V(0, 1.2, 0);
    this.plane = new THREE.Plane(V(0, 0, 1), 0);
    this.kick = 0;
    this.bossAt = rand(7, 13); // ボスが出る時刻
    this.resize(aspect);
  }
  // 倒れて起きあがるたびに、別の的に変わる
  #dress(q) {
    q.kind = anyKind(q.row);
    q.size = KINDS[q.kind].r;
    q.m.geometry = targetGeometry(q.kind);
    q.m.scale.setScalar(q.size);
  }
  #callBoss() {
    const id = pick(BOSSES);
    const m = new THREE.Mesh(itemGeometry(id), paint);
    m.scale.setScalar(1.15);
    this.scene.add(m);
    const hp = pick([2, 3, 3]);
    this.boss = { m, hp, hearts: new Hearts(this.scene, hp), t: 0, dir: pick([-1, 1]), hurt: 0, x: 0, gone: 0, speed: rand(0.7, 1.05) };
    this.boss.hearts.set(hp);
    this.sound?.('boss');
    this.pop(V(0, 2.0, 0.3), tr('bossCome'));
  }
  resize(aspect) {
    this.frame(aspect, 2.75, V(0, 1.12, 0), V(0, 0.08, 1), 3.4);
    this.span = Math.min(2.4, 1.38 * Math.max(1, aspect * 1.25)); // キーボードでねらえる左右の幅
    const c = this.camera.position;
    this.gunHome = V(0.12, c.y - 0.62, c.z - 1.45);
    this.gun.position.copy(this.gunHome);
  }
  move(x, y, touch) {
    const p = this.hitPlane(x, y, this.plane);
    if (p) this.aim.set(p.x, Math.max(0.2, p.y), 0);
    this.sight.scale.setScalar(touch ? 1.7 : 1);
  }
  // 指: ふれているあいだねらい、離すと撃つ(ちょんとたたけば、そこへすぐ撃つ)。マウス: クリックで撃つ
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
    this.aim.x = clamp(this.aim.x + x * 1.7 * dt, -this.span, this.span);
    this.aim.y = clamp(this.aim.y + y * 1.5 * dt, 0.4, 2.1);
    this.sight.scale.setScalar(1);
  }
  fire() {
    if (this.left <= 0 || this.time <= 0 || this.kick > 0.55) return;
    this.left--;
    this.kick = 1;
    const m = new THREE.Mesh(this.corkGeo, paint);
    const from = this.gun.position.clone().add(V(0, 0, -0.7));
    m.position.copy(from);
    this.scene.add(m);
    this.corks.push({ m, from, to: this.aim.clone(), t: 0, dur: 0.2 });
    this.sound?.('pop');
  }
  update(dt) {
    this.t += dt;
    this.time = Math.max(0, this.time - dt);
    this.kick = Math.max(0, this.kick - dt * 2.6);
    this.updateBits(dt);
    this.sight.position.copy(this.aim);
    this.gun.position.copy(this.gunHome);
    this.gun.lookAt(this.gunHome.clone().multiplyScalar(2).sub(this.aim)); // 銃身は-z向きなので反対側を向かせる
    this.gun.translateZ(this.kick * 0.12);
    for (const r of this.rows) {
      const k = r.way === 'stop' ? 1.35 * clamp(Math.sin(this.t * 1.3 + r.ph) * 2 + 0.9, 0, 1) : r.way === 'swing' ? 1.5 * Math.cos(this.t * 0.9 + r.ph) : 1;
      r.s = r.speed * k;
    }
    for (const q of this.targets) {
      const L = q.r.gap * q.r.n;
      q.x += q.r.s * dt;
      if (q.x > L / 2) q.x -= L;
      if (q.x < -L / 2) q.x += L;
      if (q.down > 0) {
        const was = q.down;
        q.down -= dt;
        if (was > 0.3 && q.down <= 0.3) this.#dress(q);
      }
      const fall = q.down > 0 ? clamp((2.6 - q.down) * 6, 0, 1) * clamp(q.down * 4, 0, 1) : 0;
      q.y = q.r.y + q.size * 1.12;
      q.m.position.set(q.x, q.y - fall * q.size * 0.9, -fall * 0.12);
      q.m.rotation.set(-fall * 1.45, q.kind === 'gold' ? Math.sin(this.t * 3) * 0.7 : 0, 0);
      q.m.visible = Math.abs(q.x) < 2.5;
    }
    if (!this.boss && this.t > this.bossAt && this.time > 8) this.#callBoss();
    if (this.boss) this.#updateBoss(this.boss, dt);
    for (const c of this.corks) {
      c.t += dt / c.dur;
      c.m.position.lerpVectors(c.from, c.to, Math.min(1, c.t));
      if (c.t >= 1 && !c.spent) {
        c.spent = true;
        this.scene.remove(c.m);
        if (!this.#hit(c.to)) this.sound?.('miss');
      }
    }
    this.corks = this.corks.filter((c) => !c.spent);
    if (!this.corks.length && (this.left <= 0 || this.time <= 0)) this.end = (this.end ?? 0.5) - dt;
    if (this.end < 0) this.done = true;
  }
  #updateBoss(b, dt) {
    b.t += dt;
    b.hurt = Math.max(0, b.hurt - dt * 3);
    b.x += b.dir * b.speed * dt * (1 - b.hurt);
    if (Math.abs(b.x) > this.span * 0.75) b.dir = -Math.sign(b.x);
    if (b.gone || b.t > 12) b.gone += dt;
    const up = clamp(b.t * 2.2, 0, 1) * (1 - clamp((b.gone - 0.15) * 1.6, 0, 1));
    b.m.position.set(b.x, 0.12 - (1 - up) * 1.4 + Math.abs(Math.sin(b.t * 6)) * 0.05, 0.42);
    b.m.rotation.set(-b.hurt * 0.35, Math.sin(b.t * 6) * 0.12, Math.sin(b.t * 6) * 0.06 + (b.hp <= 0 ? b.gone * 1.8 : 0));
    b.hearts.g.position.set(b.x, 1.4, 0.5);
    b.hearts.g.visible = !b.gone && b.t > 0.4;
    b.m.visible = b.gone < 1.2;
  }
  #hit(p) {
    const g = GAMES.schiess;
    const b = this.boss;
    if (b && !b.gone && b.t > 0.4 && Math.abs(p.x - b.x) < 0.36 && p.y > 0.15 && p.y < 1.32) {
      b.hp--;
      b.hurt = 1;
      b.hearts.set(b.hp);
      this.sound?.('hit');
      if (b.hp > 0) this.gain(p, 1);
      else {
        b.gone = 0.01;
        this.gain(p, g.boss, 3);
        this.burst(V(b.x, 0.9, 0.5), ['#ffd97a', '#ff6a55', '#7fd4ff'], 26, 2.4);
        this.sound?.('win');
      }
      return true;
    }
    const hit = this.targets
      .filter((q) => q.down <= 0)
      .map((q) => [Math.hypot(q.x - p.x, q.y - p.y) / (q.size * HIT), q])
      .sort((a, z) => a[0] - z[0])[0];
    if (!hit || hit[0] > 1) return false;
    const q = hit[1];
    q.down = 2.6;
    if (q.kind === 'cork') {
      this.left += 2;
      this.count++;
      this.pop(p, tr('moreCorks', 2));
    } else this.gain(p, q.kind === 'gold' ? g.gold : g.coins[['man', 'star', 'bell'].indexOf(q.kind)], q.kind === 'gold' ? 2 : 1);
    if (q.kind === 'gold') this.burst(p, '#ffe08a', 16);
    this.sound?.('hit');
    return true;
  }
  get status() {
    return tr('shootStatus', this.left, Math.ceil(this.time));
  }
}

// ---------- 輪投げ ----------
// 棒の場所を毎回ばらまく。奥ほど高得点で、1本だけ金の棒。トナカイの角が動きまわることもある
function layout(g) {
  const pegs = [];
  for (let tries = 0; pegs.length < 8 && tries < 400; tries++) {
    const z = [0.12, -0.62, -1.4][Math.floor(pegs.length / 3)] + rand(-0.16, 0.16);
    const x = rand(-0.78, 0.78);
    if (pegs.every((p) => Math.hypot(p.x - x, p.z - z) > 0.4)) pegs.push({ x, z, k: Math.floor(pegs.length / 3) });
  }
  const far = pegs.filter((p) => p.k > 0);
  pick(far).k = 3;
  return pegs.map((p) => ({ ...p, gain: p.k === 3 ? g.gold : g.coins[p.k], used: false }));
}
export class RingToss extends Stage {
  constructor(aspect, touch) {
    super();
    const g = GAMES.ring;
    this.left = g.shots;
    this.hint = tr(touch ? 'ringTouch' : 'ringPc');
    this.floor = new THREE.Plane(V(0, 1, 0), -0.05);
    const b = new Batch();
    planks(b, 4.6, 3.6, -2.5, 0, ['#1d5a48', '#23664f', '#184d3e']);
    b.add(G.box(4.6, 0.1, 4.6), '#8a5a30', 0, -0.05, -0.4);
    for (let i = 0; i < 9; i++) b.add(G.box(4.6, 0.012, 0.03), '#6d4526', 0, 0.004, -2.4 + i * 0.5);
    garland(b, 4.1, 1.75, -2.35);
    const colors = ['#f4f0e4', '#7cc4ee', '#ff7a6b', '#ffd23e'];
    this.pegs = layout(g);
    for (const { x, z, k } of this.pegs) {
      b.add(G.cyl(0.13, 0.15, 0.05, 16), '#5a381d', x, 0.025, z);
      b.add(G.cyl(0.03, 0.036, 0.36, 10), colors[k], x, 0.21, z, { k: k === 3 ? 1.4 : 1 });
      b.add(G.sph(0.05, 10, 7), colors[k], x, 0.41, z, { k: k === 3 ? 1.6 : 1 });
    }
    this.scene.add(b.mesh());
    if (Math.random() < 0.65) {
      // 奥を行ったり来たりするトナカイ。角に入れると高得点
      const m = new THREE.Mesh(itemGeometry('rentier'), paint);
      m.scale.setScalar(0.62);
      this.scene.add(m);
      this.deer = { m, x: 0, z: -1.95, t: rand(0, 6), speed: rand(0.55, 0.9), gain: g.deer, used: false };
      this.pegs.push(this.deer);
    }
    this.ringColors = mix(['#e0283c', '#f2b632', '#3f8fe0', '#35b06a', '#c65bd0', '#ff8f3f']);
    this.ringMesh = (c) => new Batch().add(G.tor(0.135, 0.024, 8, 26), c, 0, 0, 0, { r: [Math.PI / 2, 0, 0] }).mesh();
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.145, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.95, depthTest: false }));
    this.marker.renderOrder = 3;
    this.scene.add(this.marker);
    this.arc = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(60), 3)), new THREE.LineBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.5 }));
    this.arc.frustumCulled = false;
    this.scene.add(this.arc);
    this.aim = { x: 0, z: 0.7 };
    this.t = 0;
    this.rings = [];
    this.home = V(0, 0.35, 1.25);
    this.#next();
    this.resize(aspect);
  }
  resize(aspect) {
    this.frame(aspect, 2.1, V(0, 0.1, aspect > 1 ? -0.15 : -0.45), V(0, 0.95, 1.5), 3.3);
  }
  #next() {
    if (this.left <= 0) return;
    this.held = this.ringMesh(this.ringColors[(GAMES.ring.shots - this.left) % 6]);
    this.held.position.copy(this.home);
    this.scene.add(this.held);
  }
  get target() {
    // 奥をねらうほど、ゆれが大きい
    const k = clamp((0.9 - this.aim.z) / 2.5, 0, 1);
    const a = (0.055 + 0.13 * k) * SWAY;
    return { x: this.aim.x + Math.sin(this.t * 2.7) * a, z: this.aim.z + Math.sin(this.t * 3.9 + 1) * a * 0.8 };
  }
  // 指: なぞって動かし、離して投げる。マウス: 光の輪がついてきて、クリックで投げる
  down(x, y, touch) {
    if (touch) {
      if (this.held) this.drag = { x, y, ax: this.aim.x, az: this.aim.z };
      return;
    }
    this.move(x, y);
    this.fire();
  }
  move(x, y, touch) {
    if (!touch) {
      const p = this.hitPlane(x, y, this.floor);
      if (p) this.#aimAt(p.x, p.z);
      return;
    }
    if (!this.drag) return;
    this.#aimAt(this.drag.ax + (x - this.drag.x) * 0.95, this.drag.az - (y - this.drag.y) * 2.3);
    this.moved = true;
  }
  #aimAt(x, z) {
    this.aim.x = clamp(x, -0.95, 0.95);
    this.aim.z = clamp(z, -2.1, 0.75);
  }
  steer(x, y, dt) {
    this.#aimAt(this.aim.x + x * 1.0 * dt, this.aim.z - y * 1.5 * dt);
  }
  up(x, y, touch) {
    if (!this.drag) return;
    const ok = this.moved;
    this.drag = null;
    this.moved = false;
    if (!ok || !this.held) return;
    this.fire();
    if (touch) this.aim = { x: 0, z: 0.7 };
  }
  cancel() {
    this.drag = null;
    this.moved = false;
  }
  fire() {
    if (!this.held) return;
    this.left--;
    const { x, z } = this.target;
    this.rings.push({ m: this.held, from: this.held.position.clone(), to: V(x, 0.03, z), t: 0 });
    this.held = null;
    this.sound?.('pop');
  }
  update(dt) {
    this.t += dt;
    this.updateBits(dt);
    const d = this.deer;
    if (d) {
      d.t += dt * (d.used ? 0.5 : 1);
      const x = Math.sin(d.t * d.speed) * 0.72;
      const face = x >= d.x ? 0 : Math.PI;
      d.x = x;
      d.m.rotation.y += (face - d.m.rotation.y) * ease(8, dt);
      d.m.position.set(x - Math.cos(d.m.rotation.y) * 0.14, Math.abs(Math.sin(d.t * 7)) * 0.03, d.z);
      d.ring?.position.set(x, 0.56, d.z);
    }
    const { x, z } = this.target;
    const show = !!this.held;
    this.marker.visible = show;
    this.arc.visible = show;
    this.marker.position.set(x, 0.05, z);
    if (this.held) {
      this.held.position.x += (x * 0.35 - this.held.position.x) * ease(10, dt);
      const p = this.arc.geometry.attributes.position;
      const a = this.held.position;
      for (let i = 0; i < 20; i++) {
        const k = i / 19;
        p.setXYZ(i, a.x + (x - a.x) * k, a.y + (0.05 - a.y) * k + Math.sin(k * Math.PI) * 0.75, a.z + (z - a.z) * k);
      }
      p.needsUpdate = true;
    }
    for (const r of this.rings) {
      if (r.rest) continue;
      r.t += dt / 0.55;
      const k = Math.min(1, r.t);
      r.m.position.lerpVectors(r.from, r.to, k);
      r.m.position.y += Math.sin(k * Math.PI) * 0.75;
      r.m.rotation.set(Math.sin(k * 9) * 0.25 * (1 - k), k * 6, 0);
      if (k >= 1) this.#land(r);
    }
    if (this.end !== undefined && (this.end -= dt) < 0) this.done = true;
  }
  #land(r) {
    r.rest = true;
    const peg = this.pegs.map((q) => [Math.hypot(q.x - r.to.x, q.z - r.to.z) - (q === this.deer ? 0.07 : 0), q]).sort((a, b) => a[0] - b[0])[0];
    if (peg[0] < RING_HIT && !peg[1].used) {
      const q = peg[1];
      q.used = true;
      if (q === this.deer) {
        q.ring = r.m;
        this.burst(V(q.x, 0.6, q.z), ['#ffd97a', '#ff8fa8'], 20, 1.8);
        this.sound?.('win');
      } else {
        r.m.position.set(q.x, 0.075, q.z);
        this.sound?.('hit');
      }
      this.gain(V(q.x, 0.5, q.z), q.gain, q === this.deer || q.k === 3 ? 2 : 1);
    } else this.sound?.('miss');
    if (this.left > 0) this.#next();
    else this.end = 0.7;
  }
  get status() {
    return tr('ringStatus', this.left);
  }
}
