import * as THREE from '../vendor/three.min.js';
import { Batch, G, ease, twoLines } from './util.js';
import { MAX_PLAYERS, TOTAL } from './data.js';
import { t } from './i18n.js';

const W = 1024;
const H = 680;
const PW = 3.9; // 板の幅(メートル)
const PH = (PW * H) / W;
const TOP = 158;
const LINE = 49;
const COL = [44, 544];
const COLW = 436;
const FONT = (px) => `600 ${px}px "Klee One", "Zen Maru Gothic", sans-serif`;
const NAMEW = 306; // 名前に使える幅。のこりがグッズ数

// 掲示板。いま入室している人の名前とグッズ数を、魔法の筆がひとつずつ書いていく。
// 退出した人の文字は、ほどけるように薄れて消える。
export class Board {
  constructor(sparks) {
    this.sparks = sparks;
    this.cv = document.createElement('canvas');
    this.cv.width = W;
    this.cv.height = H;
    this.c = this.cv.getContext('2d');
    this.map = new THREE.CanvasTexture(this.cv);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 8;
    this.rows = new Array(MAX_PLAYERS).fill(null);
    this.waiting = new Map();
    this.queue = [];
    this.job = null;
    this.tick = 0;
    this.t = 0;
    this.dirty = true;

    this.group = new THREE.Group();
    const b = new Batch();
    for (const s of [-1, 1]) {
      b.add(G.box(0.16, 3.3, 0.16), '#5a381d', s * (PW / 2 + 0.1), 1.65, 0);
      b.add(G.sph(0.14, 8, 6), '#eaf2ff', s * (PW / 2 + 0.1), 3.32, 0, { s: [1.2, 0.7, 1.2] });
    }
    const cy = 1.78;
    for (const s of [-1, 1]) b.add(G.box(PW + 0.24, 0.12, 0.14), '#7a4e2b', 0, cy + s * (PH / 2 + 0.05), 0.02);
    b.add(G.box(PW, PH, 0.05), '#22333a', 0, cy, -0.03);
    b.add(G.box(PW + 0.5, 0.1, 0.5), '#5a381d', 0, cy + PH / 2 + 0.2, 0.06, { r: [0.25, 0, 0] });
    b.add(G.box(PW + 0.46, 0.12, 0.46), '#eaf2ff', 0, cy + PH / 2 + 0.3, 0.06, { r: [0.25, 0, 0] });
    b.add(G.cyl(0.09, 0.07, 0.14, 12), '#24407c', PW / 2 - 0.2, cy - PH / 2 + 0.17, 0.13);
    this.group.add(b.mesh());
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: this.map }));
    this.plane.position.set(0, cy, 0.01);
    this.group.add(this.plane);

    // 筆:原点が筆先
    const q = new Batch();
    q.add(G.cone(0.035, 0.13, 9), '#ffd86b', 0, 0.065, 0, { r: [Math.PI, 0, 0], k: 1.7 });
    q.add(G.cyl(0.04, 0.036, 0.07, 9), '#b3202c', 0, 0.16, 0);
    q.add(G.cyl(0.03, 0.036, 0.5, 9), '#d9b98a', 0, 0.44, 0);
    q.add(G.sph(0.035, 8, 6), '#b3202c', 0, 0.7, 0);
    this.brush = q.mesh();
    this.brush.rotation.set(0.5, 0, -0.55);
    this.rest = new THREE.Vector3(PW / 2 - 0.2, cy - PH / 2 + 0.26, 0.13);
    this.brush.position.copy(this.rest);
    this.group.add(this.brush);
  }

  setGoal(text) {
    if (text === this.goal) return;
    this.goal = text;
    this.dirty = true;
  }
  set(id, name, count) {
    const text = count >= TOTAL ? `★${count}/${TOTAL}` : `${count}/${TOTAL}`;
    let row = this.rows.find((r) => r && r.id === id && !r.gone);
    if (!row) {
      const i = this.rows.indexOf(null);
      if (i < 0) {
        this.waiting.set(id, [name, count]);
        return;
      }
      row = { id, i, gone: false, parts: [this.#part(i, 0), this.#part(i, 1)] };
      this.rows[i] = row;
    }
    row.parts[0].want = name;
    row.parts[1].want = text;
  }
  remove(id) {
    this.waiting.delete(id);
    const row = this.rows.find((r) => r && r.id === id && !r.gone);
    if (!row) return;
    row.gone = true;
    for (const p of row.parts) p.want = '';
  }
  #part(i, k) {
    return { k, i, text: '', want: '', st: 'idle', p: 1, a: 1, x: COL[Math.floor(i / 10)] + (k ? COLW : 0), y: TOP + (i % 10) * LINE };
  }

  update(dt) {
    this.t += dt;
    for (const row of this.rows) {
      if (!row) continue;
      for (const p of row.parts) {
        if (p.st === 'idle' && p.text !== p.want) {
          if (p.text) {
            p.st = 'fade';
            p.a = 1;
          } else {
            p.st = 'wait';
            this.queue.push(p);
          }
        } else if (p.st === 'fade') {
          p.a -= dt / (row.gone ? 1.9 : 0.7);
          this.dirty = true;
          if (Math.random() < dt * 14) this.#spark(this.#left(p) + Math.random() * this.#fit(p).w, p.y, 1, '#bfe3ff');
          if (p.a <= 0) {
            p.text = '';
            p.st = 'idle';
          }
        }
      }
      if (row.gone && row.parts.every((p) => !p.text && (p.st === 'idle' || (p.st === 'wait' && !p.want)))) {
        this.queue = this.queue.filter((p) => !row.parts.includes(p));
        this.rows[row.i] = null;
        const next = this.waiting.entries().next().value;
        if (next) {
          this.waiting.delete(next[0]);
          this.set(next[0], ...next[1]);
        }
      }
    }
    if (!this.job && this.queue.length) {
      const p = this.queue.shift();
      if (p.want) {
        p.text = p.want;
        p.p = 0;
        p.st = 'write';
        this.job = p;
      } else p.st = 'idle';
    }
    const target = this.rest.clone();
    if (this.job) {
      const p = this.job;
      const [px, py] = this.#tip(p);
      this.#local(px, py + Math.sin(this.t * 26) * 9, target);
      if (this.brush.position.distanceTo(target) < 0.3) {
        // 待っている人が多いほど筆が急ぐ
        p.p += (dt * (250 + this.queue.length * 90)) / Math.max(this.#fit(p).all, 60);
        this.dirty = true;
        if (Math.random() < dt * 40) this.#spark(px, py, 1);
        if (p.p >= 1) {
          p.p = 1;
          p.st = 'idle';
          this.job = null;
        }
      }
    } else target.y += Math.sin(this.t * 1.6) * 0.05 + 0.04;
    this.brush.position.lerp(target, ease(this.job ? 16 : 3, dt));

    this.tick += dt;
    if (this.dirty && this.tick > 0.045) {
      this.tick = 0;
      this.dirty = false;
      this.draw();
    }
  }
  // 名前は、入らなければ少し小さく、それでも長ければ2行にする
  #fit(p) {
    const wide = (t, px) => ((this.c.font = FONT(px)), this.c.measureText(t).width);
    let size = p.k ? 34 : 38;
    let lines = [p.text];
    if (!p.k && wide(p.text, 28) > NAMEW) {
      lines = twoLines(p.text);
      size = 25;
    }
    while (size > 16 && lines.some((l) => wide(l, size) > (p.k ? 122 : NAMEW))) size--;
    const rows = lines.map((t, i) => ({ t, w: wide(t, size), y: p.y + (lines.length > 1 ? (i ? 13 : -12) : 0) }));
    return { size, rows, w: Math.max(...rows.map((r) => r.w)), all: rows.reduce((s, r) => s + r.w, 0) };
  }
  #left(p) {
    return p.k ? p.x - this.#fit(p).w : p.x;
  }
  // 筆先の位置。2行のときは、上の行を書きおえてから下の行へ
  #tip(p) {
    const f = this.#fit(p);
    let d = f.all * p.p;
    for (const r of f.rows) {
      if (d <= r.w || r === f.rows[f.rows.length - 1]) return [this.#left(p) + Math.min(d, r.w), r.y];
      d -= r.w;
    }
  }
  #local(px, py, out) {
    return out.set((px / W - 0.5) * PW, this.plane.position.y - (py / H - 0.5) * PH, 0.05);
  }
  #spark(px, py, n, color = '#ffe08a') {
    const v = this.group.localToWorld(this.#local(px, py, new THREE.Vector3()));
    this.sparks.emit(v.x, v.y, v.z, { n, color, speed: 0.25, up: 0.25, life: 0.9, size: 0.09, gravity: 0.15 });
  }

  draw() {
    const c = this.c;
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#24443f');
    bg.addColorStop(1, '#1a322f');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.025)';
    for (let i = 0; i < 9; i++) c.fillRect(40 + i * 105, 20 + ((i * 53) % 90), 150, 520);
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.fillStyle = '#ffe2a3';
    c.font = '700 48px "Kaisei Decol", serif';
    c.fillText(t('boardTitle'), W / 2, 58);
    c.font = '600 25px "Klee One", "Zen Maru Gothic", sans-serif';
    c.fillStyle = '#b9d2c8';
    c.fillText(t('boardSub', TOTAL), W / 2, 105);
    if (this.goal) c.fillText(this.goal, W / 2, H - 32, W - 40);
    c.strokeStyle = 'rgba(255,226,163,.35)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(W / 2, 140);
    c.lineTo(W / 2, H - 62);
    c.stroke();
    c.textAlign = 'left';
    for (const row of this.rows) {
      if (!row) continue;
      for (const p of row.parts) {
        if (!p.text || p.st === 'wait') continue;
        const f = this.#fit(p);
        const x = this.#left(p);
        c.font = FONT(f.size);
        const color = p.k ? '#ffe08a' : '#f7faf6';
        if (p.st === 'fade') {
          const all = [...p.text].length;
          let i = 0;
          for (const r of f.rows) {
            let cx = x;
            for (const ch of r.t) {
              const t = Math.min(1, Math.max(0, (1 - p.a) * 1.7 - (i / all) * 0.7));
              c.globalAlpha = 1 - t;
              c.fillStyle = t > 0 ? '#cfe9ff' : color;
              c.fillText(ch, cx + Math.sin(i * 2.1 + t * 4) * 7 * t, r.y - t * 24);
              cx += c.measureText(ch).width;
              i++;
            }
          }
          c.globalAlpha = 1;
          continue;
        }
        let left = f.all * p.p;
        for (const r of f.rows) {
          const w = Math.min(r.w, left);
          left -= r.w;
          if (w <= 0) break;
          c.save();
          if (w < r.w) {
            c.beginPath();
            c.rect(x - 6, r.y - 30, w + 6, 60);
            c.clip();
            const g = c.createLinearGradient(x + w - 90, 0, x + w, 0);
            g.addColorStop(0, color);
            g.addColorStop(1, '#ffd24a');
            c.fillStyle = g;
            c.shadowColor = '#ffcf5a';
            c.shadowBlur = 14;
          } else c.fillStyle = color;
          c.fillText(r.t, x, r.y);
          c.restore();
        }
      }
    }
    this.map.needsUpdate = true;
  }
}
