import { G, heartShape, starShape } from './util.js';
import { bow, flame, tube } from './wares3d.js';

// 雪の日だけの品物と、記念の品の3Dモデル。items3d.js の BUILD と WEAR に合流する。
const PI = Math.PI;
const SNOW = '#f4f8ff';
const ICE = '#a9dcff';
const GOLD = '#f2bb3f';
const RED = '#c22a36';
const INK = '#1c1d24';
const CARROT = '#ff8f2e';
const flat = { r: [PI / 2, 0, 0] };

// 六つの枝の雪の結晶。s=半径
export function crystal(b, x, y, z, s, c, k = 1.2) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    const [dx, dy] = [Math.sin(a), Math.cos(a)];
    b.add(G.box(0.1 * s, s, 0.09 * s), c, x + dx * s * 0.5, y + dy * s * 0.5, z, { r: [0, 0, -a], k });
    for (const q of [-1, 1]) b.add(G.box(0.08 * s, 0.34 * s, 0.08 * s), c, x + dx * s * 0.62 + q * dy * s * 0.12, y + dy * s * 0.62 - q * dx * s * 0.12, z, { r: [0, 0, -a - q * 0.95], k });
  }
  b.add(G.sph(0.13 * s, 8, 6), c, x, y, z, { k });
}
const face = (b, y, z, r) => {
  for (const s of [-1, 1]) b.add(G.sph(r * 0.11, 7, 6), INK, s * r * 0.36, y + r * 0.2, z + r * 0.88);
  b.add(G.cone(r * 0.14, r * 0.75, 8), CARROT, 0, y, z + r * 1.25, flat);
};
const bucket = (b, y, r, h, c) => {
  b.add(G.cyl(r * 0.78, r, h, 20), c, 0, y + h / 2, 0);
  b.add(G.tor(r, r * 0.09, 6, 24), '#e9eef5', 0, y + 0.004, 0, flat);
  b.add(G.tor(r * 0.9, r * 0.05, 6, 24), '#e9eef5', 0, y + h * 0.5, 0, flat);
  b.add(G.cyl(r * 0.6, r * 0.6, 0.006, 20), '#8a97a8', 0, y + h + 0.002, 0);
};

export const WARES5 = {
  flockmi(b) {
    b.add(G.cyl(0.29, 0.22, 0.66, 20), '#dff1ff', 0, 0.33, 0, { k: 1.05 });
    b.add(G.cyl(0.292, 0.255, 0.3, 20), '#8fc4ec', 0, 0.36, 0);
    b.add(G.tor(0.17, 0.04, 7, 16), '#dff1ff', 0.33, 0.36, 0);
    for (const [r, y] of [[0.27, 0.69], [0.2, 0.79], [0.12, 0.88]]) b.add(G.sph(r, 14, 9), '#ffffff', 0, y, 0, { s: [1, 0.5, 1] });
    for (let i = 0; i < 9; i++) b.add(G.sph(0.018, 6, 5), i % 2 ? '#9ad6ff' : GOLD, Math.cos(i * 2.4) * (0.08 + (i % 3) * 0.07), 0.93 - (i % 3) * 0.075, Math.sin(i * 2.4) * (0.08 + (i % 3) * 0.07));
    crystal(b, 0, 0.37, 0.285, 0.15, '#ffffff');
  },
  schneetr(b) {
    b.add(G.cyl(0.4, 0.3, 0.2, 20), '#3f8fc9', 0, 0.1, 0);
    for (let i = 0; i < 18; i++) b.add(G.box(0.028, 0.2, 0.02), '#dff1ff', Math.cos((i / 9) * PI) * 0.36, 0.1, Math.sin((i / 9) * PI) * 0.36, { r: [0, -(i / 9) * PI + PI / 2, 0] });
    b.add(G.sph(0.4, 18, 10), '#f6e2b8', 0, 0.22, 0, { s: [1, 0.35, 1] });
    b.add(G.sph(0.34, 18, 12), SNOW, 0, 0.45, 0, { s: [1, 0.9, 1] });
    b.add(G.sph(0.24, 16, 11), SNOW, 0, 0.88, 0);
    face(b, 0.88, 0, 0.24);
    b.add(G.tor(0.23, 0.05, 7, 20), RED, 0, 0.7, 0, flat);
    b.add(G.box(0.1, 0.2, 0.04), RED, 0.14, 0.6, 0.3, { r: [-0.3, 0.3, 0.15] });
    for (const y of [0.42, 0.54]) b.add(G.sph(0.03, 7, 6), '#5a2c18', 0, y, 0.335);
    b.add(G.cyl(0.16, 0.16, 0.03, 16), '#5a2c18', 0, 1.09, 0);
    b.add(G.cyl(0.1, 0.1, 0.14, 16), '#5a2c18', 0, 1.17, 0);
  },
  eislat(b) {
    // 氷のかたまりをくりぬいて、ろうそくを入れたランタン
    b.add(G.cyl(0.46, 0.5, 0.1, 10), SNOW, 0, 0.05, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2;
      b.add(G.box(0.15, 0.62 + (i % 3) * 0.07, 0.1), i % 2 ? ICE : '#d3efff', Math.sin(a) * 0.36, 0.41 + (i % 3) * 0.03, Math.cos(a) * 0.36, { r: [0, a, 0], k: 1.25 });
    }
    b.add(G.tor(0.37, 0.05, 7, 24), SNOW, 0, 0.13, 0, flat);
    b.add(G.cyl(0.11, 0.11, 0.3, 14), '#fff3da', 0, 0.25, 0, { k: 1.3 });
    flame(b, 0, 0.46, 0, 2);
    b.add(G.tor(0.36, 0.02, 6, 26, PI), '#5d6b80', 0, 0.74, 0);
    crystal(b, 0, 0.45, 0.42, 0.13, '#ffffff', 1.5);
    for (const [x, z] of [[-0.4, 0.22], [0.42, 0.18]]) {
      b.add(G.cone(0.05, 0.2, 5), '#2f7d4f', x, 0.13, z, { r: [0, 0, x * 2.4] });
      b.add(G.sph(0.035, 7, 6), RED, x * 0.92, 0.13, z + 0.08);
    }
  },
  mannk(b) {
    // 木の台の上の雪だるまと、手をつないだちいさな2羽
    b.add(G.cyl(0.62, 0.66, 0.12, 28), '#7a4a26', 0, 0.06, 0);
    b.add(G.tor(0.62, 0.025, 6, 32), GOLD, 0, 0.12, 0, flat);
    b.add(G.sph(0.58, 20, 8), SNOW, 0, 0.12, 0, { s: [1, 0.12, 1] });
    b.add(G.sph(0.32, 18, 12), SNOW, 0, 0.42, -0.08);
    b.add(G.sph(0.24, 16, 11), SNOW, 0, 0.83, -0.08);
    b.add(G.sph(0.18, 16, 11), SNOW, 0, 1.15, -0.08);
    face(b, 1.15, -0.08, 0.18);
    b.at(0, 0, -0.08);
    bucket(b, 1.27, 0.15, 0.2, '#3f8fc9');
    b.at();
    b.add(G.tor(0.18, 0.05, 7, 20), RED, 0, 1.0, -0.08, flat);
    for (const s of [-1, 1]) {
      b.add(tube([[s * 0.2, 0.88, -0.08], [s * 0.38, 0.98, 0], [s * 0.5, 0.94, 0.06]], 0.018, 8, 5), '#5a381d');
      b.add(G.sph(0.12, 12, 9), '#2b3550', s * 0.4, 0.3, 0.2, { s: [1, 1.35, 0.95] });
      b.add(G.sph(0.095, 12, 9), '#ffffff', s * 0.4, 0.28, 0.24, { s: [0.95, 1.25, 0.9] });
      b.add(G.cone(0.03, 0.07, 6), '#ffb52e', s * 0.4, 0.37, 0.34, flat);
      for (const e of [-1, 1]) b.add(G.sph(0.014, 6, 5), INK, s * 0.4 + e * 0.045, 0.4, 0.302);
    }
    b.add(G.ext(heartShape(0.13), 0.03), RED, 0, 0.42, 0.26);
  },
  ehrens(b) {
    // 市場の金の鍵。赤いリボンつき
    b.add(G.tor(0.2, 0.05, 9, 28), GOLD, 0, 1.18, 0, { k: 1.15 });
    for (let i = 0; i < 4; i++) b.add(G.tor(0.09, 0.028, 7, 18), GOLD, Math.cos((i / 2) * PI) * 0.1, 1.18 + Math.sin((i / 2) * PI) * 0.1, 0, { k: 1.1 });
    b.add(G.ext(starShape(0.12, 0.055), 0.09), '#fff0b0', 0, 1.18, 0, { k: 1.4 });
    for (let i = 0; i < 5; i++) b.add(G.sph(0.045, 9, 7), GOLD, Math.cos((i / 4) * PI) * 0.25, 1.2 + Math.sin((i / 4) * PI) * 0.25, 0, { k: 1.2 });
    b.add(G.cyl(0.05, 0.05, 0.82, 14), GOLD, 0, 0.56, 0, { k: 1.1 });
    for (const y of [0.94, 0.88, 0.5]) b.add(G.tor(0.062, 0.022, 7, 18), '#ffdf8a', 0, y, 0, { r: flat.r, k: 1.15 });
    b.add(G.box(0.24, 0.09, 0.06), GOLD, 0.15, 0.34, 0, { k: 1.1 });
    b.add(G.box(0.17, 0.08, 0.06), GOLD, 0.115, 0.2, 0, { k: 1.1 });
    b.add(G.box(0.05, 0.16, 0.06), GOLD, 0.25, 0.34, 0, { k: 1.1 });
    b.add(G.sph(0.06, 10, 8), GOLD, 0, 0.13, 0, { k: 1.15 });
    bow(b, 0, 0.8, 0.07, 0.2, RED);
  },
};

export const WARES5_ON = {
  eiskr(b) {
    b.add(G.tor(0.185, 0.016, 7, 32), '#dfeaf6', 0, 0.915, -0.005, { r: [PI / 2 - 0.1, 0, 0], k: 1.15 });
    for (const [a, s] of [[0, 0.1], [0.5, 0.07], [-0.5, 0.07], [0.95, 0.05], [-0.95, 0.05]]) {
      const [x, z] = [Math.sin(a) * 0.186, Math.cos(a) * 0.186];
      b.at(x, 0.925 + s, z, a);
      crystal(b, 0, 0, 0, s, a ? '#bfe6ff' : '#e6f6ff', 1.35);
      b.at();
      b.add(G.sph(0.016, 8, 6), '#4fb4ff', x * 1.04, 0.92, z * 1.04, { k: 1.6 });
    }
  },
  wolkens(b) {
    for (let k = 0; k < 2; k++) for (let i = 0; i < 18; i++) {
      const f = ((i + k / 2) / 9) * PI;
      b.add(G.sph(0.062, 8, 6), (i + k) % 3 ? '#ffffff' : '#dcecff', Math.sin(f) * 0.285, 0.655 - k * 0.055, Math.cos(f) * 0.285, { s: [1, 0.85, 0.8], r: [0, f, 0] });
    }
    for (let i = 0; i < 5; i++) b.add(G.sph(0.062 - i * 0.003, 8, 6), i % 2 ? '#dcecff' : '#ffffff', 0.12 + i * 0.006, 0.56 - i * 0.062, 0.32 + Math.sin(i * 0.8) * 0.03, { s: [1, 0.9, 0.7] });
    b.at(0.146, 0.245, 0.36);
    crystal(b, 0, 0, 0.01, 0.06, '#7cc4ff', 1.3);
    b.at();
    crystal(b, -0.06, 0.61, 0.345, 0.045, '#7cc4ff', 1.3);
  },
  eimerh(b) {
    // すこしかたむけてかぶる、青いバケツ
    b.at(0.02, 0.9, -0.01);
    b.add(G.cyl(0.155, 0.2, 0.25, 22), '#3f8fc9', 0, 0.125, 0, { r: [-0.08, 0, -0.12] });
    b.add(G.tor(0.2, 0.017, 7, 26), '#e9eef5', -0.013, 0.005, 0.01, { r: [PI / 2 - 0.08, 0.12, 0] });
    b.add(G.tor(0.18, 0.01, 6, 26), '#e9eef5', 0, 0.13, 0, { r: [PI / 2 - 0.08, 0.12, 0] });
    b.add(G.sph(0.15, 14, 6), SNOW, 0.03, 0.25, -0.01, { s: [1, 0.35, 1] });
    crystal(b, 0.012, 0.12, 0.192, 0.055, '#ffffff', 1.2);
    b.add(tube([[-0.2, 0.05, 0], [-0.25, -0.06, 0.05], [-0.22, -0.14, 0.09]], 0.008, 10, 5), '#8a97a8');
    b.at();
  },
};
