import * as THREE from '../vendor/three.min.js';

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const angleDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

// 長い名前を2行に分ける。空白があればまんなかに近いところで、なければ文字数の半分で
export function twoLines(text) {
  const c = [...text];
  const mid = c.length / 2;
  let at = -1;
  c.forEach((x, i) => {
    if (/\s/.test(x) && (at < 0 || Math.abs(i - mid) < Math.abs(at - mid))) at = i;
  });
  if (at >= 3 && at <= c.length - 4) return [c.slice(0, at).join(''), c.slice(at + 1).join('')];
  return [c.slice(0, Math.ceil(mid)).join(''), c.slice(Math.ceil(mid)).join('')];
}

// 体は全種共通のシルエット(背の高さ=1)。種類ごとの違いは模様・くちばし・目・飾り羽・横幅で出す。
const PROFILE = [
  [0.04, 0.17], [0.08, 0.25], [0.2, 0.325], [0.33, 0.342], [0.47, 0.315], [0.59, 0.265], [0.66, 0.25],
  [0.76, 0.258], [0.86, 0.232], [0.94, 0.16], [0.98, 0.09], [1, 0],
];
export function bodyRadius(y) {
  if (y <= PROFILE[0][0]) return PROFILE[0][1];
  for (let i = 1; i < PROFILE.length; i++) {
    const [y1, r1] = PROFILE[i];
    if (y <= y1) {
      const [y0, r0] = PROFILE[i - 1];
      const t = (y - y0) / (y1 - y0);
      if (i === PROFILE.length - 1) return r0 * Math.sqrt(1 - t * t);
      const m0 = i > 1 ? (r1 - PROFILE[i - 2][1]) / (y1 - PROFILE[i - 2][0]) : (r1 - r0) / (y1 - y0);
      const m1 = (PROFILE[i + 1][1] - r0) / (PROFILE[i + 1][0] - y0);
      const h = y1 - y0;
      return (2 * t ** 3 - 3 * t ** 2 + 1) * r0 + (t ** 3 - 2 * t ** 2 + t) * h * m0 + (-2 * t ** 3 + 3 * t ** 2) * r1 + (t ** 3 - t ** 2) * h * m1;
    }
  }
  return 0;
}

// 横幅の個性は胴まわりだけにかける。頭の大きさと背の高さは全種そろう。
export const wideness = (y, w) => 1 + (w - 1) * clamp((0.7 - y) / 0.2, 0, 1);

// 形の短縮名
export const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  cyl: (r1, r2, h, s = 12) => new THREE.CylinderGeometry(r1, r2, h, s),
  cone: (r, h, s = 10) => new THREE.ConeGeometry(r, h, s),
  sph: (r, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h),
  dome: (r, w = 12, h = 6) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, Math.PI / 2),
  tor: (R, r, a = 8, b = 18, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, a, b, arc),
  lathe: (pts, s = 14) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), s),
  ext: (shape, d) => new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -d / 2),
};

export function starShape(R, r, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / n;
    const q = i % 2 ? r : R;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  return s;
}
export function heartShape(k = 1) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5 * k);
  s.bezierCurveTo(-0.75 * k, 0.05 * k, -0.5 * k, 0.6 * k, 0, 0.25 * k);
  s.bezierCurveTo(0.5 * k, 0.6 * k, 0.75 * k, 0.05 * k, 0, -0.5 * k);
  return s;
}

const _local = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _c = new THREE.Color();

// たくさんの部品を頂点カラー付きの1メッシュにまとめる(描画回数を減らすため)。
export class Batch {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.base = new THREE.Matrix4();
  }
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) {
    this.base.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));
    return this;
  }
  // o: { r:[x,y,z] 回転, s:数値か[x,y,z] 拡大, k:明るさ(1より大きいと光って見える) }
  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    const s = o.s === undefined ? [1, 1, 1] : Array.isArray(o.s) ? o.s : [o.s, o.s, o.s];
    const r = o.r || [0, 0, 0];
    _local.compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(r[0], r[1], r[2])), new THREE.Vector3(s[0], s[1], s[2]));
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(_local.premultiply(this.base));
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i++) {
      this.pos.push(p[i]);
      this.nor.push(n[i]);
    }
    if (geo.attributes.color && color === null) {
      const c = g.attributes.color.array;
      for (let i = 0; i < c.length; i++) this.col.push(c[i]);
    } else {
      _c.set(color).multiplyScalar(o.k || 1);
      for (let i = 0; i < p.length; i += 3) this.col.push(_c.r, _c.g, _c.b);
    }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
  mesh(mat = paint) {
    return new THREE.Mesh(this.geometry(), mat);
  }
}
export const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
export const glass = new THREE.MeshLambertMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.24, depthWrite: false });

// 光の粒。コイン・魔法の筆・花火などで共用。
export class Sparks {
  constructor(n = 700) {
    this.n = n;
    this.i = 0;
    this.v = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    this.max = new Float32Array(n).fill(1);
    this.grav = new Float32Array(n);
    this.size0 = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
    this.points = new THREE.Points(g, dotMaterial());
    this.points.frustumCulled = false;
  }
  emit(x, y, z, { n = 10, color = '#ffd97a', speed = 1, up = 0.6, life = 0.9, size = 0.12, gravity = 1.2, spread = 0.05 } = {}) {
    const { position, color: col, size: sz } = this.points.geometry.attributes;
    _c.set(color);
    for (let k = 0; k < n; k++) {
      const i = this.i;
      this.i = (i + 1) % this.n;
      const a = Math.random() * Math.PI * 2;
      const b = Math.acos(2 * Math.random() - 1);
      const q = speed * (0.4 + Math.random() * 0.6);
      position.setXYZ(i, x + (Math.random() - 0.5) * spread, y + (Math.random() - 0.5) * spread, z + (Math.random() - 0.5) * spread);
      this.v[i * 3] = Math.sin(b) * Math.cos(a) * q;
      this.v[i * 3 + 1] = Math.cos(b) * q + up;
      this.v[i * 3 + 2] = Math.sin(b) * Math.sin(a) * q;
      this.life[i] = this.max[i] = life * (0.6 + Math.random() * 0.4);
      this.grav[i] = gravity;
      this.size0[i] = size * (0.6 + Math.random() * 0.8);
      col.setXYZ(i, _c.r, _c.g, _c.b);
      sz.setX(i, this.size0[i]);
    }
    col.needsUpdate = true;
  }
  update(dt) {
    const { position, size } = this.points.geometry.attributes;
    let alive = false;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      alive = true;
      this.life[i] -= dt;
      this.v[i * 3 + 1] -= this.grav[i] * dt;
      position.array[i * 3] += this.v[i * 3] * dt;
      position.array[i * 3 + 1] += this.v[i * 3 + 1] * dt;
      position.array[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      size.array[i] = this.life[i] > 0 ? this.size0[i] * Math.sqrt(this.life[i] / this.max[i]) : 0;
    }
    this.points.visible = alive;
    if (alive) position.needsUpdate = size.needsUpdate = true;
  }
}

// 丸くぼけた光の点(加算合成)。twinkle=true なら点ごとにまたたく。
export function dotMaterial({ twinkle = false } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, h: { value: 800 } },
    vertexShader: `attribute float size; attribute vec3 color; varying vec3 c; uniform float t; uniform float h;
      void main(){ c = color${twinkle ? ' * (0.62 + 0.38 * sin(t * 2.2 + position.x * 7.0 + position.y * 11.0 + position.z * 5.0))' : ''};
      vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p;
      c *= smoothstep(0.7, 2.6, -p.z); // 目の前に来た光は、まぶしくならないように消す
      gl_PointSize = size * h * projectionMatrix[1][1] * 0.5 / max(0.1, -p.z); }`,
    fragmentShader: `varying vec3 c; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
      float a = pow(1.0 - d, 2.2) + smoothstep(0.32, 0.12, d) * 0.7; gl_FragColor = vec4(c * a, a); }`,
  });
}

export function dispose(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material && o.material !== paint && o.material !== glass) {
      if (o.material.map) o.material.map.dispose();
      o.material.dispose();
    }
  });
}
