import * as THREE from '../vendor/three.min.js';
import { Batch, G, clamp, dotMaterial, seeded } from './util.js';
import { itemGeometry } from './items3d.js';
import { moodAt } from './mood.js';
import { SnowDay } from './snowday.js';
import { R_STALL, Signs, Stalls, slotAngle } from './stalls.js';
import { SIZE, TRUNK, Tree, dots, treeRadius } from './tree3d.js';
import { outdoor, setCover, snowyGround, weatherAt } from './weather.js';

// 広場は円形。中心にツリー、円周12等分の0番が入口、1番が掲示板、2〜11番が出店。
const R_WALK = 11.25;
export const SPAWN = { x: 0, z: 15.2 };

const at = (i, r) => {
  const a = slotAngle(i);
  return { x: Math.sin(a) * r, z: Math.cos(a) * r, a };
};

// ツリーがペンギンを隠さないためのカメラの決まり。
// ペンギンから yaw の向きへ下がったとき、ツリーにぶつかるまで何メートルあるか(ぶつからなければ99)
export function treeRoom(x, z, yaw) {
  const along = x * Math.sin(yaw) + z * Math.cos(yaw);
  const q = (3.2 * SIZE.sw) ** 2 - (x * x + z * z - along * along);
  return along >= 0 || q <= 0 ? 99 : Math.max(0, -along - Math.sqrt(q));
}
// カメラが葉や飾りの中に入りそうなら、外側へ押し出す
export function outOfTree(p) {
  const r = Math.hypot(p.x, p.z);
  const min = p.y > SIZE.h + 1.5 ? 0 : treeRadius(p.y) + 1.05;
  if (r >= min) return;
  const k = min / (r || 1);
  p.x = r ? p.x * k : min;
  p.z *= k;
}

const solids = [TRUNK]; // 歩けない円 {x,z,r}
let gateLimit = 15.8; // 入口の道で行ける外側の端
export const setGateLimit = (z) => (gateLimit = z);
export const GATE = { out: 15.8, inside: 13.1 }; // 着いた直後の端と、一度市場に入ってからの端(門の少し外)

// 歩いた先を、入れる場所まで押し戻す
export function walkable(x, z) {
  if (z > R_WALK - 0.4 && Math.abs(x) < 1.6) {
    x = clamp(x, -1.35, 1.35);
    z = Math.min(z, gateLimit);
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
  c.arc(0, 0, 1.2 * k, 0, 7, true); // 木が小さいうちは、根もとの近くまで歩ける
  c.fill();
  c.fillRect(-1.9 * k, 11 * k, 3.8 * k, 7 * k);
  for (let r = 1.1; r < 11.7; r += 0.42) {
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
    const r = rnd() < 0.7 ? 11.5 + rnd() * 0.9 : 0.9 + rnd() * 0.5;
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

export function buildWorld(sparks) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#26345f', 24, 62);
  const fogC = scene.fog.color.clone();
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
  const skyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
  scene.add(new THREE.Mesh(sky, skyMat));
  // オーロラ(その雰囲気の夜だけ、うっすら現れる)
  const aurora = new THREE.Mesh(new THREE.CylinderGeometry(78, 74, 44, 72, 1, true).translate(0, 32, 0), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, k: { value: 0 } },
    vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 q; uniform float t; uniform float k;
      void main(){ float a = q.x * 6.28318;
      float n = sin(a * 3.0 + t * 0.21) + sin(a * 7.0 - t * 0.17) * 0.6 + sin(a * 13.0 + t * 0.33) * 0.3;
      float edge = 0.3 + 0.1 * n; float v = q.y - edge;
      float glow = smoothstep(0.0, 0.05, v) * exp(-v * 4.2) * (0.35 + 0.65 * smoothstep(-0.9, 1.2, sin(a * 2.0 - t * 0.11) + n * 0.4));
      float rays = 0.72 + 0.28 * sin(a * 90.0 + n * 5.0 + t * 0.9);
      vec3 c = mix(vec3(0.16, 0.95, 0.55), vec3(0.55, 0.3, 0.95), clamp(v * 2.6, 0.0, 1.0));
      gl_FragColor = vec4(c * glow * rays * k * 0.75, 1.0); }`,
  }));
  scene.add(aurora);

  scene.add(new THREE.HemisphereLight('#a9bdf0', '#8d6a4a', 1.35));
  const moon = new THREE.DirectionalLight('#c6d6ff', 1.0);
  moon.position.set(-8, 14, 9);
  scene.add(moon);
  // いちばん近い店から差すあかり(1灯だけ動かして使い回す)
  const shopLight = new THREE.PointLight('#ffae5c', 16, 7, 1.5);
  scene.add(shopLight);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(44, 44).rotateX(-Math.PI / 2), snowyGround(new THREE.MeshBasicMaterial({ map: groundTexture() })));
  scene.add(ground);
  const far = new THREE.Mesh(new THREE.RingGeometry(21.5, 90, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8ea6d4' }));
  const farC = far.material.color.clone();
  far.position.y = -0.03;
  scene.add(far);

  const b = new Batch();
  const signs = new Signs();
  const stalls = new Stalls(scene, sparks, signs);
  const snowday = new SnowDay(scene, sparks, signs);
  solids.push(...snowday.solids);
  stalls.guest = () => (snowday.cart.on ? snowday.cart.keeper : null);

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
  for (const s of [0, 1]) scene.add(new THREE.Mesh(signs.plane(10, 3.56, 0.86).translate(0, 4.5, 0.06).rotateY(s * Math.PI).translate(0, 0, gate.z), signs.mat));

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
  scene.add(b.mesh(outdoor));

  // ツリーと電飾。線の先は、店と店のあいだのもみの木(店の正面に立ったとき、線が画面のまんなかを横切らないように)
  const tree = new Tree(scene, Array.from({ length: 12 }, (_, i) => {
    const p = at(i + 0.5, 12.6);
    return [p.x, 3.5, p.z];
  }));
  const glows = [];
  for (let i = 2; i < 12; i++) {
    const p = at(i, R_STALL - 0.4);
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
  const N = 2800;
  const seed = new Float32Array(N * 3).map(() => Math.random());
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(seed, 3));
  const snowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: { value: 0 }, c: { value: new THREE.Vector3() }, h: { value: 800 }, n: { value: 1 }, f: { value: 0 } },
    // n=ふだんの雪の量(雰囲気で変わる) f=雪の天気のとき1。粒が大きく、たくさんになる
    vertexShader: `uniform float t; uniform float h; uniform float n; uniform float f; uniform vec3 c; varying float a;
      void main(){ vec3 b = vec3(26.0, 13.0, 26.0); vec3 q = position * b;
      q.y -= t * (0.55 + fract(position.x * 17.0) * 0.7); q.x += sin(t * 0.6 + position.z * 40.0) * 0.6; q.z += cos(t * 0.5 + position.x * 40.0) * 0.5;
      q = mod(q - c, b) - b * 0.5 + c; q.y = max(q.y, 0.0);
      vec4 p = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * p; a = smoothstep(0.6, 2.5, -p.z);
      gl_PointSize = min(16.0, step(fract(position.x * 91.0), max(n * 0.13, f)) * (0.75 + n * 0.25 + f * 0.45) * (0.035 + fract(position.y * 31.0) * 0.045) * h * projectionMatrix[1][1] * 0.5 / max(0.1, -p.z)); }`,
    fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(0.95, 0.97, 1.0, a * 0.85 * smoothstep(1.0, 0.4, d)); }`,
  });
  const snow = new THREE.Points(snowGeo, snowMat);
  snow.frustumCulled = false;
  scene.add(snow);

  const brd = at(1, 10.6);
  const spots = [...stalls.spots, ...snowday.spots, { ...brd, r: 1.9, kind: 'board' }];
  const tint = new THREE.Color();
  const snowSky = new THREE.Color(1.5, 1.35, 1.3);
  const snowFog = new THREE.Color('#5a6899');
  const classic = new THREE.Color('#ffc98a');

  return {
    tree,
    stalls,
    snowday,
    scene,
    spots,
    boardAt: at(1, 12.5),
    redrawSigns: () => signs.draw(),
    nearest(x, z) {
      let best = null;
      let bd = 1;
      for (const s of spots) {
        if (s.off) continue; // 雪の日のものは、出ているときだけ
        const d = Math.hypot(s.x - x, s.z - z) / s.r;
        if (d < bd) [bd, best] = [d, s];
      }
      if (!best && Math.hypot(x, z) < TRUNK.r + 1.9) best = { kind: 'tree', x: 0, z: 0 };
      return best;
    },
    resize(h) {
      for (const m of [tree.mat, glowMat, snowMat]) m.uniforms.h.value = h;
    },
    // now=サーバーの時計。これでツリーと広場の雰囲気が決まる
    update(dt, t, camera, focus, now) {
      const m = moodAt(now);
      tree.update(dt, t, m);
      const k = m.k * m.k * (3 - 2 * m.k);
      const w = weatherAt(now);
      setCover(w.cover);
      snowday.update(dt, w);
      skyMat.color.lerpColors(m.a.skyC, m.b.skyC, k).lerp(snowSky, w.fall * 0.5);
      aurora.material.uniforms.t.value = t;
      aurora.material.uniforms.k.value = m.a.aurora + (m.b.aurora - m.a.aurora) * k;
      aurora.visible = aurora.material.uniforms.k.value > 0.004;
      // 地面と霧にも、ツリーの光の色をうっすら
      const c = tree.light.color;
      tint.setRGB(1 + (c.r / classic.r - 1) * 0.3, 1 + (c.g / classic.g - 1) * 0.3, 1 + (c.b / classic.b - 1) * 0.3);
      ground.material.color.copy(tint);
      far.material.color.copy(farC).multiply(tint).multiplyScalar(1 + w.cover * 0.25);
      scene.fog.color.copy(fogC).multiply(skyMat.color).lerp(snowFog, w.fall * 0.5);
      scene.fog.near = 24 - w.fall * 13;
      scene.fog.far = 62 - w.fall * 14;
      snowMat.uniforms.f.value = w.fall;
      snowMat.uniforms.t.value = t;
      snowMat.uniforms.n.value = m.a.snow + (m.b.snow - m.a.snow) * k;
      snowMat.uniforms.c.value.copy(camera.position);
      stalls.update(dt, focus);
      const a = Math.round(Math.atan2(focus.x, focus.z) / (Math.PI / 6));
      const p = at(a, 11.2);
      shopLight.position.lerp(new THREE.Vector3(p.x, 1.9, p.z), Math.min(1, dt * 5));
    },
  };
}
