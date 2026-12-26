import * as THREE from '../vendor/three.min.js';
import { Batch, G, dotMaterial, ease, glass, paint } from './util.js';
import { ITEM, TREE } from './data.js';
import { itemParts } from './items3d.js';
import { SIZE as TREE_SIZE, unitRadius } from './tree3d.js';

export const COLORS = ['#ff5a4d', '#ffc24a', '#4fa3ff', '#4ed08a', '#d974e8', '#f4f6ff']; // 飾りにそえる灯りの色
// 飾りの大きさと、飾るときにとなりとあける間(メートル)。木が小さいうちは、飾りも少し小さい
const size = () => 0.6 * TREE_SIZE.deco;
const gap = () => 0.5 * TREE_SIZE.deco;
const MAX = 260; // 消えていく途中の飾りも描くので、少し多めに
const FADE = 2.6; // 退室した人の飾りがほどけて消えるまでの秒数
const UP = new THREE.Vector3(0, 1, 0);

// 飾れる場所。ツリーの表面に、らせん状にほぼ等間隔で並べる。番号は全員で共通。
// 木の見本の寸法で決めてあり、画面では木の育ち具合に合わせて広がる(onTree)
export const SPOTS = (() => {
  const [y0, y1, n] = [1.35, 8.15, 400];
  const R = (y) => unitRadius(y) + 0.42;
  const sum = [0];
  for (let i = 0; i < n; i++) sum.push(sum[i] + R(y0 + ((y1 - y0) * (i + 0.5)) / n));
  return Array.from({ length: TREE.spots }, (_, i) => {
    const want = ((i + 0.5) / TREE.spots) * sum[n];
    let k = 0;
    while (sum[k + 1] < want) k++;
    const y = y0 + ((y1 - y0) * (k + (want - sum[k]) / (sum[k + 1] - sum[k]))) / n;
    const a = i * 2.39996;
    return new THREE.Vector3(Math.sin(a) * R(y), y, Math.cos(a) * R(y));
  });
})();
export const onTree = (i, out = new THREE.Vector3()) => out.set(SPOTS[i].x * TREE_SIZE.sw, SPOTS[i].y * TREE_SIZE.sy, SPOTS[i].z * TREE_SIZE.sw);

// 同じ場所を選んだ飾りどうしがぶつかったら、先に飾ったほうを優先し、あとの人はいちばん近い空きへ。
// だれの画面でも同じ順番で決めるので、全員に同じツリーが見える
export function arrange(list) {
  const used = new Set();
  for (const c of [...list].sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1))) {
    let i = Number.isInteger(c.spot) && SPOTS[c.spot] ? c.spot : 0;
    if (used.has(i)) i = nearestSpot(SPOTS[i], used);
    used.add(i);
    c.at3 = i;
    c.pos = onTree(i);
  }
  return used;
}
function nearestSpot(p, used) {
  let best = 0;
  let bd = Infinity;
  SPOTS.forEach((s, i) => {
    const d = used.has(i) ? Infinity : s.distanceToSquared(p);
    if (d < bd) [bd, best] = [d, i];
  });
  return best;
}

// ツリーにかかる、雑貨の飾り。
// 1つの飾り = { key, uid, name, item, spot, text, color, at, mine }。arrange が場所(at3, pos)を決める
export class Ornaments {
  constructor(scene, sparks) {
    this.scene = scene;
    this.sparks = sparks;
    this.cards = [];
    this.picked = null;
    this.used = new Set();
    this.live = new Map(); // key → 画面での動き { c, p:いまの位置, s:大きさ, born }
    this.ghosts = []; // 消えていく途中の飾り
    this.kinds = new Map(); // グッズごとのメッシュ
    this.mat = paint.clone();
    this.mat.color.setScalar(1.55); // 夜のツリーでも沈まない明るさに
    this.t = 0;
    this.o = new THREE.Object3D();
    // つりひもと、灯りの色のリボン
    const b = new Batch();
    b.add(G.tor(0.05, 0.012, 5, 12), '#ffffff', 0, 0.06, 0);
    for (const s of [-1, 1]) b.add(G.sph(0.075, 8, 6), '#ffffff', s * 0.075, 0, 0, { s: [1.25, 0.75, 0.55], r: [0, 0, s * 0.35] });
    b.add(G.sph(0.035, 7, 5), '#ffffff', 0, 0, 0.03);
    this.bow = this.#instanced(b.geometry(), this.mat);
    this.bow.setColorAt(0, new THREE.Color('#ffffff'));
    // 飾り1つごとの、やわらかい光
    const g = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['color', 3], ['size', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(MAX * n), n));
    g.setDrawRange(0, 0);
    this.glow = new THREE.Points(g, dotMaterial({ twinkle: true }));
    this.glow.frustumCulled = false;
    scene.add(this.glow);
    // 場所えらびのときの見本
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.42, 36), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.95, depthTest: false, side: THREE.DoubleSide }));
    this.ring.renderOrder = 4;
    this.ring.visible = false;
    scene.add(this.ring);
    this.preview = null;
  }
  #instanced(geo, mat) {
    const m = new THREE.InstancedMesh(geo, mat, MAX);
    m.count = 0;
    m.frustumCulled = false;
    this.scene.add(m);
    return m;
  }
  #kind(id) {
    if (!this.kinds.has(id)) {
      const p = itemParts(id);
      this.kinds.set(id, { h: p.h, n: 0, m: this.#instanced(p.geo, this.mat), g: p.glass && this.#instanced(p.glass, glass) });
    }
    return this.kinds.get(id);
  }
  resize(h) {
    this.glow.material.uniforms.h.value = h;
  }

  // 飾りの一覧を入れかえる。増えた分はぽんと現れ、減った分は光になって消える。quiet=true なら演出なし
  set(cards, quiet = false) {
    this.cards = cards.filter((c) => ITEM[c.item]);
    this.used = arrange(this.cards);
    const id = (c) => `${c.key}|${c.item}`;
    const old = this.live;
    this.live = new Map();
    for (const c of this.cards) {
      const v = old.get(id(c));
      old.delete(id(c));
      this.live.set(id(c), v ? Object.assign(v, { c }) : { c, p: c.pos.clone(), s: quiet ? 1 : 0, born: quiet ? 1 : -Math.random() * 0.15, turn: 0 });
      if (!v && !quiet) this.#burst(c.pos, c.color, 16);
    }
    if (!quiet) for (const v of old.values()) this.ghosts.push({ ...v, gone: v.c.mine ? 0 : -Math.random() * 1.1, dir: Math.random() * 6 });
    // 読みなおすと中身が作り直されるので、選んでいる飾りは key で引きつぐ
    this.picked = this.cards.find((c) => this.picked && id(c) === id(this.picked)) || null;
  }
  clear() {
    this.ghosts.length = 0;
    this.set([], true);
    this.setPreview(null);
  }
  #burst(p, color, n) {
    this.sparks.emit(p.x * 1.06, p.y, p.z * 1.06, { n, color: COLORS[color] || COLORS[1], speed: 0.9, up: 0.3, life: 0.9, size: 0.13, spread: 0.3, gravity: 0.5 });
  }

  // ---------- 場所えらび ----------
  // p = { item, color, key(動かす飾りがあれば) }
  setPreview(p) {
    this.preview = p && { ...p, spot: null, pos: new THREE.Vector3(), fresh: true };
    this.ring.visible = false;
  }
  // 画面の点(-1〜1)にいちばん近い、手前側の空いた場所
  freeSpot(camera, x = 0, y = 0) {
    const mine = this.preview?.key && this.cards.find((c) => c.key === this.preview.key)?.at3;
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const near = [...this.used].filter((i) => i !== mine).map((i) => onTree(i));
    const near2 = gap() ** 2;
    let best = null;
    let bd = Infinity;
    SPOTS.forEach((_, i) => {
      if (this.used.has(i) && i !== mine) return;
      onTree(i, s);
      if ((camera.position.x - s.x) * s.x + (camera.position.z - s.z) * s.z < 0.6) return;
      v.copy(s).project(camera);
      const d = Math.hypot((v.x - x) * camera.aspect, v.y - y);
      if (d < bd && !near.some((p) => p.distanceToSquared(s) < near2)) [bd, best] = [d, i];
    });
    return best;
  }

  #put(kind, x, y, z, ry, rz, s) {
    const i = kind.n++;
    const { o } = this;
    const SIZE = size();
    o.rotation.set(0, ry, rz);
    o.scale.setScalar(Math.max(0.001, s * SIZE));
    o.position.set(x, y - kind.h * SIZE * s * 0.5, z);
    o.updateMatrix();
    kind.m.setMatrixAt(i, o.matrix);
    kind.g?.setMatrixAt(i, o.matrix);
    // リボンは、飾りの上のはしに
    o.position.y = y + kind.h * SIZE * s * 0.5;
    o.position.addScaledVector(UP, 0.02);
    o.scale.setScalar(Math.max(0.001, s * TREE_SIZE.deco));
    o.updateMatrix();
    this.bow.setMatrixAt(this.bows, o.matrix);
  }
  update(dt, camera) {
    this.t += dt;
    const { t } = this;
    this.glow.material.uniforms.t.value = t;
    for (const k of this.kinds.values()) k.n = 0;
    this.bows = 0;
    const { position, color, size: dot } = this.glow.geometry.attributes;
    const col = new THREE.Color();
    // 灯りは飾りのまん中の奥に置く。手前に置くと、飾りの色がにじんで見えなくなる
    const light = (x, y, z, c, s, dim = 0.62) => {
      const k = 1 - 0.08 / Math.max(0.3, Math.hypot(x, z));
      position.setXYZ(this.bows, x * k, y, z * k);
      col.set(COLORS[c] || COLORS[1]);
      this.bow.setColorAt(this.bows, col);
      col.multiplyScalar(dim);
      color.setXYZ(this.bows, col.r, col.g, col.b);
      dot.setX(this.bows, s * TREE_SIZE.deco);
      this.bows++;
    };
    for (const v of this.live.values()) {
      const { c, p } = v;
      if (this.preview?.key === c.key) continue; // 動かしている最中は、見本のほうだけ見せる
      onTree(c.at3, c.pos);
      v.born += dt;
      const b = Math.max(0, Math.min(1, v.born / 0.55));
      const pop = 1 + 2.2 * (b - 1) ** 3 + 1.2 * (b - 1) ** 2;
      v.s += ((c === this.picked ? 1.45 + Math.sin(t * 3) * 0.05 : 1) - v.s) * ease(b < 1 ? 60 : 7, dt);
      p.lerp(c.pos, ease(5, dt));
      const s = Math.max(0, pop) * v.s;
      this.#put(this.#kind(c.item), p.x, p.y, p.z, Math.atan2(p.x, p.z) + Math.sin(t * 0.9 + p.x * 5) * 0.2, Math.sin(t * 1.3 + p.y * 4) * 0.05, s);
      light(p.x, p.y, p.z, c.color, 1.9 * Math.min(1.3, s), c === this.picked ? 0.4 : 0.62);
    }
    // 退室した人の飾り: ふわりと浮かび、回りながらほどけて光になる
    this.ghosts = this.ghosts.filter((v) => (v.gone += dt) < FADE);
    for (const v of this.ghosts) {
      const k = Math.max(0, v.gone / FADE);
      const out = 1 + (k * 0.9) / Math.max(0.5, Math.hypot(v.p.x, v.p.z));
      const x = v.p.x * out + Math.sin(v.dir + k * 5) * 0.18 * k;
      const y = v.p.y + 1.5 * k * k + 0.25 * k;
      const z = v.p.z * out + Math.cos(v.dir + k * 5) * 0.18 * k;
      const s = (1 + 0.25 * Math.sin(Math.min(1, k * 4) * Math.PI)) * (1 - Math.max(0, (k - 0.25) / 0.75) ** 1.6);
      this.#put(this.#kind(v.c.item), x, y, z, Math.atan2(v.p.x, v.p.z) + k * k * 9, 0, s);
      light(x, y, z, v.c.color, 1.9 + 2.2 * Math.sin(k * Math.PI));
      if (k > 0 && Math.random() < dt * 34) this.sparks.emit(x, y, z, { n: 2, color: Math.random() < 0.5 ? COLORS[v.c.color] || COLORS[1] : '#fff3c8', speed: 0.35, up: 0.45, life: 1.5, size: 0.12, spread: 0.45 * s + 0.1, gravity: -0.12 });
    }
    const q = this.preview;
    this.ring.visible = !!q && q.spot !== null;
    if (this.ring.visible) {
      const to = onTree(q.spot);
      if (q.fresh) q.pos.copy(to);
      q.fresh = false;
      q.pos.lerp(to, ease(14, dt));
      const { x, y, z } = q.pos;
      this.#put(this.#kind(q.item), x, y, z, Math.atan2(x, z) + Math.sin(t * 1.6) * 0.3, 0, 1.12 + Math.sin(t * 5) * 0.05);
      light(x, y, z, q.color, 2.4, 0.5);
      this.ring.position.set(x * 1.1, y, z * 1.1);
      this.ring.lookAt(camera.position);
      this.ring.scale.setScalar((1 + Math.sin(t * 5) * 0.05) * TREE_SIZE.deco);
    }
    for (const k of this.kinds.values()) {
      for (const m of [k.m, k.g]) {
        if (!m) continue;
        m.count = Math.min(k.n, MAX);
        m.visible = k.n > 0;
        m.instanceMatrix.needsUpdate = true;
      }
    }
    this.bow.count = Math.min(this.bows, MAX);
    this.bow.instanceMatrix.needsUpdate = true;
    this.bow.instanceColor.needsUpdate = true;
    for (const a of [position, color, dot]) a.needsUpdate = true;
    this.glow.geometry.setDrawRange(0, Math.min(this.bows, MAX));
  }

  // 画面座標(px)にいちばん近い、手前側の飾り
  pick(px, py, camera, w, h, reach = 42) {
    let best = null;
    let bd = reach;
    const v = new THREE.Vector3();
    for (const c of this.cards) {
      if ((camera.position.x - c.pos.x) * c.pos.x + (camera.position.z - c.pos.z) * c.pos.z < 0) continue;
      v.copy(c.pos).project(camera);
      const d = Math.hypot((v.x * 0.5 + 0.5) * w - px, (0.5 - v.y * 0.5) * h - py);
      if (d < bd) [bd, best] = [d, c];
    }
    return best;
  }
}
