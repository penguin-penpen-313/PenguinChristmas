import * as THREE from '../vendor/three.min.js';
import { Batch, G, clamp, dispose, ease, paint, starShape } from './util.js';
import { GAMES } from './data.js';
import { t as tr } from './i18n.js';

// 射的と輪投げ。どちらも専用の小さな3D舞台を描く(遊んでいるあいだ広場は描かないので軽い)。
// 使う側: update(dt) / down,move,up(x, y, touch) に -1〜1 の画面座標 / done になったら coins と count を読む
// キーボードは steer(x, y, dt) でねらいを動かし、fire() で撃つ・投げる

const V = (x, y, z) => new THREE.Vector3(x, y, z);

class Stage {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#2a1a14');
    this.scene.add(new THREE.HemisphereLight('#ffe9cc', '#7a5236', 1.7));
    const lamp = new THREE.PointLight('#ffd9a0', 14, 12, 1.4);
    lamp.position.set(0, 2.9, 2);
    this.scene.add(lamp);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.05, 30);
    this.coins = 0;
    this.count = 0;
    this.done = false;
    this.pops = [];
    this.ray = new THREE.Raycaster();
  }
  // 横幅 w が必ず画面に入る距離まで下がる
  frame(aspect, w, target, dir, minDist) {
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.8 ? 58 : 44;
    const half = Math.tan((this.camera.fov * Math.PI) / 360) * aspect;
    const d = Math.max(minDist, w / 2 / half);
    this.camera.position.copy(target).addScaledVector(dir.clone().normalize(), d);
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();
  }
  hitPlane(x, y, plane) {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    return this.ray.ray.intersectPlane(plane, V(0, 0, 0));
  }
  pop(pos, text) {
    this.pops.push({ pos: pos.clone(), text });
  }
  down() {}
  move() {}
  up() {}
  steer() {}
  fire() {}
  dispose() {
    dispose(this.scene);
  }
}

const planks = (b, w, h, z, y0, colors) => {
  const n = Math.round(w / 0.4);
  for (let i = 0; i < n; i++) b.add(G.box(w / n - 0.01, h, 0.05), colors[(i * 3) % colors.length], -w / 2 + (w * (i + 0.5)) / n, y0 + h / 2, z);
};

const TARGETS = [
  { y: 0.62, r: 0.2, speed: 0.34, gap: 0.86, n: 5 },
  { y: 1.2, r: 0.175, speed: -0.52, gap: 1.0, n: 5 },
  { y: 1.76, r: 0.145, speed: 0.76, gap: 1.35, n: 4 },
];
const HIT = 1.3; // 当たり判定の広さ(的の半径の何倍か)。大きいほどやさしい
const RING_HIT = 0.15; // 輪が棒に入る広さ(メートル)。大きいほどやさしい
const SWAY = 0.75; // 輪投げの手のふるえ。小さいほどやさしい
function targetGeometry(row, r) {
  const b = new Batch();
  if (row === 0) {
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
  } else if (row === 1) {
    b.add(G.ext(starShape(1.05, 0.5), 0.2), '#ffc93c', 0, 0, 0, { k: 1.25 });
    b.add(G.ext(starShape(0.62, 0.3), 0.06), '#fff2c0', 0, 0, 0.12, { k: 1.2 });
  } else {
    b.add(G.lathe([[0, 0.85], [0.3, 0.8], [0.45, 0.4], [0.55, 0], [0.9, -0.5], [0.95, -0.6]], 16), '#f0b429', 0, 0, 0, { k: 1.25 });
    b.add(G.sph(0.2, 8, 6), '#b07c18', 0, -0.62, 0);
    b.add(G.sph(0.24, 8, 6), '#e0283c', 0, 0.95, 0, { s: [1.8, 0.8, 0.8] });
  }
  return b.geometry().scale(r, r, r);
}

export class Shooting extends Stage {
  constructor(aspect, touch) {
    super();
    const g = GAMES.schiess;
    this.left = g.shots;
    this.time = g.time;
    this.hint = tr(touch ? 'shootTouch' : 'shootPc');
    const b = new Batch();
    planks(b, 5.2, 3.2, -0.55, -0.1, ['#8c2632', '#97303b', '#7c1f2b']);
    for (const t of TARGETS) {
      b.add(G.box(5, 0.07, 0.42), '#b98350', 0, t.y - t.r * 1.12 - 0.035, -0.05);
      b.add(G.box(5, 0.16, 0.03), '#e9d2a4', 0, t.y - t.r * 1.12 - 0.12, 0.17);
    }
    for (let i = 0; i < 24; i++) {
      b.add(G.cone(0.1, 0.3, 5), i % 2 ? '#2e7a4a' : '#256640', -2.3 + i * 0.2, 2.42 - Math.abs(Math.sin(i * 0.52)) * 0.12, 0.2, { r: [0, 0, 1.4 + (i % 3) * 0.2] });
      if (i % 3 === 1) b.add(G.sph(0.05, 7, 5), i % 2 ? '#ffb93c' : '#ff6a55', -2.3 + i * 0.2, 2.34, 0.28, { k: 2.2 });
    }
    b.add(G.box(5.2, 0.14, 0.9), '#6d4526', 0, 0.02, 1.35);
    this.scene.add(b.mesh());
    this.targets = TARGETS.flatMap((t, row) => {
      const geo = targetGeometry(row, t.r);
      return Array.from({ length: t.n }, (_, i) => {
        const m = new THREE.Mesh(geo, paint);
        this.scene.add(m);
        return { row, t, m, x: (i - t.n / 2) * t.gap, down: 0 };
      });
    });
    this.corkGeo = new Batch().add(G.cyl(0.05, 0.065, 0.13, 10), '#d8a768', 0, 0, 0, { r: [Math.PI / 2, 0, 0] }).geometry();
    const gun = new Batch();
    gun.add(G.cyl(0.035, 0.04, 0.75, 10), '#3a3f4c', 0, 0, -0.35, { r: [Math.PI / 2, 0, 0] });
    gun.add(G.box(0.09, 0.13, 0.45), '#7a4a26', 0, -0.05, 0.05);
    gun.add(G.box(0.08, 0.2, 0.3), '#7a4a26', 0, -0.13, 0.32, { r: [0.4, 0, 0] });
    gun.add(G.cyl(0.05, 0.045, 0.08, 10), '#d8a768', 0, 0, -0.74, { r: [Math.PI / 2, 0, 0] });
    this.gun = gun.mesh();
    this.scene.add(this.gun);
    this.corks = [];
    // 照準。マウスかキーボードでねらっているときだけ出す
    const sight = new Batch();
    sight.add(G.tor(0.1, 0.011, 6, 30), '#fff3b0', 0, 0, 0, { k: 1.6 });
    sight.add(G.sph(0.016, 8, 6), '#fff3b0', 0, 0, 0, { k: 1.6 });
    for (let i = 0; i < 4; i++) sight.add(G.box(0.05, 0.014, 0.01), '#fff3b0', Math.cos((i * Math.PI) / 2) * 0.12, Math.sin((i * Math.PI) / 2) * 0.12, 0, { r: [0, 0, (i * Math.PI) / 2], k: 1.6 });
    this.sight = new THREE.Mesh(sight.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, transparent: true }));
    this.sight.renderOrder = 5;
    this.sight.visible = !touch;
    this.scene.add(this.sight);
    this.aim = V(0, 1.2, 0);
    this.plane = new THREE.Plane(V(0, 0, 1), 0);
    this.kick = 0;
    this.resize(aspect);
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
    if (p) this.aim.copy(p);
    this.sight.visible = !touch;
  }
  down(x, y, touch) {
    this.move(x, y, touch);
    this.fire();
  }
  steer(x, y, dt) {
    this.aim.x = clamp(this.aim.x + x * 1.7 * dt, -this.span, this.span);
    this.aim.y = clamp(this.aim.y + y * 1.5 * dt, 0.4, 2.1);
    this.sight.visible = true;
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
    this.time = Math.max(0, this.time - dt);
    this.kick = Math.max(0, this.kick - dt * 2.6);
    this.sight.position.copy(this.aim);
    this.gun.position.copy(this.gunHome);
    this.gun.lookAt(this.gunHome.clone().multiplyScalar(2).sub(this.aim)); // 銃身は-z向きなので反対側を向かせる
    this.gun.translateZ(this.kick * 0.12);
    for (const q of this.targets) {
      const L = q.t.gap * q.t.n;
      q.x += q.t.speed * dt;
      if (q.x > L / 2) q.x -= L;
      if (q.x < -L / 2) q.x += L;
      if (q.down > 0) q.down -= dt;
      const fall = q.down > 0 ? clamp((2.6 - q.down) * 6, 0, 1) * clamp(q.down * 4, 0, 1) : 0;
      q.m.position.set(q.x, q.t.y - fall * q.t.r * 0.9, -fall * 0.12);
      q.m.rotation.x = -fall * 1.45;
      q.m.visible = Math.abs(q.x) < 2.5;
    }
    for (const c of this.corks) {
      c.t += dt / c.dur;
      c.m.position.lerpVectors(c.from, c.to, Math.min(1, c.t));
      if (c.t >= 1 && !c.spent) {
        c.spent = true;
        const hit = this.targets
          .filter((q) => q.down <= 0)
          .map((q) => [Math.hypot(q.x - c.to.x, q.t.y - c.to.y) / (q.t.r * HIT), q])
          .sort((a, b) => a[0] - b[0])[0];
        if (hit && hit[0] <= 1) {
          const gain = GAMES.schiess.coins[hit[1].row];
          hit[1].down = 2.6;
          this.coins += gain;
          this.count++;
          this.pop(c.to, `+${gain}L`);
          this.sound?.('hit');
        } else this.sound?.('miss');
        this.scene.remove(c.m);
      }
    }
    this.corks = this.corks.filter((c) => !c.spent);
    if (!this.corks.length && (this.left <= 0 || this.time <= 0)) this.done = true;
  }
  get status() {
    return tr('shootStatus', this.left, Math.ceil(this.time));
  }
}

const PEGS = [
  [-0.55, 0.05, 0], [0, 0.05, 0], [0.55, 0.05, 0],
  [-0.55, -0.75, 1], [0, -0.75, 1], [0.55, -0.75, 1],
  [-0.55, -1.55, 2], [0, -1.55, 3], [0.55, -1.55, 2],
];
export class RingToss extends Stage {
  constructor(aspect, touch) {
    super();
    const g = GAMES.ring;
    this.left = g.shots;
    this.hint = tr(touch ? 'ringTouch' : 'ringPc');
    this.floor = new THREE.Plane(V(0, 1, 0), -0.05);
    const b = new Batch();
    planks(b, 4.6, 2.6, -2.5, 0, ['#1d5a48', '#23664f', '#184d3e']);
    b.add(G.box(4.6, 0.1, 4.6), '#8a5a30', 0, -0.05, -0.4);
    for (let i = 0; i < 9; i++) b.add(G.box(4.6, 0.012, 0.03), '#6d4526', 0, 0.004, -2.4 + i * 0.5);
    for (let i = 0; i < 20; i++) {
      b.add(G.cone(0.1, 0.3, 5), i % 2 ? '#2e7a4a' : '#256640', -2.0 + i * 0.21, 1.75 - Math.abs(Math.sin(i * 0.5)) * 0.14, -2.35, { r: [0, 0, 1.4] });
      if (i % 2) b.add(G.sph(0.05, 7, 5), i % 4 === 1 ? '#ffb93c' : '#ff6a55', -2.0 + i * 0.21, 1.66, -2.28, { k: 2.2 });
    }
    const colors = ['#f4f0e4', '#7cc4ee', '#ff7a6b', '#ffd23e'];
    this.pegs = PEGS.map(([x, z, k]) => {
      b.add(G.cyl(0.13, 0.15, 0.05, 16), '#5a381d', x, 0.025, z);
      b.add(G.cyl(0.03, 0.036, 0.36, 10), colors[k], x, 0.21, z, { k: k === 3 ? 1.4 : 1 });
      b.add(G.sph(0.05, 10, 7), colors[k], x, 0.41, z, { k: k === 3 ? 1.6 : 1 });
      return { x, z, gain: k === 3 ? g.gold : g.coins[k], used: false };
    });
    this.scene.add(b.mesh());
    this.ringColors = ['#e0283c', '#f2b632', '#3f8fe0', '#35b06a', '#c65bd0'];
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
    this.frame(aspect, 2.1, V(0, 0.1, -0.45), V(0, 0.95, 1.5), 3.3);
  }
  #next() {
    if (this.left <= 0) return;
    this.held = this.ringMesh(this.ringColors[(GAMES.ring.shots - this.left) % 5]);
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
    this.aim.z = clamp(z, -1.9, 0.75);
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
      if (k >= 1) {
        r.rest = true;
        const peg = this.pegs.map((q) => [Math.hypot(q.x - r.to.x, q.z - r.to.z), q]).sort((a, b) => a[0] - b[0])[0];
        if (peg[0] < RING_HIT && !peg[1].used) {
          peg[1].used = true;
          r.m.position.set(peg[1].x, 0.075, peg[1].z);
          this.coins += peg[1].gain;
          this.count++;
          this.pop(V(peg[1].x, 0.5, peg[1].z), `+${peg[1].gain}L`);
          this.sound?.('hit');
        } else this.sound?.('miss');
        if (this.left > 0) this.#next();
        else this.end = 0.6;
      }
    }
    if (this.end !== undefined && (this.end -= dt) < 0) this.done = true;
  }
  get status() {
    return tr('ringStatus', this.left);
  }
}
