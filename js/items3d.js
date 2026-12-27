import * as THREE from '../vendor/three.min.js';
import { ARMS, CLOTHES, CLOTHES_ON, SHOES } from './clothes.js';
import { MORE } from './goods3d.js';
import { Batch, G, glass, heartShape, paint, starShape, wideness } from './util.js';
import { WARES, WARES_ON } from './wares3d.js';
import { WARES4 } from './wares4.js';
import { WARES5, WARES5_ON } from './wares5.js';

const PI = Math.PI;
const WOOD = '#b98350';
const GOLD = '#f2bb3f';

const mugShape = (b, body, liquid) => {
  b.add(G.cyl(0.3, 0.27, 0.6, 18), body, 0, 0.3, 0);
  b.add(G.tor(0.17, 0.045, 7, 16), body, 0.33, 0.32, 0);
  b.add(G.cyl(0.27, 0.27, 0.02, 18), liquid, 0, 0.595, 0);
  b.add(G.tor(0.285, 0.022, 6, 20), '#fff6e6', 0, 0.6, 0, { r: [PI / 2, 0, 0] });
};
const cone = (b, a, c) => {
  b.add(G.cyl(0.3, 0.03, 0.62, 14), a, 0, 0.31, 0);
  b.add(G.tor(0.3, 0.025, 6, 18), c, 0, 0.61, 0, { r: [PI / 2, 0, 0] });
  for (let i = 0; i < 3; i++) b.add(G.cyl(0.105 + i * 0.085, 0.08 + i * 0.085, 0.05, 14), c, 0, 0.15 + i * 0.17, 0);
};
const candle = (b, x, y, z, h = 0.14) => {
  b.add(G.cyl(0.022, 0.022, h, 6), '#fff3da', x, y + h / 2, z);
  b.add(G.sph(0.028, 6, 5), '#ffc04a', x, y + h + 0.03, z, { k: 3, s: [1, 1.6, 1] });
};
const tinyTree = (b, x, y, z, s) => {
  for (let i = 0; i < 3; i++) b.add(G.cone(0.16 - i * 0.04, 0.16, 7), '#2f7d4f', x, y + (0.08 + i * 0.09) * s, z, { s });
};

// それぞれ自由な寸法で組み立て、最後に「最大辺=1・底が0」へそろえる。追加の雑貨は goods3d.js、入れかわりで出る店の物は wares3d.js と wares4.js、雪の日の物は wares5.js、着る物は clothes.js。
const BUILD = {
  ...MORE,
  ...WARES,
  ...WARES4,
  ...WARES5,
  ...CLOTHES,
  gluehwein(b) {
    mugShape(b, '#b3202c', '#5d0f1e');
    b.add(G.cyl(0.13, 0.13, 0.03, 14), '#ff9d2e', -0.08, 0.63, 0.05, { r: [0.5, 0, 0.3] });
    b.add(G.cyl(0.02, 0.02, 0.5, 6), '#8a4b22', 0.1, 0.72, -0.05, { r: [0.2, 0, -0.35] });
    b.add(G.ext(starShape(0.09, 0.04), 0.02), '#fff6e6', 0, 0.33, 0.29);
  },
  punsch(b) {
    mugShape(b, '#2b7a55', '#c4452b');
    b.add(G.sph(0.07, 8, 6), '#e23a3a', -0.08, 0.64, 0.06);
    b.add(G.sph(0.06, 8, 6), '#7b2a63', 0.1, 0.63, -0.03);
    b.add(G.ext(heartShape(0.17), 0.02), '#fff6e6', 0, 0.33, 0.29);
  },
  schoko(b) {
    mugShape(b, '#2f5fa5', '#5a3120');
    b.add(G.sph(0.2, 12, 8), '#fffaf0', 0, 0.64, 0, { s: [1.15, 0.6, 1.15] });
    b.add(G.sph(0.14, 10, 7), '#fffaf0', 0, 0.75, 0, { s: [1, 0.7, 1] });
    b.add(G.cone(0.08, 0.13, 8), '#fffaf0', 0, 0.87, 0);
    for (let i = 0; i < 6; i++) b.add(G.box(0.05, 0.02, 0.02), '#5a3120', Math.cos(i) * 0.13, 0.75 + (i % 2) * 0.05, Math.sin(i) * 0.13, { r: [i, i, 0] });
  },
  mug(b) {
    b.add(G.cyl(0.21, 0.19, 0.6, 16), '#24407c', -0.08, 0.45, 0);
    b.add(G.sph(0.2, 14, 9), '#24407c', 0.08, 0.17, 0, { s: [1.75, 0.8, 0.98] });
    b.add(G.cyl(0.19, 0.19, 0.02, 14), '#6b1424', -0.08, 0.745, 0);
    b.add(G.tor(0.21, 0.035, 6, 18), '#ffffff', -0.08, 0.72, 0, { r: [PI / 2, 0, 0] });
    b.add(G.tor(0.13, 0.035, 6, 14), '#24407c', -0.32, 0.45, 0);
    b.add(G.ext(starShape(0.1, 0.045), 0.02), GOLD, -0.08, 0.5, 0.2);
    b.add(G.box(0.62, 0.05, 0.36), '#ffffff', 0.08, 0.025, 0);
  },
  schmalz(b) {
    cone(b, '#fff4e2', '#c22a36');
    const p = [[0, 0.66, 0], [0.15, 0.64, 0.08], [-0.14, 0.65, 0.09], [0.02, 0.64, -0.16], [0.08, 0.77, 0.03], [-0.09, 0.76, -0.04], [0.17, 0.66, -0.1], [-0.18, 0.64, -0.08], [0.01, 0.65, 0.19]];
    p.forEach(([x, y, z], i) => {
      b.add(G.box(0.17, 0.11, 0.17), '#d9963f', x, y, z, { r: [i, i * 2, i * 0.7] });
      b.add(G.box(0.13, 0.03, 0.13), '#ffffff', x, y + 0.055, z, { r: [0, i * 2, 0] });
    });
  },
  mandel(b) {
    cone(b, '#d9b98a', '#8f1f2c');
    for (let i = 0; i < 16; i++) b.add(G.sph(0.075, 7, 5), i % 2 ? '#7a3c1c' : '#93502a', Math.cos(i * 2.4) * (0.06 + (i % 4) * 0.06), 0.64 + ((i * 7) % 5) * 0.03, Math.sin(i * 2.4) * (0.06 + (i % 4) * 0.06), { r: [i, i * 2, 0], s: [1.4, 0.8, 0.9] });
  },
  obst(b) {
    b.add(G.cyl(0.018, 0.018, 1.25, 6), '#e4c08a', 0, 0.55, 0);
    for (let i = 0; i < 3; i++) {
      const y = 0.3 + i * 0.3;
      b.add(G.sph(0.17, 12, 9), '#e0303c', 0, y, 0, { s: [1, 0.95, 1] });
      b.add(G.dome(0.18, 12, 6), '#4a2413', 0, y + 0.01, 0, { s: [1, 0.95, 1] });
      b.add(G.box(0.3, 0.02, 0.02), '#fff4e2', 0, y + 0.12, 0.08, { r: [0, 0.5, 0.2] });
    }
  },
  wurst(b) {
    b.add(G.sph(0.24, 14, 9), '#d79a4c', 0, 0.17, 0, { s: [1.35, 0.72, 0.95] });
    b.add(G.sph(0.2, 14, 9), '#f3d9a6', 0, 0.25, 0, { s: [1.38, 0.5, 0.85] });
    const c = new THREE.CatmullRomCurve3([[-0.62, 0.42, 0], [-0.3, 0.32, 0], [0, 0.3, 0], [0.3, 0.32, 0], [0.62, 0.42, 0]].map((p) => new THREE.Vector3(...p)));
    b.add(new THREE.TubeGeometry(c, 16, 0.095, 9), '#9c4a22');
    for (const x of [-0.62, 0.62]) b.add(G.sph(0.095, 9, 7), '#8a3f1c', x, 0.42, 0);
    for (let i = -4; i <= 4; i++) b.add(G.box(0.1, 0.025, 0.035), '#f6c631', i * 0.09, 0.4 + Math.abs(i) * 0.004, 0, { r: [0, i % 2 ? 0.8 : -0.8, 0] });
  },
  reibe(b) {
    b.add(G.cyl(0.5, 0.42, 0.05, 20), '#fffdf6', 0, 0.03, 0);
    for (const [x, y, z] of [[-0.14, 0.09, 0.05], [0.13, 0.12, -0.06], [-0.02, 0.18, -0.05]]) {
      b.add(G.cyl(0.25, 0.26, 0.06, 11), '#c67f2f', x, y, z, { r: [0.08, x * 9, 0.06] });
      b.add(G.cyl(0.18, 0.2, 0.065, 9), '#e0a549', x, y + 0.004, z, { r: [0.08, 1, 0.06] });
    }
    b.add(G.sph(0.14, 10, 7), '#f2dd8d', 0.24, 0.1, 0.24, { s: [1.2, 0.5, 1] });
  },
  pilz(b) {
    b.add(G.cyl(0.46, 0.32, 0.26, 18), '#2f3440', 0, 0.15, 0);
    b.add(G.cyl(0.42, 0.42, 0.03, 18), '#f4e6c4', 0, 0.27, 0);
    for (const s of [-1, 1]) b.add(G.box(0.22, 0.05, 0.1), '#2f3440', s * 0.54, 0.24, 0);
    for (const [x, z, k] of [[-0.18, 0.1, 1], [0.12, 0.16, 0.85], [0.03, -0.14, 1.1], [0.25, -0.06, 0.8], [-0.22, -0.15, 0.8]]) {
      b.add(G.cyl(0.05, 0.06, 0.13, 8), '#fbf1dc', x, 0.31, z, { s: k });
      b.add(G.dome(0.13, 11, 5), '#a8713f', x, 0.35, z, { s: k });
    }
    for (let i = 0; i < 9; i++) b.add(G.box(0.03, 0.02, 0.03), '#4c9a4a', Math.cos(i * 2) * 0.3, 0.295, Math.sin(i * 2) * 0.28);
  },
  herz(b) {
    b.add(G.ext(heartShape(1), 0.12), '#8a4a22', 0, 0.5, 0);
    for (let i = 0; i < 26; i++) {
      const p = heartShape(0.88).getSpacedPoints(26)[i];
      b.add(G.sph(0.036, 6, 5), i % 2 ? '#ffffff' : '#ff8fa8', p.x, p.y + 0.5, 0.065);
    }
    b.add(G.ext(starShape(0.17, 0.075), 0.03), '#ffe27a', 0, 0.55, 0.07);
    b.add(G.tor(0.17, 0.018, 5, 14, PI), '#c22a36', 0, 0.8, 0);
  },
  stollen(b) {
    b.add(G.box(1.2, 0.04, 0.6), WOOD, 0, 0.02, 0);
    b.add(G.sph(0.3, 16, 9), '#c98a45', -0.12, 0.13, 0, { s: [1.45, 0.75, 0.85] });
    b.add(G.sph(0.3, 16, 9), '#ffffff', -0.12, 0.17, 0, { s: [1.4, 0.72, 0.8] });
    b.add(G.cyl(0.21, 0.21, 0.07, 14), '#f0cf92', 0.42, 0.17, 0.02, { r: [0, 0.2, PI / 2 - 0.35], s: [0.75, 1, 1] });
    for (const [y, z] of [[0.14, 0.06], [0.22, -0.05], [0.12, -0.09], [0.24, 0.07]]) b.add(G.sph(0.028, 6, 5), y > 0.2 ? '#b3202c' : '#5b2b1a', 0.47, y, z);
  },
  brezel(b) {
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const t = (i / 60) * 2 - 1;
      const a = t * PI * 1.36;
      const r = 0.42 + 0.06 * Math.cos(a * 2);
      pts.push(new THREE.Vector3(Math.sin(a) * r * (Math.abs(t) > 0.72 ? 1 - (Math.abs(t) - 0.72) * 3.1 : 1), 0.45 - Math.cos(a) * 0.36 - (Math.abs(t) > 0.72 ? (Math.abs(t) - 0.72) * 1.5 : 0), 0.06 * Math.sin(a * 1.5)));
    }
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.075, 8), '#9a4d1c');
    for (let i = 4; i < 57; i += 4) b.add(G.box(0.03, 0.03, 0.03), '#ffffff', pts[i].x, pts[i].y, pts[i].z + 0.075, { r: [i, i, 0] });
  },
  stern(b) {
    [[0, 0.32, 0.06, 0.1], [-0.28, 0.24, -0.04, 0.5], [0.28, 0.24, -0.1, -0.3]].forEach(([x, y, z, r]) => {
      b.add(G.ext(starShape(0.32, 0.17), 0.08), '#9a5a2c', x, y, z, { r: [0, 0, r] });
      b.add(G.ext(starShape(0.27, 0.14), 0.02), '#ffffff', x, y, z + 0.05, { r: [0, 0, r] });
    });
  },
  kugel(b) {
    b.add(G.sph(0.42, 22, 16), '#c01f33', 0, 0.42, 0);
    b.add(G.tor(0.425, 0.022, 5, 28), GOLD, 0, 0.42, 0, { r: [PI / 2, 0, 0] });
    for (let i = 0; i < 10; i++) b.add(G.sph(0.035, 6, 5), '#fff0c0', Math.cos((i / 10) * PI * 2) * 0.4, 0.54, Math.sin((i / 10) * PI * 2) * 0.4);
    b.add(G.sph(0.09, 8, 6), '#ffd9dc', -0.17, 0.6, 0.31, { s: [1, 1.4, 0.4], k: 1.4 });
    b.add(G.cyl(0.09, 0.1, 0.1, 10), GOLD, 0, 0.86, 0);
    b.add(G.tor(0.06, 0.014, 5, 12), GOLD, 0, 0.95, 0);
  },
  stroh(b) {
    for (let i = 0; i < 6; i++) {
      b.add(G.box(0.05, 1, 0.03), i % 2 ? '#e9c465' : '#f5d98a', 0, 0.5, (i - 3) * 0.012, { r: [0, 0, (i * PI) / 6] });
      for (const s of [1, -1]) b.add(G.box(0.03, 0.2, 0.025), '#f5d98a', Math.sin(-(i * PI) / 6) * 0.4 * s, 0.5 + Math.cos((i * PI) / 6) * 0.4 * s, 0.02, { r: [0, 0, (i * PI) / 6 + 0.5] });
    }
    b.add(G.tor(0.12, 0.022, 5, 16), '#b3202c', 0, 0.5, 0.05);
    b.add(G.sph(0.05, 7, 6), '#b3202c', 0, 0.5, 0.06);
  },
  dome(b, g) {
    b.add(G.cyl(0.36, 0.42, 0.18, 20), '#7a3a22', 0, 0.09, 0);
    b.add(G.tor(0.37, 0.025, 5, 22), GOLD, 0, 0.18, 0, { r: [PI / 2, 0, 0] });
    b.add(G.dome(0.33, 16, 5), '#ffffff', 0, 0.2, 0, { s: [1, 0.35, 1] });
    tinyTree(b, -0.1, 0.27, 0, 1.15);
    b.add(G.box(0.15, 0.13, 0.13), '#d9593f', 0.13, 0.36, 0.05);
    b.add(G.cone(0.13, 0.1, 4), '#ffffff', 0.13, 0.47, 0.05, { r: [0, PI / 4, 0] });
    for (let i = 0; i < 12; i++) b.add(G.sph(0.013, 5, 4), '#ffffff', Math.cos(i * 2.4) * 0.24, 0.42 + (i % 6) * 0.06, Math.sin(i * 2.4) * 0.22, { k: 1.5 });
    g.sphere = [0.39, 0.52];
  },
  adstern(b) {
    const v = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const N = 22;
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N;
      const a = i * 2.39996;
      v.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, v));
      b.add(G.cone(0.13, 0.42, 4), i % 3 ? '#ffd15c' : '#f2603a', v.x * 0.32, 0.5 + v.y * 0.32, v.z * 0.32, { r: [e.x, e.y, e.z], k: 2.2 });
    }
    b.add(G.sph(0.18, 10, 8), '#ffd15c', 0, 0.5, 0, { k: 2.4 });
  },
  nuss(b) {
    b.add(G.box(0.44, 0.08, 0.34), '#3c6b3f', 0, 0.04, 0);
    for (const s of [-1, 1]) {
      b.add(G.cyl(0.075, 0.075, 0.3, 10), '#1c1d24', s * 0.1, 0.22, 0);
      b.add(G.cyl(0.06, 0.06, 0.36, 8), '#b3202c', s * 0.26, 0.6, 0);
      b.add(G.sph(0.06, 8, 6), '#f3cfa4', s * 0.26, 0.4, 0);
      b.add(G.sph(0.08, 8, 6), GOLD, s * 0.23, 0.78, 0, { s: [1.1, 0.5, 1] });
      b.add(G.sph(0.022, 6, 5), '#1c1d24', s * 0.065, 1.0, 0.145);
    }
    b.add(G.cyl(0.19, 0.17, 0.44, 14), '#b3202c', 0, 0.58, 0);
    b.add(G.cyl(0.185, 0.185, 0.05, 14), '#1c1d24', 0, 0.42, 0);
    for (const y of [0.52, 0.62, 0.72]) b.add(G.sph(0.022, 6, 5), GOLD, 0, y, 0.19);
    b.add(G.cyl(0.155, 0.155, 0.24, 14), '#f3cfa4', 0, 0.94, 0);
    b.add(G.box(0.15, 0.06, 0.04), '#ffffff', 0, 0.9, 0.145);
    b.add(G.sph(0.12, 9, 7), '#ffffff', 0, 0.82, 0.1, { s: [1, 0.9, 0.6] });
    b.add(G.cone(0.03, 0.08, 6), '#e39a6c', 0, 0.96, 0.18, { r: [PI / 2, 0, 0] });
    b.add(G.cyl(0.18, 0.165, 0.26, 14), '#1c1d24', 0, 1.19, 0);
    b.add(G.cyl(0.175, 0.175, 0.04, 14), GOLD, 0, 1.08, 0);
    b.add(G.sph(0.05, 7, 6), GOLD, 0, 1.2, 0.17);
  },
  raeucher(b) {
    b.add(G.cyl(0.32, 0.34, 0.08, 16), WOOD, 0, 0.04, 0);
    b.add(G.cyl(0.13, 0.26, 0.5, 14), '#2f6b47', 0, 0.33, 0);
    b.add(G.sph(0.17, 13, 9), '#f0c89a', 0, 0.7, 0);
    b.add(G.cyl(0.24, 0.24, 0.03, 16), '#6b3a1f', 0, 0.79, 0);
    b.add(G.cone(0.15, 0.26, 12), '#6b3a1f', 0, 0.92, 0);
    b.add(G.sph(0.1, 9, 7), '#ffffff', 0, 0.62, 0.11, { s: [1.1, 0.8, 0.6] });
    b.add(G.sph(0.024, 6, 5), '#40210f', 0, 0.68, 0.17, { k: 0.6 });
    for (const s of [-1, 1]) {
      b.add(G.sph(0.018, 6, 5), '#1c1d24', s * 0.06, 0.74, 0.15);
      b.add(G.cyl(0.045, 0.05, 0.28, 8), '#2f6b47', s * 0.2, 0.42, 0.06, { r: [-0.5, 0, s * 0.35] });
    }
    b.add(G.cyl(0.015, 0.015, 0.24, 6), '#6b3a1f', 0.12, 0.56, 0.24, { r: [0.9, 0, 0] });
    b.add(G.cyl(0.045, 0.035, 0.08, 8), '#6b3a1f', 0.12, 0.52, 0.34);
    for (const [y, r] of [[0.66, 0.05], [0.77, 0.065], [0.9, 0.08]]) b.add(G.sph(r, 7, 6), '#e8edf5', 0.13 + (y - 0.6) * 0.3, y, 0.34);
  },
  pyramide(b) {
    b.add(G.cyl(0.46, 0.48, 0.07, 8), WOOD, 0, 0.035, 0);
    b.add(G.cyl(0.025, 0.025, 1.0, 6), '#7a4a26', 0, 0.55, 0);
    [[0.38, 0.12], [0.29, 0.43], [0.2, 0.71]].forEach(([r, y], t) => {
      b.add(G.cyl(r, r, 0.035, 14), t % 2 ? '#c89058' : '#d9a566', 0, y, 0);
      for (let i = 0; i < 4 - t; i++) {
        const a = (i / (4 - t)) * PI * 2 + t;
        const [x, z] = [Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62];
        b.add(G.cone(0.05, 0.13, 7), ['#b3202c', '#2f6b47', '#24407c'][(i + t) % 3], x, y + 0.08, z);
        b.add(G.sph(0.035, 7, 5), '#f3cfa4', x, y + 0.16, z);
      }
    });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + 0.78;
      b.add(G.cyl(0.016, 0.016, 0.66, 5), '#7a4a26', Math.cos(a) * 0.42, 0.4, Math.sin(a) * 0.42, { r: [Math.sin(a) * -0.35, 0, Math.cos(a) * 0.35] });
      candle(b, Math.cos(a) * 0.46, 0.07, Math.sin(a) * 0.46, 0.11);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2;
      b.add(G.box(0.4, 0.012, 0.11), '#e9c08a', Math.cos(a) * 0.25, 1.05, Math.sin(a) * 0.25, { r: [0.45, -a, 0] });
    }
    b.add(G.sph(0.05, 8, 6), '#b3202c', 0, 1.08, 0);
  },
  bogen(b) {
    b.add(G.box(1.24, 0.08, 0.2), WOOD, 0, 0.04, 0);
    b.add(G.tor(0.58, 0.04, 6, 26, PI), '#a06a38', 0, 0.08, 0);
    for (let i = 0; i < 7; i++) {
      const a = PI * (0.07 + (i / 6) * 0.86);
      candle(b, Math.cos(a) * 0.58, 0.1 + Math.sin(a) * 0.58, 0, 0.13);
    }
    b.add(G.box(0.2, 0.18, 0.04), '#6b3a1f', 0, 0.17, 0);
    b.add(G.cone(0.16, 0.16, 4), '#6b3a1f', 0, 0.34, 0, { r: [0, PI / 4, 0], s: [1, 1, 0.25] });
    b.add(G.box(0.06, 0.08, 0.05), '#ffc04a', 0, 0.17, 0, { k: 2.4 });
    for (const [x, s] of [[-0.32, 1.15], [0.32, 1.15], [-0.2, 0.75], [0.2, 0.75]]) tinyTree(b, x, 0.08, 0, s);
  },
  teddy(b) {
    const c = '#a9703a';
    b.add(G.sph(0.27, 14, 10), c, 0, 0.29, 0, { s: [1, 1.02, 0.9] });
    b.add(G.sph(0.17, 12, 8), '#e4bd86', 0, 0.28, 0.12, { s: [1, 1.05, 0.8] });
    b.add(G.sph(0.24, 14, 10), c, 0, 0.7, 0.02);
    b.add(G.sph(0.11, 10, 7), '#e4bd86', 0, 0.65, 0.21);
    b.add(G.sph(0.035, 7, 6), '#2a1710', 0, 0.69, 0.31);
    for (const s of [-1, 1]) {
      b.add(G.sph(0.095, 10, 7), c, s * 0.18, 0.89, 0);
      b.add(G.sph(0.055, 8, 6), '#e4bd86', s * 0.18, 0.89, 0.055);
      b.add(G.sph(0.03, 7, 6), '#16110f', s * 0.09, 0.75, 0.22);
      b.add(G.sph(0.1, 10, 7), c, s * 0.28, 0.4, 0.09, { s: [1, 1.5, 1], r: [0, 0, s * 0.6] });
      b.add(G.sph(0.12, 10, 7), c, s * 0.18, 0.09, 0.2, { s: [0.95, 0.9, 1.35] });
      b.add(G.sph(0.07, 8, 6), '#e4bd86', s * 0.18, 0.09, 0.33, { s: [1, 1, 0.4] });
    }
    b.add(G.tor(0.17, 0.045, 7, 18), '#b3202c', 0, 0.51, 0.02, { r: [PI / 2, 0, 0] });
    b.add(G.box(0.09, 0.22, 0.04), '#b3202c', 0.08, 0.42, 0.24, { r: [-0.1, 0, 0.15] });
  },
  rentier(b) {
    const c = '#c08a52';
    b.add(G.cyl(0.13, 0.13, 0.55, 12), c, 0, 0.5, 0, { r: [0, 0, PI / 2] });
    for (const [x, z] of [[-0.2, -0.08], [-0.2, 0.08], [0.2, -0.08], [0.2, 0.08]]) b.add(G.cyl(0.03, 0.025, 0.42, 7), '#8f5f33', x, 0.21, z);
    b.add(G.cyl(0.06, 0.08, 0.34, 9), c, 0.31, 0.71, 0, { r: [0, 0, -0.45] });
    b.add(G.sph(0.12, 11, 8), c, 0.42, 0.89, 0, { s: [1.35, 0.9, 0.9] });
    b.add(G.sph(0.045, 8, 6), '#e02b32', 0.58, 0.89, 0, { k: 1.5 });
    b.add(G.sph(0.05, 7, 5), '#fff4e2', -0.3, 0.6, 0);
    b.add(G.tor(0.09, 0.03, 6, 14), '#b3202c', 0.28, 0.67, 0, { r: [0, PI / 2 - 0.2, 0.3] });
    for (const s of [-1, 1]) {
      b.add(G.sph(0.018, 6, 5), '#1c1d24', 0.48, 0.94, s * 0.085);
      b.add(G.cyl(0.018, 0.022, 0.36, 5), '#7a4a26', 0.35, 1.13, s * 0.13, { r: [s * 0.45, 0, 0.2] });
      b.add(G.cyl(0.013, 0.016, 0.2, 5), '#7a4a26', 0.41, 1.17, s * 0.17, { r: [s * 0.2, 0, -0.8] });
      b.add(G.cyl(0.013, 0.016, 0.18, 5), '#7a4a26', 0.25, 1.22, s * 0.2, { r: [s * 0.9, 0, 0.8] });
    }
  },
  goldp(b) {
    b.add(G.cyl(0.3, 0.34, 0.1, 18), '#6b1f2a', 0, 0.05, 0);
    b.add(G.sph(0.25, 16, 12), '#f0b429', 0, 0.38, 0, { s: [1, 1.2, 0.95] });
    b.add(G.sph(0.19, 14, 10), '#ffdf85', 0, 0.36, 0.08, { s: [0.95, 1.15, 0.95] });
    b.add(G.sph(0.19, 14, 10), '#f0b429', 0, 0.76, 0);
    b.add(G.cone(0.05, 0.14, 8), '#ff8f1f', 0, 0.74, 0.23, { r: [PI / 2, 0, 0] });
    for (const s of [-1, 1]) {
      b.add(G.sph(0.028, 7, 6), '#3a2208', s * 0.08, 0.81, 0.165);
      b.add(G.sph(0.09, 8, 6), '#d99a1a', s * 0.26, 0.42, 0, { s: [0.4, 2.1, 0.9], r: [0, 0, s * 0.3] });
      b.add(G.sph(0.08, 8, 6), '#ff8f1f', s * 0.1, 0.12, 0.14, { s: [1, 0.4, 1.4] });
    }
    for (let i = 0; i < 5; i++) b.add(G.cone(0.035, 0.12, 5), '#fff0b8', Math.cos((i / 5) * PI * 2) * 0.09, 0.98, Math.sin((i / 5) * PI * 2) * 0.09, { k: 1.4 });
    b.add(G.tor(0.1, 0.025, 5, 14), '#fff0b8', 0, 0.93, 0, { r: [PI / 2, 0, 0] });
  },
  lok(b) {
    b.add(G.box(1.05, 0.09, 0.36), '#2b2e38', 0, 0.2, 0);
    b.add(G.cyl(0.18, 0.18, 0.6, 16), '#b3202c', 0.17, 0.44, 0, { r: [0, 0, PI / 2] });
    b.add(G.cyl(0.185, 0.185, 0.05, 16), GOLD, 0.45, 0.44, 0, { r: [0, 0, PI / 2] });
    b.add(G.box(0.36, 0.5, 0.38), '#2f6b47', -0.32, 0.49, 0);
    b.add(G.box(0.46, 0.05, 0.46), '#1f4a31', -0.32, 0.76, 0);
    b.add(G.box(0.2, 0.18, 0.39), '#ffd98a', -0.32, 0.58, 0, { k: 1.5 });
    b.add(G.cyl(0.075, 0.05, 0.22, 10), '#2b2e38', 0.33, 0.7, 0);
    b.add(G.sph(0.06, 8, 6), GOLD, 0.08, 0.63, 0);
    for (const [x, y, r] of [[0.3, 0.9, 0.08], [0.21, 1.02, 0.1], [0.08, 1.12, 0.12]]) b.add(G.sph(r, 8, 6), '#ffffff', x, y, 0);
    for (const z of [-0.2, 0.2]) for (const [x, r] of [[-0.33, 0.14], [0.05, 0.11], [0.34, 0.11]]) {
      b.add(G.cyl(r, r, 0.05, 14), '#c9973f', x, r, z, { r: [PI / 2, 0, 0] });
      b.add(G.cyl(r * 0.4, r * 0.4, 0.06, 8), '#b3202c', x, r, z, { r: [PI / 2, 0, 0] });
    }
  },
  glocke(b) {
    b.add(G.lathe([[0, 0.72], [0.12, 0.71], [0.19, 0.62], [0.22, 0.42], [0.27, 0.22], [0.38, 0.1], [0.4, 0.05], [0.35, 0.05]], 20), GOLD);
    b.add(G.tor(0.385, 0.025, 5, 24), '#ffe08a', 0, 0.07, 0, { r: [PI / 2, 0, 0] });
    b.add(G.sph(0.08, 8, 6), '#b07c18', 0, 0.05, 0);
    for (const s of [-1, 1]) {
      b.add(G.sph(0.13, 10, 7), '#c22a36', s * 0.15, 0.82, 0, { s: [1.2, 0.8, 0.5], r: [0, 0, s * 0.4] });
      b.add(G.box(0.08, 0.26, 0.03), '#c22a36', s * 0.08, 0.66, 0.16, { r: [-0.15, 0, s * 0.35] });
    }
    b.add(G.sph(0.06, 8, 6), '#8f1526', 0, 0.81, 0.04);
  },
};

// 身につける物は「背の高さ1のペンギン」の座標で直接つくる。
const WEAR = {
  ...WARES_ON,
  ...CLOTHES_ON,
  ...WARES5_ON,
  muetze(b) {
    b.add(G.tor(0.19, 0.048, 8, 20), '#ffffff', 0, 0.925, -0.01, { r: [PI / 2 - 0.12, 0, 0] });
    b.add(G.cone(0.19, 0.24, 14), '#c0202f', 0, 1.04, -0.025, { r: [-0.18, 0, 0] });
    b.add(G.cone(0.09, 0.2, 10), '#c0202f', 0.06, 1.13, -0.07, { r: [-0.4, 0, -1.0] });
    b.add(G.sph(0.058, 10, 8), '#ffffff', 0.155, 1.15, -0.09);
  },
  ohren(b) {
    b.add(G.tor(0.262, 0.017, 6, 20, PI), '#e8edf5', 0, 0.8, -0.03, { s: [1, 0.86, 1] });
    for (const s of [-1, 1]) {
      b.add(G.sph(0.085, 12, 9), '#ff8fa8', s * 0.262, 0.795, -0.03, { s: [0.62, 1, 1] });
      b.add(G.sph(0.05, 9, 7), '#ffe1e8', s * 0.3, 0.795, -0.03, { s: [0.5, 1, 1] });
    }
  },
  schal(b) {
    b.add(G.tor(0.255, 0.052, 8, 24), '#c0202f', 0, 0.64, 0, { r: [PI / 2, 0, 0], s: [1.05, 1.05, 1] });
    b.add(G.box(0.12, 0.3, 0.045), '#c0202f', 0.15, 0.49, 0.29, { r: [-0.16, 0.4, 0.1] });
    for (const y of [0.4, 0.46]) b.add(G.box(0.124, 0.025, 0.05), '#fff4e2', 0.155, y, 0.31 + (0.46 - y) * 0.1, { r: [-0.16, 0.4, 0.1] });
    for (let i = 0; i < 4; i++) b.add(G.box(0.014, 0.05, 0.02), '#fff4e2', 0.118 + i * 0.03, 0.325, 0.33 - i * 0.012);
  },
  herz(b) {
    b.add(G.tor(0.258, 0.012, 5, 24), '#c22a36', 0, 0.615, 0.02, { r: [PI / 2 + 0.22, 0, 0], s: [1.06, 1.12, 1] });
    b.at(0, 0.32, 0.36, 0, 0.27);
    BUILD.herz(b);
    b.at();
  },
};

const cache = new Map();
function parts(id) {
  if (!cache.has(id)) cache.set(id, make(id));
  return cache.get(id);
}
function make(id) {
  const b = new Batch();
  const extra = {};
  (BUILD[id] || WEAR[id])(b, extra);
  const geo = b.geometry();
  const ball = extra.sphere && G.sph(extra.sphere[0], 18, 14).translate(0, extra.sphere[1], 0);
  geo.computeBoundingBox();
  if (ball) geo.boundingBox.union(new THREE.Box3().setFromBufferAttribute(ball.attributes.position));
  const { min, max } = geo.boundingBox;
  const s = 1 / Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
  const h = (max.y - min.y) * s; // このあと min と max は書きかわるので、先に測る
  const move = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2));
  geo.applyMatrix4(move);
  geo.computeBoundingSphere();
  const out = { geo, h };
  if (ball) out.glass = ball.applyMatrix4(move);
  return out;
}

// 手に持つ・頭上に掲げる・店に並べる用。size=最大辺の長さ
export const itemModel = (id, size = 1) => modelOf(parts(id), size);
function modelOf(p, size) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(p.geo, paint));
  if (p.glass) g.add(new THREE.Mesh(p.glass, glass));
  g.scale.setScalar(size);
  g.userData.s = size;
  return g;
}
export const itemGeometry = (id) => parts(id).geo;
export const itemParts = parts; // { geo, h: 高さ, glass: ガラスの部分(あれば) }

// 着ている物を1つの形にまとめる(描画回数を増やさないため)。eq は { h, g, n, b, p }、w は胴の太さ。
// 戻り値: { body: 体につける形, top: いちばん高いところ, arms: [左右のそで] }。何も着ていなければ空
export function outfit(eq, w = 1) {
  const b = new Batch();
  const put = (id, k = 1) => {
    if (!id) return;
    const from = b.pos.length;
    WEAR[id](b);
    if (k !== 1) for (let i = from; i < b.pos.length; i += 3) {
      b.pos[i] *= k;
      b.pos[i + 2] *= k;
    }
  };
  put(eq.p);
  put(eq.b);
  for (let i = 0; i < b.pos.length; i += 3) {
    const k = wideness(b.pos[i + 1], w);
    b.pos[i] *= k;
    b.pos[i + 2] *= k;
  }
  put(eq.n, eq.b ? 1.08 : 1); // 上着の上から巻く
  put(eq.g);
  put(eq.h);
  const out = { top: 1 };
  if (b.pos.length) {
    for (let i = 1; i < b.pos.length; i += 3) out.top = Math.max(out.top, b.pos[i]);
    out.body = new THREE.Mesh(b.geometry(), paint);
  }
  if (ARMS[eq.b]) {
    const arm = new Batch();
    ARMS[eq.b](arm);
    const geo = arm.geometry();
    out.arms = [new THREE.Mesh(geo, paint), new THREE.Mesh(geo, paint)];
  }
  return out;
}
const shoes = new Map();
export function shoeGeometry(id) {
  if (!shoes.has(id)) {
    const b = new Batch();
    SHOES[id](b);
    shoes.set(id, b.geometry());
  }
  return shoes.get(id);
}

// 図鑑やお店の画面に使う絵は、同じ3Dモデルを撮影して作る(撮影用の描画領域は使い終えたら捨てる)。
// 種類が多いので、画面が止まらないよう少しずつ撮る。戻り値の表は、撮れた分から埋まっていく。
export function makeIcons(ids, px = 176) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(px, px, false);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9b8a4', 2.1));
  const key = new THREE.DirectionalLight('#fff1da', 2.4);
  key.position.set(-1.5, 2.5, 2.5);
  scene.add(key);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 10);
  cam.position.set(0.75, 1.15, 2.5);
  cam.lookAt(0, 0.44, 0);
  const out = {};
  const rest = [...ids];
  const step = () => {
    const until = performance.now() + 12;
    while (rest.length && performance.now() < until) {
      const id = rest.shift();
      // 種類が多いので、まだ使っていない物の形は、撮ったらすぐ捨てる
      const kept = cache.get(id);
      const p = kept || make(id);
      const m = modelOf(p, 0.98);
      m.position.y = 0.46 - p.h * 0.49;
      scene.add(m);
      r.render(scene, cam);
      out[id] = r.domElement.toDataURL('image/png');
      scene.remove(m);
      if (!kept) {
        p.geo.dispose();
        p.glass?.dispose();
      }
    }
    if (rest.length) return setTimeout(step, 8);
    r.dispose();
    r.forceContextLoss();
  };
  step();
  return out;
}
