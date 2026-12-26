import * as THREE from '../vendor/three.min.js';
import { Batch, G, clamp, dispose } from './util.js';

// ミニゲーム共通の、小さな3D舞台(遊んでいるあいだ広場は描かないので軽い)。
// 使う側: update(dt) / down,move,up(x, y, touch) に -1〜1 の画面座標 / done になったら coins と count を読む
// ふれた指のうち、ねらっている1本だけが届く(hand.js)。cancel() は、その指をとちゅうでやめたとき
// キーボードは steer(x, y, dt) でねらいを動かし、fire() で撃つ・投げる・たたく

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const mix = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

export class Stage {
  // cool=true は、雪が白く見える青白い光
  constructor(bg = '#2a1a14', cool = false) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(bg);
    this.scene.add(cool ? new THREE.HemisphereLight('#dfe8ff', '#7f86a8', 2) : new THREE.HemisphereLight('#ffe9cc', '#7a5236', 1.7));
    const lamp = new THREE.PointLight(cool ? '#ffe9d0' : '#ffd9a0', cool ? 8 : 14, 12, 1.4);
    lamp.position.set(0, 2.9, 2);
    this.scene.add(lamp);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.05, 30);
    this.coins = 0;
    this.count = 0;
    this.done = false;
    this.tap = false; // true: ふれた瞬間だけを使う遊び。両手の指でたたいてよい
    this.pops = [];
    this.bits = [];
    this.ray = new THREE.Raycaster();
  }
  // 横幅 w と高さ h が必ず画面に入る距離まで下がる
  frame(aspect, w, target, dir, minDist, h = 0) {
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.8 ? 58 : 44;
    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    const d = Math.max(minDist, w / 2 / (half * aspect), h / 2 / half);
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
  // コインが増えたときの共通の処理
  gain(pos, coins, count = 1) {
    this.coins += coins;
    this.count += count;
    this.pop(pos, `+${coins}L`);
  }
  // 当たったときに飛びちる小さなかけら
  burst(pos, color = '#ffd97a', n = 12, speed = 1.6, size = 0.035) {
    this.bitGeo ||= new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.bitGeo, new THREE.MeshBasicMaterial({ color: Array.isArray(color) ? pick(color) : color }));
      m.position.copy(pos);
      m.scale.setScalar(size * rand(0.6, 1.4));
      const a = rand(0, 7);
      this.scene.add(m);
      this.bits.push({ m, v: V(Math.cos(a) * speed * rand(0.3, 1), speed * rand(0.4, 1.3), Math.sin(a) * speed * rand(0.2, 0.7)), t: 0, s: m.scale.x });
    }
  }
  updateBits(dt) {
    for (const b of this.bits) {
      b.t += dt;
      b.v.y -= dt * 4.5;
      b.m.position.addScaledVector(b.v, dt);
      b.m.rotation.x += dt * 9;
      b.m.rotation.y += dt * 7;
      b.m.scale.setScalar(b.s * Math.max(0.01, 1 - b.t / 0.9));
      if (b.t > 0.9) {
        this.scene.remove(b.m);
        b.m.material.dispose();
      }
    }
    this.bits = this.bits.filter((b) => b.t <= 0.9);
  }
  resize() {}
  down() {}
  move() {}
  up() {}
  cancel() {} // 指を持ちかえた、または途中で切れた。撃ったりすくったりせずに、やめる
  steer() {}
  fire() {}
  dispose() {
    this.bitGeo?.dispose();
    dispose(this.scene);
  }
}

export const planks = (b, w, h, z, y0, colors) => {
  const n = Math.round(w / 0.4);
  for (let i = 0; i < n; i++) b.add(G.box(w / n - 0.01, h, 0.05), colors[(i * 3) % colors.length], -w / 2 + (w * (i + 0.5)) / n, y0 + h / 2, z);
};
export const garland = (b, w, y, z) => {
  const n = Math.round(w / 0.2);
  for (let i = 0; i < n; i++) {
    const [x, d] = [-w / 2 + i * 0.2, Math.abs(Math.sin(i * 0.52)) * 0.12];
    b.add(G.cone(0.1, 0.3, 5), i % 2 ? '#2e7a4a' : '#256640', x, y - d, z, { r: [0, 0, 1.4 + (i % 3) * 0.2] });
    if (i % 3 === 1) b.add(G.sph(0.05, 7, 5), i % 2 ? '#ffb93c' : '#ff6a55', x, y - 0.08, z + 0.08, { k: 2.2 });
  }
};
// 縦長の画面で下に見える、カウンターの前がわ
export const counter = (b, y, z, color = '#5a381d') => {
  for (let i = 0; i < 13; i++) b.add(G.box(0.39, 2, 0.05), i % 2 ? color : '#523219', -2.4 + i * 0.4, y - 1, z);
};
// 夜空の星と月
export const night = (b, z) => {
  for (let i = 0; i < 46; i++) {
    const [x, y] = [((i * 0.618) % 1) * 9 - 4.5, ((i * 0.377) % 1) * 3.6 - 3.9];
    b.add(G.sph(0.012 + (i % 4) * 0.005, 5, 4), '#fff3d0', x, y, z, { k: 2 });
  }
  b.add(G.sph(0.34, 18, 12), '#fff0c8', 0.95, -1.5, z, { k: 1.7 });
};
// 照準の輪
export const sightMesh = () => {
  const b = new Batch();
  b.add(G.tor(0.1, 0.011, 6, 30), '#fff3b0', 0, 0, 0, { k: 1.6 });
  b.add(G.sph(0.016, 8, 6), '#fff3b0', 0, 0, 0, { k: 1.6 });
  for (let i = 0; i < 4; i++) b.add(G.box(0.05, 0.014, 0.01), '#fff3b0', Math.cos((i * Math.PI) / 2) * 0.12, Math.sin((i * Math.PI) / 2) * 0.12, 0, { r: [0, 0, (i * Math.PI) / 2], k: 1.6 });
  const m = new THREE.Mesh(b.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, transparent: true }));
  m.renderOrder = 5;
  return m;
};
// ボスなどの、のこり体力の玉
export class Hearts {
  constructor(scene, n) {
    this.g = new THREE.Group();
    this.on = new THREE.MeshBasicMaterial({ color: '#ff5a6a', depthTest: false, transparent: true });
    this.off = new THREE.MeshBasicMaterial({ color: '#4a2a2e', depthTest: false, transparent: true });
    const geo = G.sph(0.045, 10, 8);
    this.list = Array.from({ length: n }, (_, i) => {
      const m = new THREE.Mesh(geo, this.on);
      m.renderOrder = 6;
      m.position.x = (i - (n - 1) / 2) * 0.12;
      this.g.add(m);
      return m;
    });
    scene.add(this.g);
  }
  set(hp) {
    this.list.forEach((m, i) => (m.material = i < hp ? this.on : this.off));
  }
}

// 左右に動く針を、光るところで止めるゲージ。動き方は毎回変わる
export class Meter {
  constructor(scene, w, pos, scale = 1) {
    this.w = w;
    this.g = new THREE.Group();
    this.g.position.copy(pos);
    this.g.scale.setScalar(scale);
    const bar = (width, h, color, z) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, h), new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true }));
      m.scale.x = width;
      m.position.z = z;
      m.renderOrder = 4 + z * 100;
      this.g.add(m);
      return m;
    };
    bar(w + 0.06, 0.24, '#fff4e2', 0);
    bar(w, 0.18, '#3b2a2a', 0.01);
    this.zone = bar(0.4, 0.18, '#3fae5a', 0.02);
    this.core = bar(0.12, 0.18, '#ffd34d', 0.03);
    this.hand = bar(0.035, 0.32, '#ffffff', 0.04);
    scene.add(this.g);
    this.t = 0;
    this.reset(0.45, 0.14, 1);
  }
  // zone=当たりの幅 core=ど真ん中の幅(全体を1として) speed=針の速さ
  reset(zone, core, speed) {
    this.zw = zone;
    this.cw = core;
    this.speed = speed;
    this.at = rand(zone / 2, 1 - zone / 2);
    this.way = pick(['sine', 'saw', 'stop']);
    this.t = rand(0, 3);
    this.held = 0;
    this.zone.scale.x = zone * this.w;
    this.core.scale.x = core * this.w;
    this.zone.position.x = this.core.position.x = (this.at - 0.5) * this.w;
  }
  get value() {
    const t = this.t;
    if (this.way === 'saw') return Math.abs(((t * 0.62) % 2) - 1);
    if (this.way === 'stop') return 0.5 - 0.5 * Math.cos(t * 1.7 + Math.sin(t * 3.4) * 0.75);
    return 0.5 - 0.5 * Math.cos(t * 2);
  }
  // 針を止める。0=はずれ 1=当たり 2=ど真ん中、off=中心からのずれ
  stop() {
    const off = Math.abs(this.value - this.at);
    this.held = 0.35;
    return { hit: off <= this.cw / 2 + 0.008 ? 2 : off <= this.zw / 2 + 0.008 ? 1 : 0, off };
  }
  update(dt) {
    if (this.held > 0) this.held -= dt;
    else this.t += dt * this.speed;
    this.hand.position.x = clamp(this.value - 0.5, -0.5, 0.5) * this.w;
  }
}
