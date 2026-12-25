import * as THREE from '../vendor/three.min.js';
import { Batch, G, dotMaterial, hash, heartShape, paint, starShape } from './util.js';
import { treeRadius } from './world.js';

export const TYPES = ['まる', '星', 'ハート', 'ベル'];
export const COLORS = ['#e0283c', '#f2b632', '#3f8fe0', '#35b06a', '#c65bd0', '#f4f6ff'];
const MAX = 120;

const cap = (b, y) => {
  b.add(G.cyl(0.035, 0.04, 0.05, 8), '#ffe7a8', 0, y, 0);
  b.add(G.tor(0.03, 0.007, 4, 10), '#ffe7a8', 0, y + 0.045, 0);
};
const SHAPES = [
  (b) => {
    b.add(G.sph(0.17, 16, 12), '#ffffff', 0, 0, 0);
    b.add(G.tor(0.171, 0.012, 5, 22), '#ffe7a8', 0, 0, 0, { r: [Math.PI / 2, 0, 0] });
    cap(b, 0.18);
  },
  (b) => {
    b.add(G.ext(starShape(0.22, 0.1), 0.08), '#ffffff', 0, 0, 0);
    cap(b, 0.23);
  },
  (b) => {
    b.add(G.ext(heartShape(0.38), 0.1), '#ffffff', 0, 0, 0);
    cap(b, 0.15);
  },
  (b) => {
    b.add(G.lathe([[0, 0.15], [0.06, 0.145], [0.09, 0.08], [0.11, 0], [0.17, -0.08], [0.18, -0.1], [0.15, -0.1]], 16), '#ffffff');
    b.add(G.sph(0.04, 8, 6), '#ffe7a8', 0, -0.11, 0);
    cap(b, 0.17);
  },
];

// ツリーにかかるメッセージカード。かける場所はカードのidから決まるので、全員に同じ位置で見える。
export class Ornaments {
  constructor(scene) {
    this.cards = [];
    this.spots = Array.from({ length: 180 }, (_, i) => {
      const y = 1.35 + 6.4 * (1 - Math.sqrt(1 - (i + 0.5) / 180));
      const a = i * 2.39996;
      const r = treeRadius(y) + 0.42;
      return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
    });
    const mat = paint.clone();
    mat.color.setScalar(1.9); // 夜のツリーでも沈まない明るさに
    this.meshes = SHAPES.map((f) => {
      const b = new Batch();
      f(b);
      const m = new THREE.InstancedMesh(b.geometry(), mat, MAX);
      m.count = 0;
      m.frustumCulled = false;
      m.setColorAt(0, new THREE.Color('#ffffff'));
      scene.add(m);
      return m;
    });
    this.o = new THREE.Object3D();
    // カード1枚ごとの、やわらかい光
    const g = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['color', 3], ['size', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(MAX * n), n));
    g.setDrawRange(0, 0);
    this.glow = new THREE.Points(g, dotMaterial({ twinkle: true }));
    this.glow.frustumCulled = false;
    scene.add(this.glow);
  }
  resize(h) {
    this.glow.material.uniforms.h.value = h;
  }
  set(cards) {
    this.cards = cards.slice(0, MAX);
    const used = new Set();
    // 古い順に場所を取るので、新しいカードが増えても前のカードは動かない
    for (const c of [...this.cards].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1))) {
      let i = hash(c.id) % this.spots.length;
      while (used.has(i)) i = (i + 1) % this.spots.length;
      used.add(i);
      c.pos = this.spots[i];
    }
    const { position, color, size } = this.glow.geometry.attributes;
    const col = new THREE.Color();
    this.cards.forEach((c, i) => {
      const k = 1 + 0.36 / Math.hypot(c.pos.x, c.pos.z);
      position.setXYZ(i, c.pos.x * k, c.pos.y, c.pos.z * k);
      col.set(COLORS[c.color] || COLORS[0]).multiplyScalar(0.8);
      color.setXYZ(i, col.r, col.g, col.b);
      size.setX(i, 2.5);
    });
    for (const a of [position, color, size]) a.needsUpdate = true;
    this.glow.geometry.setDrawRange(0, this.cards.length);
    this.#layout(0);
  }
  #layout(t) {
    const n = this.meshes.map(() => 0);
    const col = new THREE.Color();
    for (const c of this.cards) {
      const k = this.meshes[c.type] ? c.type : 0;
      const m = this.meshes[k];
      const { x, y, z } = c.pos;
      this.o.position.set(x, y, z);
      this.o.rotation.set(0, Math.atan2(x, z) + Math.sin(t * 0.9 + x * 5) * 0.18, Math.sin(t * 1.3 + y * 4) * 0.05);
      this.o.scale.setScalar(c === this.picked ? 2 : 1.5);
      this.o.updateMatrix();
      m.setMatrixAt(n[k], this.o.matrix);
      m.setColorAt(n[k]++, col.set(COLORS[c.color] || COLORS[0]));
    }
    this.meshes.forEach((m, i) => {
      m.count = n[i];
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  }
  // hidden: ツリーを透かしているあいだは飾りもかくす(カメラが飾りの中に入るのを防ぐ)
  update(t, near, hidden) {
    this.glow.visible = !hidden;
    for (const m of this.meshes) m.visible = !hidden;
    this.glow.material.uniforms.t.value = t;
    if (near && this.cards.length) this.#layout(t);
  }
  // 画面座標(px)にいちばん近い、手前側のオーナメント
  pick(px, py, camera, w, h, reach = 42) {
    let best = null;
    let bd = reach;
    const v = new THREE.Vector3();
    for (const c of this.cards) {
      const out = (camera.position.x - c.pos.x) * c.pos.x + (camera.position.z - c.pos.z) * c.pos.z;
      if (out < 0) continue;
      v.copy(c.pos).project(camera);
      const d = Math.hypot((v.x * 0.5 + 0.5) * w - px, (0.5 - v.y * 0.5) * h - py);
      if (d < bd) [bd, best] = [d, c];
    }
    return best;
  }
}
