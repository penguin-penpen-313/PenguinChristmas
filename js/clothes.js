import * as THREE from '../vendor/three.min.js';
import { G, bodyRadius, heartShape, starShape } from './util.js';
import { V, bow, flame, poly, tube } from './wares3d.js';

// 着るもの。体の表面(util.js の bodyRadius)にそって布をはるので、どのペンギンにもぴったり合う。
// 置き場所: h=頭 g=めがね n=首 b=上着 p=ズボン f=くつ。items3d.js が、着ている物を1つの形にまとめる。
const PI = Math.PI;
const GOLD = '#f2bb3f';
const RED = '#c0202f';
const WHITE = '#fffaf0';
const INK = '#1c1d24';
const WOOD = '#b98350';

const shades = new Map();
const rgb = (c) => {
  if (!shades.has(c)) shades.set(c, new THREE.Color(c));
  return shades.get(c);
};
// 横 cols × 縦 rows のますでできた布。at(s, t) は場所(0〜1)、color(i, j) はますの色(null なら穴)
function cells(b, cols, rows, at, color) {
  const g = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) g.push(V(...at(i / cols, j / rows)).applyMatrix4(b.base));
  const p = (i, j) => g[Math.min(rows, Math.max(0, j)) * (cols + 1) + Math.min(cols, Math.max(0, i))];
  const n = [];
  const [du, dv] = [V(0, 0, 0), V(0, 0, 0)];
  const wrap = p(0, 0).distanceTo(p(cols, 0)) < 1e-4;
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const [l, r] = wrap ? [i === 0 ? cols - 1 : i - 1, i === cols ? 1 : i + 1] : [i - 1, i + 1];
      du.subVectors(p(r, j), p(l, j));
      dv.subVectors(p(i, j + 1), p(i, j - 1));
      n.push(du.clone().cross(dv).normalize());
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const c = color(i, j);
      if (!c) continue;
      const k = rgb(c);
      const [a, e] = [j * (cols + 1) + i, (j + 1) * (cols + 1) + i];
      for (const q of [a, a + 1, e + 1, a, e + 1, e]) {
        b.pos.push(g[q].x, g[q].y, g[q].z);
        b.nor.push(n[q].x, n[q].y, n[q].z);
        b.col.push(k.r, k.g, k.b);
      }
    }
  }
}
// 体をぐるりと包む布。color(u, v): u は正面が0で右へ+、v は上から0。y0(すそ)と off(体から浮かせる幅)は関数でもいい
function shell(b, { y0, y1, off = 0.02, cols = 60, rows = 14 }, color) {
  const phi = (s) => (s * cols - cols / 2 - 0.5) * ((PI * 2) / cols);
  const lo = (f) => (typeof y0 === 'function' ? y0(f) : y0);
  const o = (y, f) => (typeof off === 'function' ? off(y, f) : off);
  const pt = (f, y, d) => [Math.sin(f) * (bodyRadius(y) + d), y, Math.cos(f) * (bodyRadius(y) + d)];
  const c = (i, j) => color(i - cols / 2, rows - 1 - j);
  cells(b, cols, rows, (s, t) => {
    const f = phi(s);
    const y = lo(f) + (y1 - lo(f)) * t;
    return pt(f, y, o(y, f));
  }, c);
  // すそとえりの厚み
  cells(b, cols, 1, (s, t) => pt(phi(s), lo(phi(s)), o(lo(phi(s)), phi(s)) * t), (i) => c(i, 0));
  cells(b, cols, 1, (s, t) => pt(phi(s), y1, o(y1, phi(s)) * (1 - t)), (i) => c(i, rows - 1));
}
// 羽(腕)にかぶせる そで。羽のつけ根が原点
function sleeve(b, color, { len = 0.29, fat = 0.014, cols = 14, rows = 8 } = {}) {
  const at = (y, a, k = 1) => {
    const f = fat * k;
    const q = Math.sqrt(Math.max(0, 1 - ((y + 0.185) / (0.2 + f)) ** 2));
    const t = Math.min(1, Math.max(0, -y / 0.385));
    return [Math.sin(a) * (0.034 + f) * q, y, Math.cos(a) * (0.088 * (1.05 - 0.35 * t) + f) * q - t * t * 0.03];
  };
  const c = (i, j) => color(i, rows - 1 - j);
  cells(b, cols, rows, (s, t) => at(-len + t * (len + 0.015 + fat), s * PI * 2), c);
  cells(b, cols, 1, (s, t) => at(-len, s * PI * 2, t), (i) => c(i, 0));
}
// 体の表面に物をつける。phi は正面が0、d は表面から浮かせる幅
const put = (b, geo, c, phi, y, d, o = {}) => {
  const r = bodyRadius(y) + d;
  b.add(geo, c, Math.sin(phi) * r, y, Math.cos(phi) * r, { ...o, r: [0, phi, o.rz || 0] });
};
// 体にそった帯(肩ひもなど)
const strip = (b, p0, y0, p1, y1, wide, off, color, rows = 10) => cells(b, 2, rows, (s, t) => {
  const y = y0 + (y1 - y0) * t;
  const f = p0 + (p1 - p0) * t + (s - 0.5) * wide;
  const r = bodyRadius(y) + off;
  return [Math.sin(f) * r, y, Math.cos(f) * r];
}, () => color);
const around = (b, y, off, r, c, o = {}) => b.add(G.tor(bodyRadius(y) + off, r, 7, 30), c, 0, y, 0, { r: [PI / 2, 0, 0], ...o });
const mod = (a, n) => ((a % n) + n) % n;
// 編みこみもよう。1文字が1ます、まんなかの文字が正面に来る
const knit = (tile, colors) => (u, v) => {
  const r = tile[Math.min(v, tile.length - 1)];
  return colors[r[mod(u + (r.length >> 1), r.length)]];
};
const buttons = (b, ys, c, d = 0.03, phi = 0, r = 0.016) => ys.forEach((y) => put(b, G.sph(r, 8, 6), c, phi, y, d, { s: [1, 1, 0.6] }));

// ---------- 上着 ----------
const KNIT = { y0: 0.19, y1: 0.62, off: 0.02 };
const NORD = ['=.=.=.=.=.', '#.#.#.#.#.', '.#.#.#.#.#', '..........', '.....#....', '..#..#..#.', '...#.#.#..', '.#########', '...#.#.#..', '..#..#..#.', '.....#....', '..........', '#.#.#.#.#.', '=========='];
const plain = (main, cuff, more) => (b) => sleeve(b, (u, v) => (v >= 7 ? cuff : more?.(u, v) || main));
const buckle = (b, y, off, belt = INK) => {
  shell(b, { y0: y - 0.026, y1: y + 0.026, off, rows: 1, cols: 40 }, () => belt);
  b.add(G.box(0.1, 0.075, 0.02), GOLD, 0, y, bodyRadius(y) + off + 0.008);
  b.add(G.box(0.055, 0.035, 0.02), belt, 0, y, bodyRadius(y) + off + 0.012);
};
const COATS = {
  norweg: [(b) => shell(b, KNIT, knit(NORD, { '.': '#b3242f', '#': WHITE, '=': '#8a1a24' })), plain('#b3242f', '#8a1a24', (u, v) => (v === 3 || v === 5 ? (u % 2 ? WHITE : '') : ''))],
  rentpulli: [(b) => {
    // おなかがトナカイの顔。鼻は毛糸のぽんぽん
    shell(b, KNIT, (u, v) => (v === 0 || v === 13 ? '#5e3417' : v === 1 && u % 2 ? '#e8c792' : '#8d5427'));
    for (const s of [-1, 1]) {
      const horn = (...pts) => b.add(tube(pts.map(([f, y]) => [Math.sin(s * f) * (bodyRadius(y) + 0.026), y, Math.cos(f) * (bodyRadius(y) + 0.026)]), 0.0115, 14, 6), '#e8c792');
      horn([0.16, 0.435], [0.22, 0.49], [0.4, 0.51], [0.46, 0.565]);
      horn([0.23, 0.49], [0.2, 0.53], [0.24, 0.575]);
      horn([0.33, 0.505], [0.34, 0.54], [0.33, 0.57]);
      put(b, G.sph(0.034, 9, 7), WHITE, s * 0.2, 0.385, 0.02, { s: [1, 1.15, 0.5] });
      put(b, G.sph(0.018, 8, 6), INK, s * 0.19, 0.38, 0.036, { s: [1, 1.1, 0.5] });
    }
    put(b, G.sph(0.05, 11, 8), '#ef2b34', 0, 0.305, 0.04, { k: 1.3 });
  }, plain('#8d5427', '#5e3417')],
  baumpulli: [(b) => {
    const w = [0, 0, 0, 0, 1, 2, 1, 2, 3, 2, 3, 4, 0, 0];
    shell(b, KNIT, (u, v) => (v === 0 || v === 13 ? '#141d46' : v === 12 && !u ? '#8a5a2c' : v > 3 && v < 12 && Math.abs(u) <= w[v] ? '#2f9455' : (u * 7 + v * 5) % 23 === 0 ? WHITE : '#22306b'));
    put(b, G.ext(starShape(0.045, 0.02), 0.02), '#ffd34d', 0, 0.53, 0.03, { k: 1.5 });
    [[0.08, 0.455, '#ff5a5a'], [-0.09, 0.42, '#ffd34d'], [0.13, 0.38, '#5ac8ff'], [-0.02, 0.37, '#ff8fd0'], [-0.2, 0.33, '#ff5a5a'], [0.1, 0.31, '#ffd34d'], [0.24, 0.285, '#ff8fd0'], [-0.08, 0.27, '#5ac8ff']].forEach(([f, y, c]) => put(b, G.sph(0.016, 7, 5), c, f, y, 0.028, { k: 1.7 }));
  }, plain('#22306b', '#141d46', (u, v) => ((u * 3 + v * 5) % 11 === 0 ? WHITE : ''))],
  ringel: [(b) => shell(b, KNIT, (u, v) => (v === 0 || v === 13 ? '#c0392b' : v % 4 < 2 ? '#f6f1e4' : '#24407a')), plain('#f6f1e4', '#c0392b', (u, v) => (v % 4 < 2 ? '' : '#24407a'))],
  zopf: [(b) => {
    shell(b, { ...KNIT, off: 0.021 }, (u, v) => (v === 0 || v === 13 ? '#d9c9a5' : mod(u, 6) === 3 ? '#dccdab' : '#f1e6cb'));
    // なわ編み。ななめの粒を2列ずつ重ねる
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) for (const s of [-1, 1]) put(b, G.sph(0.026, 5, 4), j % 2 ? '#fbf3de' : '#efe2c2', (i * PI) / 4 + s * 0.04, 0.225 + j * 0.049, 0.019, { s: [0.72, 1.25, 0.5], rz: (j % 2 ? -1 : 1) * 0.5 });
  }, plain('#f1e6cb', '#d9c9a5', (u) => (u % 4 ? '' : '#dccdab'))],
  strick: [(b) => {
    const [g, t] = ['#8d929b', '#2c6a45'];
    shell(b, { y0: 0.15, y1: 0.625, off: 0.026 }, (u, v) => (v === 0 || v === 13 || Math.abs(u) === 1 || (Math.abs(u) === 2 && v < 3) ? t : u === 0 ? '#5d626b' : g));
    buttons(b, [0.24, 0.33, 0.42, 0.51], '#e3e6ec', 0.036, 0.1);
    for (const s of [-1, 1]) {
      put(b, G.box(0.13, 0.02, 0.016), t, s * 0.62, 0.3, 0.028);
      put(b, G.ext(heartShape(0.05), 0.012), RED, s * 0.46, 0.46, 0.028);
      for (const [f, y] of [[0.36, 0.43], [0.56, 0.43]]) put(b, G.sph(0.012, 6, 5), WHITE, s * f, y, 0.028);
    }
  }, plain('#8d929b', '#2c6a45')],
  daunen: [(b) => {
    shell(b, { y0: 0.14, y1: 0.63, off: (y) => 0.024 + 0.02 * Math.abs(Math.sin(((y - 0.14) / 0.49) * PI * 6)), rows: 30, cols: 44 }, (u, v) => (u === 0 ? '#33302e' : v % 5 === 0 ? '#c9560f' : '#f07a1e'));
    around(b, 0.625, 0.022, 0.028, '#d9650f');
    b.add(G.box(0.02, 0.05, 0.015), '#d6dbe4', 0, 0.545, bodyRadius(0.545) + 0.045);
  }, (b) => sleeve(b, (u, v) => (v % 3 === 2 ? '#c9560f' : '#f07a1e'), { fat: 0.024, rows: 9 })],
  loden: [(b) => {
    shell(b, { y0: 0.1, y1: 0.625, off: 0.028 }, (u, v) => (v === 0 ? '#5a3a22' : u === 0 ? '#1d3b2a' : v === 13 ? '#244a34' : '#2f5f43'));
    for (const y of [0.2, 0.31, 0.42, 0.53]) for (const s of [-1, 1]) buttons(b, [y], '#8a5a32', 0.034, s * 0.16);
    for (const s of [-1, 1]) put(b, G.box(0.14, 0.05, 0.014), '#244a34', s * 0.66, 0.29, 0.03);
    shell(b, { y0: 0.335, y1: 0.375, off: 0.032, rows: 1, cols: 40 }, (u) => (Math.abs(u) > 13 ? '#5a3a22' : null));
  }, plain('#2f5f43', '#5a3a22')],
  duffle: [(b) => {
    shell(b, { y0: 0.1, y1: 0.625, off: 0.028 }, (u, v) => (u === 0 ? '#8c6330' : v === 13 ? '#a87a3e' : '#c4934f'));
    for (const y of [0.24, 0.37, 0.5]) {
      for (const s of [-1, 1]) put(b, G.box(0.075, 0.014, 0.012), WHITE, s * 0.13, y, 0.034);
      put(b, G.cyl(0.013, 0.013, 0.06, 8), '#6b3f1c', 0, y, 0.044, { rz: PI / 2 });
    }
    for (const s of [-1, 1]) put(b, G.box(0.13, 0.1, 0.014), '#b4833f', s * 0.64, 0.24, 0.028);
    b.add(G.sph(0.17, 14, 10), '#c4934f', 0, 0.59, -0.27, { s: [1.05, 0.85, 0.62] });
    b.add(G.tor(0.14, 0.022, 6, 16), '#8c3d2a', 0, 0.62, -0.215, { r: [0.35, 0, 0], s: [1.05, 0.8, 1] });
  }, plain('#c4934f', '#a87a3e')],
  skijack: [(b) => {
    const band = ['#fff4d0', '#ffd34d', '#ff6fa3'];
    shell(b, { y0: 0.17, y1: 0.63, off: 0.028 }, (u, v) => {
      if (u === 0) return '#1b2140';
      const k = v - 4 - Math.floor((15 - Math.abs(Math.abs(u) - 15)) / 4);
      return k < 0 ? '#1f6fc2' : k < 3 ? band[k] : v === 13 ? '#131a3a' : '#22a5b5';
    });
    around(b, 0.63, 0.018, 0.024, '#1b2140');
    b.add(G.box(0.018, 0.045, 0.012), '#ffd34d', 0, 0.55, bodyRadius(0.55) + 0.038);
  }, plain('#1f6fc2', '#131a3a', (u, v) => ({ 4: '#ff6fa3', 5: '#ffd34d' })[v])],
  mantel: [(b) => {
    shell(b, { y0: 0.11, y1: 0.62, off: 0.028 }, (u) => (Math.abs(u) <= 1 ? '#ffffff' : '#c0202f'));
    around(b, 0.125, 0.026, 0.036, '#ffffff');
    around(b, 0.615, 0.02, 0.034, '#ffffff');
    buckle(b, 0.33, 0.036);
    buttons(b, [0.42, 0.51], INK, 0.04);
  }, (b) => {
    sleeve(b, () => '#c0202f', { fat: 0.018 });
    b.add(G.tor(0.07, 0.024, 7, 14), '#ffffff', 0, -0.28, -0.012, { r: [PI / 2, 0, 0], s: [0.62, 1.05, 1] });
  }],
  weste: [(b) => {
    shell(b, { y0: 0.18, y1: 0.58, off: 0.024 }, (u, v) => {
      const a = Math.abs(u);
      if (v < 5 && a < 5 - v) return null;
      return (v < 6 && a === 5 - v) || v === 13 || u === 0 ? '#e8b54a' : (u + v) % 4 === 0 && v % 2 ? '#d8434e' : '#a81f2c';
    });
    buttons(b, [0.22, 0.29, 0.36], GOLD, 0.032, 0.06);
    b.add(tube([[0.03, 0.3, 0.376], [0.1, 0.262, 0.38], [0.18, 0.29, 0.345]], 0.006, 10, 5), GOLD);
  }],
  elfjack: [(b) => {
    const zig = (f) => 0.17 + 0.055 * Math.abs(((f / PI) * 6 + 20) % 1 * 2 - 1);
    shell(b, { y0: zig, y1: 0.6, off: 0.026 }, (u, v) => (v === 13 ? '#8fd06a' : (u * 5 + v * 7) % 31 === 0 ? '#ffd34d' : '#2f8a45'));
    for (let i = 0; i < 12; i++) {
      const f = ((i + 0.5) / 6) * PI;
      put(b, G.sph(0.018, 7, 5), GOLD, f, 0.165, 0.03);
      put(b, G.cone(0.075, 0.12, 4), i % 2 ? RED : '#fff4e2', (i / 6) * PI, 0.55, 0.03, { rz: PI, s: [1, 1, 0.25] });
    }
    buckle(b, 0.34, 0.032, '#5a3417');
  }, (b) => {
    sleeve(b, (u, v) => (v >= 7 ? RED : '#2f8a45'), { fat: 0.017 });
  }],
  fluegel: [(b) => {
    for (const s of [-1, 1]) {
      strip(b, s * 0.5, 0.36, s * 0.75, 0.6, 0.07, 0.014, '#ffe7a3');
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i < 6 - k; i++) {
          const a = 0.35 + i * 0.3 + k * 0.1;
          const len = (0.21 - k * 0.045) * (1.12 - i * 0.07);
          b.add(G.sph(1, 8, 6), ['#ffffff', '#f3f7ff', '#e4ecff'][k], s * (0.09 + Math.sin(a) * (len + 0.03)), 0.5 + Math.cos(a) * (len + 0.03) * 0.95, -0.345 - k * 0.02 - i * 0.004, { s: [0.047, len, 0.016], r: [0.12, 0, -s * a], k: 1.1 });
        }
      }
    }
    b.add(G.sph(0.04, 9, 7), GOLD, 0, 0.5, -0.36);
  }],
  kochj: [(b) => {
    shell(b, { y0: 0.16, y1: 0.61, off: 0.024 }, (u, v) => (u === 3 ? '#cfd6e0' : v === 13 ? '#dfe5ee' : '#ffffff'));
    for (const y of [0.24, 0.32, 0.4, 0.48]) for (const f of [-0.17, 0.2]) buttons(b, [y], INK, 0.03, f, 0.014);
    around(b, 0.6, 0.02, 0.022, RED);
    b.add(G.cone(0.07, 0.11, 3), RED, 0, 0.55, bodyRadius(0.55) + 0.035, { r: [PI, 0, 0], s: [1, 1, 0.3] });
  }, plain('#ffffff', '#dfe5ee')],
};

// ---------- ズボンとスカート。体から浮かせる幅は、セーター(0.02)の上、コート(0.026)の下 ----------
// c(u, v) は布の色。v=0 が腰、7 がすそ。on(b) は、体の上にだけつける飾り
const tartan = (u, v) => (mod(u, 6) === 0 || v % 4 === 1 ? (mod(u, 6) === 0 && v % 4 === 1 ? '#ffe08a' : '#1d3f2c') : mod(u, 6) === 3 ? '#e4c14a' : '#a82230');
const braces = (b) => {
  // 革ズボンの胸当て
  for (const s of [-1, 1]) {
    strip(b, s * 0.42, 0.29, s * 0.46, 0.605, 0.13, 0.0215, '#5f3a1e');
    strip(b, PI + s * 0.3, 0.29, PI + s * 0.5, 0.605, 0.13, 0.0215, '#5f3a1e');
  }
  cells(b, 12, 1, (q, t) => {
    const [f, y] = [(q - 0.5) * 0.84, 0.44 + t * 0.055];
    return [Math.sin(f) * (bodyRadius(y) + 0.0225), y, Math.cos(f) * (bodyRadius(y) + 0.0225)];
  }, () => '#5f3a1e');
  put(b, G.ext(heartShape(0.045), 0.006), '#7fbf6a', 0, 0.47, 0.022);
};
const LEGS = {
  jeans: { c: (u, v) => (v === 0 ? '#2c4a80' : v === 7 ? '#a9c6ea' : u === 0 ? '#24406f' : '#3f69aa'), on: (b) => {
    for (const s of [-1, 1]) put(b, G.box(0.11, 0.012, 0.012), '#e6a94a', s * 0.5, 0.255, 0.018, { rz: s * 0.25 });
    put(b, G.sph(0.014, 7, 5), GOLD, 0, 0.293, 0.018);
  } },
  karoh: { c: tartan },
  skih: { c: (u, v) => (v === 0 ? '#1a1f33' : Math.abs(Math.abs(u) - 15) < 2 ? '#ffd34d' : v === 7 ? '#1a1f33' : '#d8325a') },
  santah: { c: (u, v) => (v === 7 ? '#ffffff' : v === 0 ? INK : u === 0 ? '#9a1824' : '#c0202f'), fur: true },
  ringelh: { c: (u, v) => (v % 2 ? '#ffffff' : '#2f9455') },
  strickh: { c: (u, v) => (v === 0 || v === 7 ? '#5d7f97' : v === 3 && mod(u, 4) < 2 ? WHITE : v === 4 && mod(u, 4) >= 2 ? WHITE : '#86aac2') },
  lederh: { c: (u, v) => (v === 7 ? '#7fbf6a' : v === 0 ? '#4c2d16' : Math.abs(u) === 4 ? '#7fbf6a' : '#7a4b27'), short: true, on: braces },
};
function trousers(b, { c, short, fur, on }) {
  shell(b, { y0: short ? 0.12 : 0.05, y1: 0.31, off: 0.013, rows: 8 }, c);
  if (!short) {
    for (const s of [-1, 1]) {
      cells(b, 20, 2, (q, t) => [s * 0.115 + Math.sin(q * PI * 2) * 0.092, 0.014 + t * 0.09, 0.055 + Math.cos(q * PI * 2) * 0.115], (i, j) => c(i, 7 - j));
      if (fur) b.add(G.tor(0.1, 0.022, 7, 16), '#ffffff', s * 0.115, 0.032, 0.055, { r: [PI / 2, 0, 0], s: [0.96, 1.16, 1] });
    }
  }
  on?.(b);
}
// 絵と、ツリーに飾るときの形
function flatTrousers(b, { c, short, fur }) {
  const top = short ? 4 : 2;
  const end = short ? 0.3 : 0;
  const y = (v) => 0.86 - v * 0.105;
  cells(b, 28, top, (s, t) => [Math.sin(s * PI * 2) * (0.29 - t * 0.02), y(top) + t * (y(0) - y(top)), Math.cos(s * PI * 2) * 0.17], (i, j) => c(i - 14, top - 1 - j));
  for (const s of [-1, 1]) cells(b, 20, 8 - top, (q, t) => [s * (0.165 - t * 0.02) + Math.sin(q * PI * 2) * (0.125 + t * 0.02), end + t * (y(top) + 0.03 - end), Math.cos(q * PI * 2) * (0.14 + t * 0.02)], (i, j) => c(i - 10, 7 - j));
  if (fur) for (const s of [-1, 1]) b.add(G.tor(0.13, 0.035, 7, 16), '#ffffff', s * 0.165, 0.03, 0, { r: [PI / 2, 0, 0] });
  b.add(G.cyl(0.26, 0.26, 0.01, 20), '#2a2430', 0, 0.845, 0, { s: [1, 1, 0.6] });
  if (short) {
    for (const s of [-1, 1]) b.add(tube([[s * 0.16, 0.84, 0.15], [s * 0.17, 1.1, 0.12], [s * 0.15, 1.24, 0], [s * 0.1, 1.1, -0.12], [s * 0.1, 0.84, -0.15]], 0.026, 20, 6), '#5f3a1e');
    b.add(G.box(0.34, 0.06, 0.02), '#5f3a1e', 0, 1.06, 0.13);
    b.add(G.ext(heartShape(0.06), 0.012), '#7fbf6a', 0, 1.06, 0.145);
  }
}
const pleat = (flare, n) => (y, f) => 0.014 + Math.max(0, 0.33 - y) * flare + Math.max(0, 0.33 - y) * 0.07 * Math.sin(f * n);
const SKIRTS = {
  rock(b) {
    shell(b, { y0: 0.075, y1: 0.32, off: pleat(0.42, 15), rows: 9 }, (u, v) => (v === 0 ? '#1d2c5e' : v === 8 ? WHITE : v === 6 ? (mod(u, 4) ? '#2f4f9a' : WHITE) : v === 5 || v === 7 ? (mod(u, 4) === 1 || mod(u, 4) === 3 ? WHITE : '#2f4f9a') : '#2f4f9a'));
  },
  dirndl(b) {
    shell(b, { y0: 0.075, y1: 0.33, off: pleat(0.42, 14), rows: 9 }, (u, v) => (v === 8 ? '#e7b8c4' : '#a8324e'));
    shell(b, { y0: 0.1, y1: 0.325, off: (y, f) => pleat(0.42, 14)(y, f) + 0.012, rows: 8 }, (u, v) => (Math.abs(u) > 9 ? null : v === 7 ? '#ffffff' : Math.abs(u) % 4 === 2 ? '#e8d9ee' : '#fdf6ff'));
    shell(b, { y0: 0.32, y1: 0.5, off: 0.016, rows: 6 }, (u, v) => (v < 2 && Math.abs(u) < 5 ? null : Math.abs(u) === 3 ? '#e8b54a' : '#6d1f38'));
    for (const s of [-1, 1]) {
      strip(b, s * 0.62, 0.49, s * 0.7, 0.605, 0.12, 0.016, '#6d1f38', 4);
      strip(b, PI + s * 0.4, 0.49, PI + s * 0.6, 0.605, 0.12, 0.016, '#6d1f38', 4);
    }
    for (const y of [0.36, 0.4, 0.44]) for (const r of [-1, 1]) put(b, G.box(0.1, 0.008, 0.008), '#f3d98a', 0, y, 0.022, { rz: r * 0.35 });
    b.add(G.sph(0.05, 8, 6), '#ffffff', 0.17, 0.325, 0.32, { s: [1.3, 0.6, 0.5], r: [0, 0.4, 0.4] });
    b.add(G.sph(0.05, 8, 6), '#ffffff', 0.25, 0.32, 0.27, { s: [1.3, 0.6, 0.5], r: [0, 0.6, -0.4] });
  },
};

// ---------- くつ。1足の片方で、足の置き場所が原点 ----------
const shoe = (b, c, { sole = '#3a2a20', h = 0.07, long = 0.145, up = 0, wide = 0.084, z = 0.1 } = {}) => {
  b.add(G.cyl(1, 1, 1, 18), sole, 0, 0.013 + up, z, { s: [wide, 0.026, long] });
  b.add(G.dome(1, 16, 7), c, 0, 0.024 + up, z, { s: [wide * 0.94, h, long * 0.95] });
  b.add(G.cyl(0.07, 0.074, 0.08, 14), c, 0, 0.07 + up, 0.0);
};
const lace = (b, c, up = 0, n = 3, h = 0.075) => {
  for (let i = 0; i < n; i++) b.add(G.box(0.07, 0.01, 0.012), c, 0, h + up - i * 0.006, 0.11 + i * 0.03);
};
const SHOES = {
  stiefel(b) {
    shoe(b, '#7a4526', { sole: '#2c2019', h: 0.085 });
    b.add(G.tor(0.072, 0.026, 7, 14), '#efe3cb', 0, 0.1, 0.035, { r: [PI / 2 - 0.5, 0, 0], s: [1, 1.15, 1] });
    lace(b, '#ffd98a', 0.013);
  },
  gummist(b) {
    shoe(b, '#ffcf2e', { sole: '#e0a516', h: 0.085 });
    b.add(G.tor(0.074, 0.014, 6, 14), '#ffe27a', 0, 0.1, 0.03, { r: [PI / 2 - 0.4, 0, 0], s: [1, 1.15, 1] });
  },
  santast(b) {
    shoe(b, '#23232b', { sole: '#0f1014', h: 0.09 });
    b.add(G.tor(0.074, 0.032, 7, 14), '#ffffff', 0, 0.095, 0.04, { r: [PI / 2 - 0.5, 0, 0], s: [1, 1.15, 1] });
    b.add(G.box(0.05, 0.04, 0.014), GOLD, 0, 0.075, 0.175, { r: [-0.75, 0, 0] });
  },
  elfsch(b) {
    shoe(b, '#2f9455', { sole: '#1f6a3a', h: 0.08 });
    b.add(tube([[0, 0.04, 0.2], [0, 0.045, 0.27], [0, 0.09, 0.31], [0, 0.13, 0.285], [0, 0.125, 0.25]], 0.021, 16, 7), '#2f9455');
    b.add(G.sph(0.03, 9, 7), GOLD, 0, 0.115, 0.245);
    b.add(G.tor(0.072, 0.02, 6, 14), RED, 0, 0.098, 0.035, { r: [PI / 2 - 0.5, 0, 0], s: [1, 1.1, 1] });
  },
  filzp(b) {
    shoe(b, '#6f7f9c', { sole: '#d9cdb6', h: 0.075 });
    b.add(G.tor(0.066, 0.02, 7, 14), '#e2574c', 0, 0.09, 0.05, { r: [PI / 2 - 0.55, 0, 0], s: [1, 1.1, 1] });
    b.add(G.sph(0.028, 8, 6), '#e2574c', 0, 0.09, 0.15);
  },
  haferl(b) {
    shoe(b, '#5c3518', { sole: '#d2a868', h: 0.075 });
    b.add(G.dome(1, 12, 5), '#6f4322', 0, 0.034, 0.165, { s: [0.066, 0.05, 0.07] });
    lace(b, '#f0dfb8', 0.01);
    b.add(G.sph(0.02, 7, 5), '#7fbf6a', 0.066, 0.07, 0.09);
  },
  schlitts(b) {
    shoe(b, '#ffffff', { sole: '#5a3a22', h: 0.085, up: 0.04 });
    b.add(G.box(0.014, 0.03, 0.26), '#c9d4e4', 0, 0.018, 0.1, { k: 1.2 });
    for (const z of [0.03, 0.17]) b.add(G.box(0.03, 0.03, 0.05), '#aab6c8', 0, 0.035, z);
    b.add(G.tor(0.074, 0.022, 7, 14), '#8fd0ff', 0, 0.135, 0.035, { r: [PI / 2 - 0.5, 0, 0], s: [1, 1.1, 1] });
    lace(b, '#c22a36', 0.055);
  },
  ski(b) {
    b.add(G.box(0.085, 0.014, 0.66), '#c98a45', 0, 0.009, 0.12);
    b.add(G.box(0.03, 0.016, 0.66), '#c0202f', 0, 0.009, 0.12);
    b.add(G.cyl(0.0425, 0.0425, 0.014, 12), '#c98a45', 0, 0.036, 0.482, { r: [-0.5, 0, 0], s: [1, 1, 1.4] });
    b.add(G.box(0.085, 0.014, 0.07), '#c98a45', 0, 0.02, 0.455, { r: [-0.4, 0, 0] });
    shoe(b, '#24407a', { sole: '#1a2140', h: 0.08, up: 0.014 });
    b.add(G.box(0.18, 0.02, 0.035), '#2a2a30', 0, 0.07, 0.17, { r: [-0.4, 0, 0] });
  },
  schneesch(b) {
    b.add(G.tor(0.1, 0.012, 6, 24), '#b07a3f', 0, 0.014, 0.1, { r: [PI / 2, 0, 0], s: [0.98, 2.1, 1] });
    for (let i = -3; i <= 3; i++) b.add(G.box(0.19 * Math.sqrt(1 - (i / 4.2) ** 2), 0.006, 0.008), '#e8d3a2', 0, 0.014, 0.1 + i * 0.045);
    for (const x of [-0.05, 0, 0.05]) b.add(G.box(0.008, 0.006, 0.36), '#e8d3a2', x, 0.013, 0.1);
    b.add(G.box(0.02, 0.014, 0.12), '#b07a3f', 0, 0.014, -0.15);
    shoe(b, '#9a5a2c', { sole: '#5a3417', h: 0.075, up: 0.012, wide: 0.076 });
    b.add(G.tor(0.07, 0.022, 7, 14), '#f3e8d2', 0, 0.1, 0.035, { r: [PI / 2 - 0.5, 0, 0], s: [1, 1.1, 1] });
  },
  puschen(b) {
    shoe(b, '#9a6536', { sole: '#6d4321', h: 0.095, wide: 0.09 });
    for (const s of [-1, 1]) {
      b.add(G.sph(0.028, 9, 7), '#9a6536', s * 0.055, 0.105, 0.12);
      b.add(G.sph(0.016, 7, 5), '#e8c39a', s * 0.055, 0.107, 0.14);
      b.add(G.sph(0.011, 6, 5), INK, s * 0.032, 0.083, 0.205);
    }
    b.add(G.sph(0.034, 9, 7), '#f0d9b8', 0, 0.055, 0.222, { s: [1.15, 0.85, 0.8] });
    b.add(G.sph(0.013, 6, 5), INK, 0, 0.066, 0.25);
  },
};

// ---------- ぼうし ----------
const band = (b, y, r, h, c, z = -0.01) => b.add(G.cyl(r, r, h, 20), c, 0, y, z);
const HATS = {
  pudel(b) {
    b.add(G.dome(0.222, 18, 8), '#2f6fb5', 0, 0.9, -0.012, { s: [1, 1.05, 1] });
    for (let i = 0; i < 18; i++) b.add(G.sph(0.034, 7, 5), i % 2 ? '#fff4e2' : '#e9dcc2', Math.sin((i / 9) * PI) * 0.212, 0.905, -0.012 + Math.cos((i / 9) * PI) * 0.212, { s: [1, 1.35, 0.8] });
    for (let i = 0; i < 12; i++) b.add(G.box(0.03, 0.03, 0.012), '#fff4e2', Math.sin((i / 6) * PI) * 0.205, 1.0, -0.012 + Math.cos((i / 6) * PI) * 0.205, { r: [0, (i / 6) * PI, PI / 4] });
    b.add(G.sph(0.075, 12, 9), '#fff4e2', 0, 1.17, -0.012);
  },
  norwm(b) {
    const at = (s, t) => {
      const f = (s - 0.5) * PI * 2;
      const side = Math.exp(-(((Math.abs(f) - 1.62) / 0.42) ** 2));
      const y = 0.9 - side * 0.15 + (1.13 - 0.9 + side * 0.15) * t;
      const r = y < 0.9 ? bodyRadius(y) + 0.018 : 0.222 * Math.sqrt(Math.max(0, 1 - ((y - 0.9) / 0.235) ** 2)) + 0.004;
      return [Math.sin(f) * r, y, Math.cos(f) * r - 0.006];
    };
    cells(b, 40, 12, at, (i, j) => (j < 1 ? '#fff4e2' : j === 3 || j === 7 ? (i % 2 ? '#fff4e2' : '#b3242f') : j === 5 ? (i % 4 < 2 ? '#ffd34d' : '#2f7d4f') : '#b3242f'));
    for (const s of [-1, 1]) {
      b.add(tube([[s * 0.268, 0.75, 0], [s * 0.3, 0.66, 0.02], [s * 0.315, 0.54, 0.05]], 0.016, 10, 6), '#fff4e2');
      b.add(G.sph(0.03, 8, 6), '#b3242f', s * 0.316, 0.52, 0.055);
    }
    b.add(G.sph(0.04, 9, 7), '#fff4e2', 0, 1.15, -0.006);
  },
  tirol(b) {
    b.add(G.lathe([[0.205, -0.01], [0.3, 0.0], [0.315, 0.035], [0.3, 0.03], [0.2, 0.012], [0.185, 0.12], [0.15, 0.2], [0.1, 0.185], [0, 0.17]], 24), '#3f6b46', 0, 0.94, -0.015);
    band(b, 0.975, 0.207, 0.035, '#1f3b28', -0.015);
    b.add(tube([[0.19, 0.98, -0.06], [0.215, 1.1, -0.1], [0.2, 1.24, -0.17]], 0.008, 10, 5), '#f3e8d2');
    for (let i = 0; i < 6; i++) b.add(G.sph(1, 7, 5), i % 2 ? '#e8edf5' : '#d8434e', 0.208 - i * 0.001, 1.06 + i * 0.032, -0.085 - i * 0.015, { s: [0.012, 0.045, 0.035 - i * 0.002], r: [-0.4, 0, 0.1] });
    b.add(G.sph(0.026, 8, 6), GOLD, 0.196, 0.985, 0.03);
  },
  zylinder(b) {
    b.add(G.cyl(0.29, 0.29, 0.022, 26), '#20222e', 0, 0.945, -0.01);
    b.add(G.cyl(0.198, 0.182, 0.27, 24), '#20222e', 0, 1.085, -0.01);
    b.add(G.cyl(0.19, 0.187, 0.055, 24), RED, 0, 0.985, -0.01);
    b.add(G.cyl(0.03, 0.03, 0.02, 12), GOLD, 0.06, 0.985, 0.175, { r: [PI / 2, 0, 0] });
  },
  basken(b) {
    b.add(G.sph(0.24, 18, 10), '#a11f35', 0.035, 0.985, -0.03, { s: [1.08, 0.34, 1.02], r: [0, 0, -0.14] });
    b.add(G.tor(0.19, 0.022, 7, 22), '#7d1628', 0, 0.93, -0.01, { r: [PI / 2, 0, 0] });
    b.add(G.cyl(0.01, 0.014, 0.05, 6), '#7d1628', 0.05, 1.08, -0.03);
  },
  pelzm(b) {
    b.add(G.dome(0.21, 16, 7), '#4a3524', 0, 0.93, -0.012, { s: [1, 0.9, 1] });
    for (let i = 0; i < 16; i++) {
      const f = (i / 8) * PI;
      b.add(G.sph(0.058, 8, 6), i % 2 ? '#a5835c' : '#957350', Math.sin(f) * 0.208, 0.945, -0.012 + Math.cos(f) * 0.208, { s: [1, 1.25, 0.8] });
    }
    for (const s of [-1, 1]) for (const [y, k] of [[0.88, 1], [0.8, 1], [0.73, 0.8]]) b.add(G.sph(0.062 * k, 9, 7), y === 0.8 ? '#957350' : '#a5835c', s * 0.262, y, -0.03, { s: [0.6, 1.1, 1.2] });
    b.add(G.sph(0.03, 9, 7), RED, 0, 0.955, 0.24);
  },
  geweih(b) {
    b.add(G.tor(0.225, 0.014, 6, 22, PI), '#7a4526', 0, 0.86, -0.03, { s: [1, 0.72, 1] });
    for (const s of [-1, 1]) {
      b.add(tube([[s * 0.09, 1.0, -0.03], [s * 0.15, 1.12, -0.03], [s * 0.26, 1.18, -0.03], [s * 0.27, 1.3, -0.03]], 0.022, 14, 7), '#b07a44');
      b.add(tube([[s * 0.17, 1.13, -0.03], [s * 0.13, 1.22, -0.03], [s * 0.15, 1.3, -0.03]], 0.018, 8, 6), '#b07a44');
      b.add(G.sph(0.05, 9, 7), '#8d5427', s * 0.19, 0.985, -0.03, { s: [1.5, 0.75, 0.5], r: [0, 0, s * -0.35] });
      b.add(G.sph(0.02, 7, 5), GOLD, s * 0.09, 0.995, 0.0);
    }
    bow(b, 0, 1.005, -0.005, 0.7);
  },
  elfhut(b) {
    b.add(G.cone(0.2, 0.26, 16), '#2f8a45', 0, 1.06, -0.01);
    b.add(tube([[0, 1.14, -0.01], [0.04, 1.23, -0.01], [0.13, 1.25, 0.0], [0.19, 1.19, 0.01]], 0.045, 14, 8), '#2f8a45');
    b.add(G.sph(0.04, 9, 7), GOLD, 0.2, 1.165, 0.012);
    for (let i = 0; i < 10; i++) {
      const f = (i / 5) * PI;
      b.add(G.cone(0.066, 0.1, 4), i % 2 ? '#ffd34d' : RED, Math.sin(f) * 0.205, 0.925, -0.01 + Math.cos(f) * 0.205, { r: [PI, f, 0], s: [1, 1, 0.35] });
    }
    around(b, 0.955, 0.055, 0.02, RED);
    for (const s of [-1, 1]) b.add(G.cone(0.055, 0.17, 8), '#f3cfa4', s * 0.29, 0.86, -0.02, { r: [0, 0, s * -1.15], s: [1, 1, 0.5] });
  },
  lucia(b) {
    b.add(G.tor(0.196, 0.034, 7, 24), '#2f7d4f', 0, 0.94, -0.01, { r: [PI / 2, 0, 0] });
    for (let i = 0; i < 14; i++) b.add(G.sph(0.03, 6, 5), i % 3 ? '#3f9a63' : RED, Math.sin((i / 7) * PI) * 0.206, 0.95 + (i % 2) * 0.016, -0.01 + Math.cos((i / 7) * PI) * 0.206, { s: i % 3 ? [1.2, 0.6, 1.2] : [0.7, 0.7, 0.7] });
    for (let i = 0; i < 6; i++) {
      const [x, z] = [Math.sin((i / 3) * PI) * 0.19, Math.cos((i / 3) * PI) * 0.19 - 0.01];
      b.add(G.cyl(0.018, 0.018, 0.14, 8), '#fff8e6', x, 1.04, z);
      flame(b, x, 1.145, z, 0.95);
    }
  },
  bollen(b) {
    b.add(G.cyl(0.3, 0.3, 0.028, 24), '#f1e2b4', 0, 0.945, -0.01);
    b.add(G.cyl(0.17, 0.19, 0.08, 20), '#f1e2b4', 0, 0.99, -0.01);
    b.add(G.sph(0.082, 12, 9), '#d11f2f', 0, 1.07, -0.01);
    for (let i = 0; i < 6; i++) b.add(G.sph(0.078, 11, 8), i % 2 ? '#d11f2f' : '#e0303f', Math.sin((i / 3) * PI) * 0.175, 1.015, -0.01 + Math.cos((i / 3) * PI) * 0.175);
    for (const s of [-1, 1]) b.add(tube([[s * 0.21, 0.93, 0], [s * 0.275, 0.8, 0.0], [s * 0.245, 0.68, 0.07]], 0.013, 12, 5), INK);
  },
  nikolaus(b) {
    for (const s of [1, -1]) {
      b.add(G.ext(poly([[-0.2, 0], [0.2, 0], [0.215, 0.18], [0, 0.42], [-0.215, 0.18]]), 0.02), '#c0202f', 0, 0.92, -0.01 + s * 0.1, { r: [s * -0.1, 0, 0] });
      b.add(G.box(0.035, 0.3, 0.012), GOLD, 0, 1.1, -0.01 + s * 0.108, { r: [s * -0.1, 0, 0] });
      b.add(G.box(0.17, 0.035, 0.012), GOLD, 0, 1.13, -0.01 + s * 0.108, { r: [s * -0.1, 0, 0] });
      for (const q of [-1, 1]) b.add(G.box(0.31, 0.022, 0.026), GOLD, q * 0.108, 1.215, -0.01 + s * 0.076, { r: [s * -0.1, 0, q * -0.84] });
    }
    b.add(G.cyl(0.205, 0.205, 0.055, 24), GOLD, 0, 0.935, -0.01);
    b.add(G.cyl(0.2, 0.2, 0.14, 24), '#c0202f', 0, 1.0, -0.01, { s: [1, 1, 0.62] });
  },
};

// ---------- めがね。目は高さ 0.822、左右 0.5 ラジアン ----------
const EY = 0.822;
const lens = (b, geo, c, d = 0.03, o = {}) => [-1, 1].forEach((s) => put(b, geo, c, s * 0.5, EY, d, o));
const temples = (b, c, from = 0.76, r = 0.008) => {
  for (const s of [-1, 1]) b.add(tube([0, 0.25, 0.5, 0.75, 1].map((t) => {
    const [f, y] = [s * (from + t * (1.62 - from)), EY + 0.018 + t * 0.012];
    return [Math.sin(f) * (bodyRadius(y) + 0.02), y, Math.cos(f) * (bodyRadius(y) + 0.02)];
  }), r, 12, 5), c);
};
const nose = (b, c, to = 0.24, r = 0.009, y = EY + 0.018) => b.add(tube([-1, -0.5, 0, 0.5, 1].map((t) => {
  const q = bodyRadius(y) + 0.036;
  return [Math.sin(t * to) * q, y + (1 - t * t) * 0.012, Math.cos(t * to) * q];
}), r, 10, 6), c);
const specs = (b, c, shape, o = {}) => {
  lens(b, shape, c, o.d ?? 0.032, o);
  nose(b, c);
  temples(b, c);
};
const hollow = (shape, hole, d = 0.018) => {
  shape.holes.push(hole);
  return G.ext(shape, d);
};
const GLASSES = {
  rundb: (b) => specs(b, '#9a5a2c', G.tor(0.06, 0.0095, 7, 22)),
  goldb: (b) => specs(b, '#f5c13d', G.tor(0.054, 0.0085, 7, 22), { s: [1.22, 0.92, 1], k: 1.25 }),
  sonnenb(b) {
    lens(b, G.tor(0.063, 0.006, 6, 24), '#c98a3a', 0.036, { s: [1.12, 0.95, 1] });
    lens(b, G.cyl(0.064, 0.056, 0.02, 20).rotateX(PI / 2), '#15161c', 0.032, { s: [1.12, 0.95, 1] });
    for (const s of [-1, 1]) put(b, G.box(0.035, 0.009, 0.004), '#8fb4e8', s * 0.5 - 0.05, EY + 0.02, 0.046, { rz: 0.6 });
    nose(b, '#15161c', 0.26, 0.012);
    temples(b, '#15161c', 0.76, 0.011);
  },
  skibr(b) {
    const wall = (y0, y1, off, to, c) => cells(b, 26, 4, (s, t) => {
      const f = (s - 0.5) * 2 * to;
      const y = y0 + (y1 - y0) * t;
      const r = bodyRadius(EY) + off + 0.02 * Math.sin(t * PI);
      return [Math.sin(f) * r, y, Math.cos(f) * r];
    }, (i, j) => c(i, j));
    wall(0.772, 0.888, 0.022, 0.96, () => '#f4f6fa');
    wall(0.784, 0.876, 0.034, 0.88, (i, j) => (i + j * 2 > 6 && i + j * 2 < 10 ? '#ffe9a8' : j > 1 ? '#ff9a2e' : '#f0578a'));
    shell(b, { y0: 0.805, y1: 0.855, off: 0.012, rows: 1, cols: 40 }, (u) => (Math.abs(u) > 5 ? '#22306b' : null));
  },
  herzb(b) {
    const g = hollow(heartShape(0.155), new THREE.Path(heartShape(0.105).getPoints(8)));
    lens(b, g, '#ff4f7e', 0.032);
    lens(b, G.ext(heartShape(0.11), 0.004), '#ffc2d4', 0.028);
    nose(b, '#ff4f7e', 0.22);
    temples(b, '#ff4f7e');
  },
  sternb(b) {
    lens(b, G.ext(starShape(0.095, 0.05), 0.014), '#ffc92e', 0.03);
    lens(b, G.ext(starShape(0.062, 0.034), 0.004), '#3a2f5e', 0.04);
    nose(b, '#ffc92e', 0.22);
    temples(b, '#ffc92e');
  },
  baumb(b) {
    specs(b, '#c0202f', G.tor(0.056, 0.01, 7, 22));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) put(b, G.cone(0.058 - i * 0.013, 0.062, 8), '#2f9455', s * 0.5, 0.905 + i * 0.036, 0.045, { s: [1, 1, 0.55] });
      put(b, G.ext(starShape(0.024, 0.011), 0.01), '#ffd34d', s * 0.5, 1.02, 0.09, { k: 1.4 });
      for (const [x, y, c] of [[-0.1, 0.892, '#ff5a5a'], [0.08, 0.9, '#ffd34d'], [0, 0.93, '#5ac8ff']]) put(b, G.sph(0.01, 6, 5), c, s * 0.5 + x, y, 0.072, { k: 1.5 });
    }
  },
  flockb(b) {
    specs(b, '#8fd0ff', G.tor(0.054, 0.009, 7, 22));
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const a = (i / 3) * PI;
      const r = bodyRadius(EY) + 0.034;
      const f = s * 0.5;
      for (const [d, l, t] of [[0.078, 0.05, 0], [0.085, 0.028, 0.8], [0.085, 0.028, -0.8]]) {
        const [x, y] = [Math.cos(a) * d, Math.sin(a) * d];
        b.add(G.box(l, 0.009, 0.009), '#d8f1ff', Math.sin(f) * r + Math.cos(f) * x, EY + y, Math.cos(f) * r - Math.sin(f) * x, { r: [0, f, a + t], k: 1.2 });
      }
    }
  },
  monokel(b) {
    put(b, G.tor(0.06, 0.0095, 7, 24), '#f5c13d', 0.5, EY, 0.032, { k: 1.2 });

    b.add(tube([[0.17, 0.775, 0.22], [0.2, 0.68, 0.26], [0.215, 0.58, 0.29], [0.17, 0.5, 0.33]], 0.006, 16, 5), '#f5c13d', 0, 0, 0, { k: 1.2 });
    b.add(G.sph(0.014, 7, 5), '#f5c13d', 0.17, 0.5, 0.335);
  },
};

// ---------- 首 ----------
const wrap = (b, color, r = 0.052) => cells(b, 48, 8, (s, t) => {
  const [f, a] = [(s - 0.5) * PI * 2, t * PI * 2];
  const q = 0.268 - Math.cos(a) * r;
  return [Math.sin(f) * q, 0.64 - Math.sin(a) * r, Math.cos(f) * q];
}, (i, j) => color(i - 24, j));
const tail = (b, x, y0, y1, color, back = false) => cells(b, 6, 8, (s, t) => {
  const y = y0 + (y1 - y0) * t;
  const f = x + (s - 0.5) * 0.4 + (1 - t) * 0.05;
  const r = bodyRadius(Math.max(y, 0.33)) + 0.05 + (y < 0.33 ? 0.004 : 0);
  return [Math.sin(f) * r, y, Math.cos(f) * r * (back ? -1 : 1)];
}, (i, j) => color(i, 7 - j));
const fringe = (b, x, y, c) => {
  for (let i = 0; i < 5; i++) {
    const f = x + 0.05 + (i / 4 - 0.5) * 0.34;
    const r = bodyRadius(0.33) + 0.05;
    b.add(G.box(0.012, 0.05, 0.012), c, Math.sin(f) * r, y - 0.02, Math.cos(f) * r);
  }
};
const NECKS = {
  karos(b) {
    const c = (u, v) => (mod(u, 4) === 0 ? '#1d3f2c' : v % 4 === 1 ? '#ffe08a' : mod(u + v, 2) ? '#c0202f' : '#a31b28');
    wrap(b, c);
    tail(b, 0.42, 0.33, 0.62, c);
    fringe(b, 0.42, 0.33, '#c0202f');
  },
  blaus(b) {
    const c = (u, v) => (mod(u, 6) === 0 && v % 2 ? WHITE : mod(u, 6) === 3 && v % 4 === 0 ? WHITE : '#2a559e');
    wrap(b, c);
    tail(b, 0.42, 0.31, 0.62, (i, j) => (j === 7 || (j % 3 === 1 && i % 2) || (j % 3 === 2 && !(i % 2)) ? WHITE : '#2a559e'));
    fringe(b, 0.42, 0.31, WHITE);
  },
  ringels(b) {
    const k = ['#8a3a2a', '#e0a43a', '#4a7a52', '#d7c39a', '#6a3b6a'];
    wrap(b, (u) => k[mod(Math.floor(u / 3), 5)], 0.056);
    tail(b, 0.42, 0.13, 0.62, (i, j) => k[j % 5]);
    fringe(b, 0.42, 0.13, '#d7c39a');
    tail(b, -0.5, 0.36, 0.62, (i, j) => k[(j + 2) % 5]);
    fringe(b, -0.55, 0.36, '#d7c39a');
  },
  loops(b) {
    for (let k = 0; k < 2; k++) for (let i = 0; i < 26; i++) {
      const f = (i / 13) * PI;
      b.add(G.sph(0.05, 7, 6), (i + k) % 2 ? '#fbf6ea' : '#eadfc8', Math.sin(f) * (0.282 + k * 0.012), 0.675 - k * 0.07, Math.cos(f) * (0.282 + k * 0.012), { s: [0.95, 0.85, 0.85], r: [0, f, k ? 0.5 : -0.5] });
    }
  },
  fellkr(b) {
    for (let i = 0; i < 20; i++) {
      const f = (i / 10) * PI;
      b.add(G.sph(0.074, 8, 6), i % 2 ? '#f7efe2' : '#e3d3ba', Math.sin(f) * 0.29, 0.63 + (i % 2) * 0.012, Math.cos(f) * 0.29, { s: [0.9, 0.95, 0.75], r: [0, f, 0] });
    }
    for (const s of [-1, 1]) {
      b.add(tube([[s * 0.02, 0.6, 0.35], [s * 0.05, 0.52, 0.365], [s * 0.045, 0.44, 0.375]], 0.008, 8, 5), '#7a5230');
      b.add(G.sph(0.035, 9, 7), '#e3d3ba', s * 0.045, 0.42, 0.385);
    }
  },
  fliege(b) {
    b.add(G.tor(0.255, 0.013, 6, 26), '#7d1420', 0, 0.622, 0, { r: [PI / 2, 0, 0], s: [1.04, 1.06, 1] });
    for (const s of [-1, 1]) {
      b.add(G.ext(poly([[0, -0.02], [s * 0.115, -0.062], [s * 0.115, 0.062], [0, 0.02]]), 0.035), '#d8202f', 0, 0.615, 0.292);
      for (const [x, y] of [[0.05, 0.005], [0.085, 0.028], [0.085, -0.026]]) b.add(G.sph(0.0095, 6, 5), WHITE, s * x, 0.615 + y, 0.311);
    }
    b.add(G.box(0.036, 0.05, 0.05), '#a31623', 0, 0.615, 0.295);
  },
  lichtk(b) {
    const p = (f) => [Math.sin(f) * 0.285, 0.6 - Math.cos(f) * 0.055 - 0.022 * Math.abs(Math.sin(f * 4)), Math.cos(f) * 0.305];
    b.add(tube([...Array(33)].map((_, i) => p((i / 32) * PI * 2)), 0.0075, 80, 5), '#1f5a35');
    const c = ['#ff5a5a', '#ffd34d', '#5fe08a', '#5ac8ff', '#ff8fd0'];
    for (let i = 0; i < 16; i++) {
      const [x, y, z] = p(((i + 0.5) / 8) * PI);
      b.add(G.sph(0.021, 8, 6), c[i % 5], x * 1.03, y - 0.026, z * 1.03, { s: [0.85, 1.35, 0.85], k: 1.7 });
    }
  },
  glockb(b) {
    b.add(G.tor(0.262, 0.02, 7, 26), '#c0202f', 0, 0.62, 0, { r: [PI / 2, 0, 0], s: [1.05, 1.08, 1] });
    for (let i = 0; i < 9; i++) {
      const f = (i / 8 - 0.5) * 3.4;
      const [x, z] = [Math.sin(f) * 0.298, Math.cos(f) * 0.306];
      b.add(G.sph(0.034, 10, 8), GOLD, x, 0.585, z, { k: 1.15 });
      b.add(G.box(0.04, 0.007, 0.007), '#5a3a10', x * 1.1, 0.578, z * 1.1, { r: [0, f, 0] });
    }
  },
};

// 絵と、ツリーに飾るときの形
const hung = new THREE.Quaternion();
function hangCoat(b, [body, arm]) {
  body(b);
  if (!arm) return;
  for (const s of [-1, 1]) {
    b.base.compose(V(s * 0.262, 0.585, 0.01), hung.setFromEuler(new THREE.Euler(0, 0, s * 0.62)), V(1.25, 1.12, 1.25));
    arm(b);
  }
  b.at();
  b.add(G.cyl(0.25, 0.25, 0.006, 24), '#2a2430', 0, 0.605, 0);
}
const pair = (b, one) => {
  for (const s of [-1, 1]) {
    b.at(s * 0.125, 0, 0, s * 0.12);
    one(b);
  }
  b.at();
};
const map = (o, f) => Object.fromEntries(Object.entries(o).map(([id, x]) => [id, (b) => f(b, x)]));
// 着たときの形(体の座標)。そでは ARMS、くつは SHOES
export const CLOTHES_ON = { ...HATS, ...GLASSES, ...NECKS, ...SKIRTS, ...map(LEGS, trousers), ...map(COATS, (b, x) => x[0](b)) };
export const ARMS = Object.fromEntries(Object.entries(COATS).flatMap(([id, x]) => (x[1] ? [[id, x[1]]] : [])));
export { SHOES };
// ならべる・持つ・飾るときの形(ここにない物は、着たときの形のまま)
export const CLOTHES = { ...map(COATS, hangCoat), ...map(LEGS, flatTrousers), ...map(SHOES, pair) };
