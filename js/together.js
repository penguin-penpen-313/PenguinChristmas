import * as THREE from '../vendor/three.min.js';
import { SONGS, line } from './songs.js';
import { SIZE, TRUNK, treeRadius } from './tree3d.js';
import { clamp } from './util.js';

// みんなでやると起きること。ツリーのそばでいっしょにジャンプするとツリーの雪が落ち、楽器のおもちゃを近くで鳴らすと曲になる。
// しぐさに付いてくる「した時刻」(サーバーの時計)だけで各自の画面が判定するので、追加の通信はしない。
// key=だれか p=そのペンギン at / now=時刻(ミリ秒)

const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- みんなでジャンプ ----------
const SAME = 1200; // この間にとべば「同時」
const LATE = 1500; // 通信のおくれを待って、ここで人数を数える
const REACH = 7;
const BESIDE = 2.5; // ツリーの柵からこの距離(メートル)までのジャンプだけを数える
const REST = 4000; // 雪がまた積もるまで
const CLUMPS = 150;
export class SnowFall {
  // onfall(いっしょにとんだ人の key の一覧)
  constructor(tree, scene, sparks, onfall) {
    Object.assign(this, { tree, sparks, onfall, hops: [], last: -1e15, t: 9, power: 0 });
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#f1f6ff', emissive: '#5d6f9c' }), CLUMPS);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.list = [];
    this.o = new THREE.Object3D();
  }
  jump(key, p, at) {
    if (Math.hypot(p.x, p.z) > TRUNK.r + BESIDE) return;
    this.hops.push({ key, p, at, x: p.x, z: p.z });
  }
  clear() {
    this.hops.length = this.list.length = 0;
    this.mesh.visible = false;
    this.t = 9;
  }
  #count(now) {
    this.hops.sort((a, b) => a.at - b.at);
    this.hops = this.hops.filter((o) => now - o.at < LATE * 3); // ゲーム中などに、たまった古い分は捨てる
    while (this.hops.length && now >= this.hops[0].at + LATE) {
      const h = this.hops[0];
      const group = this.hops.filter((o) => o.at - h.at <= SAME && near(o, h) < REACH);
      const who = [...new Set(group.map((o) => o.key))];
      if (who.length > 1) {
        this.hops = this.hops.filter((o) => !group.includes(o));
        if (h.at - this.last < REST) continue;
        this.last = h.at;
        this.#fall(who.length);
        this.onfall(who);
      } else this.hops.shift();
    }
  }
  #fall(n) {
    this.power = clamp(0.3 + n * 0.1, 0.4, 1);
    this.t = 0;
    this.list = Array.from({ length: Math.round(CLUMPS * this.power) }, () => {
      const y = SIZE.h * (0.16 + 0.78 * Math.random() ** 1.4);
      const a = Math.random() * Math.PI * 2;
      const r = treeRadius(y) + 0.12;
      const out = 0.25 + Math.random() * 0.75;
      return { x: Math.sin(a) * r, y, z: Math.cos(a) * r, vx: Math.sin(a) * out, vz: Math.cos(a) * out, vy: 0.5, wait: Math.random() * 0.7, s: (0.05 + Math.random() * 0.1) * (0.6 + SIZE.sw * 0.5), spin: Math.random() * 6 };
    });
    this.mesh.visible = true;
  }
  update(dt, now) {
    if (this.hops.length) this.#count(now);
    if (this.t > 1.2 && !this.list.length) {
      this.mesh.visible = false;
      this.tree.crown.rotation.y = 0;
      return;
    }
    this.t += dt;
    // 枝がぶるっとふるえて、粉雪が舞う
    this.tree.crown.rotation.y = this.t < 1 ? Math.sin(this.t * 34) * 0.03 * (1 - this.t) * this.power : 0;
    if (this.t < 1.2) {
      for (let i = Math.floor(dt * 150 * this.power + Math.random()); i > 0; i--) {
        const y = SIZE.h * (0.15 + 0.8 * Math.random() ** 1.3);
        const a = Math.random() * Math.PI * 2;
        const r = treeRadius(y) + 0.2;
        this.sparks.emit(Math.sin(a) * r, y, Math.cos(a) * r, { n: 2, color: '#a9c2ee', speed: 0.4, up: -0.1, life: 2.6, size: 0.26, spread: 0.5, gravity: 0.45 });
      }
    }
    const { o } = this;
    this.list = this.list.filter((c) => {
      if ((c.wait -= dt) > 0) return true;
      c.vy = Math.max(-2.6, c.vy - 4.2 * dt);
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      if (c.y > 0.04) return true;
      this.sparks.emit(c.x, 0.06, c.z, { n: 3, color: '#dfeaff', speed: 0.5, up: 0.35, life: 0.6, size: 0.15, spread: 0.1, gravity: 1.4 });
      return false;
    });
    this.list.forEach((c, i) => {
      o.position.set(c.x, c.y, c.z);
      o.rotation.set(c.spin, c.spin + this.t * 2, 0);
      o.scale.set(c.s * 1.2, c.s * 0.8, c.s);
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    });
    this.mesh.count = this.list.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------- 合奏 ----------
// 楽器になるおもちゃ [音色(songs.js の VOICES), できるパート(得意な順)]
export const PARTS = {
  __proto__: null,
  trommel: ['drum', ['drum']],
  schellen: ['jingle', ['drum']],
  murmel: ['shaker', ['drum']],
  triangel: ['triangle', ['drum']],
  tamburin: ['tambourine', ['drum']],
  rassel: ['shaker', ['drum']],
  kuhgl: ['cowbell', ['drum']],
  pfeife: ['flute', ['melody', 'chorus']],
  spieluhr: ['box', ['melody', 'chorus']],
  karus: ['box', ['melody', 'chorus']],
  xylo: ['xylo', ['melody', 'chorus']],
  geige: ['violin', ['melody', 'chorus']],
  trompete: ['trumpet', ['melody', 'chorus']],
  mundh: ['harmonica', ['melody', 'chorus']],
  glocke: ['bells', ['chorus', 'melody']],
  windsp: ['chimes', ['chorus', 'melody']],
  akko: ['accordion', ['melody', 'chorus', 'bass']],
  gitarre: ['guitar', ['chorus', 'melody', 'bass']],
  harfe: ['harp', ['chorus', 'melody', 'bass']],
  tuba: ['tuba', ['bass', 'melody']],
  cello: ['cello', ['bass', 'melody']],
};
export const ROLES = ['drum', 'bass', 'melody', 'chorus'];
const WORTH = [30, 40, 100, 25]; // そのパートがいるときの、曲のよさ
const HUE = { drum: '#ffd97a', bass: '#8fdcff', melody: '#ff8fa8', chorus: '#a8f0b0' }; // 頭の上の音符の色

// いまいる楽器で、いちばんいい組み合わせに分ける。list = [[できるパート], …](始めた順)。戻り値はパートの名前のならび。
// 歌がかならず入り、できるだけ多くのパートがそろうように。5人からは重なってよく、少ないパートへ回る
export function arrange(list) {
  let best = new Map([[0, { v: 0, pick: [] }]]); // もうそろったパートの組 → いちばんいい分け方
  for (const [n, can] of list.entries()) {
    const next = new Map();
    for (const [mask, s] of best) can.forEach((role, i) => {
      const bit = 1 << ROLES.indexOf(role);
      const v = s.v + (mask & bit ? -4 : WORTH[ROLES.indexOf(role)]) - i * 3 - (role === 'melody' ? n * 0.01 : 0); // 迷ったら、先に始めた人が歌
      const old = next.get(mask | bit);
      if (!old || v > old.v) next.set(mask | bit, { v, pick: [...s.pick, role] });
    });
    best = next;
  }
  const { pick } = [...best.values()].sort((a, b) => b.v - a.v)[0];
  const count = (role) => pick.filter((x) => x === role).length;
  list.forEach((can, i) => {
    const few = [...can].sort((a, b) => count(a) - count(b))[0];
    if (count(pick[i]) - count(few) > 1) pick[i] = few;
  });
  return pick;
}
const WAIT = 7000; // 鳴らしてから、相手を待つ時間
const CLOSE = 4; // いっしょに始められる近さ
const JOIN = 6; // 途中から入れる近さ
const HEAR = 11; // 聞こえる遠さ
const LEAD = 700; // 2人そろってから曲が始まるまで
const AHEAD = 0.35; // 音を前もって予約しておく秒数
const NOTES = 28;

function noteTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 96;
  const c = cv.getContext('2d');
  const draw = (w) => {
    c.lineWidth = w;
    c.beginPath();
    c.ellipse(36, 72, 15, 11, -0.4, 0, 7);
    c.moveTo(49, 70);
    c.lineTo(49, 16);
    c.quadraticCurveTo(54, 32, 72, 42);
    c.stroke();
  };
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = '#1b2547';
  draw(17);
  c.strokeStyle = c.fillStyle = '#fff';
  draw(7);
  c.beginPath();
  c.ellipse(36, 72, 15, 11, -0.4, 0, 7);
  c.fill();
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export class Band {
  // app = { onstart(band), onend(band), onrole(band, 人): 受けもちが変わった }
  constructor(scene, audio, app) {
    Object.assign(this, { audio, app, bands: [], recent: new Map(), next: 0 });
    const map = noteTexture();
    this.notes = Array.from({ length: NOTES }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false }));
      s.visible = false;
      scene.add(s);
      return { s, t: 9 };
    });
  }
  clear() {
    this.bands.length = 0;
    this.recent.clear();
    this.audio.duck(false);
    for (const n of this.notes) n.s.visible = false;
  }
  of(key) {
    return this.bands.find((b) => b.members.has(key));
  }
  // (x, z) の人が入れる合奏
  around(p, now) {
    return this.bands.find((b) => near(b, p) < JOIN && now < b.end - 1500);
  }
  // だれかが楽器を鳴らした。hush はそのおもちゃだけの音を止める関数
  play(key, p, item, at, now, hush) {
    const me = { p, item, at, hush };
    this.of(key)?.members.delete(key);
    for (const [k, r] of this.recent) if (at - r.at > WAIT || !r.p.root.parent) this.recent.delete(k);
    this.recent.set(key, me);
    const on = this.around(p, now);
    if (on) {
      this.#add(on, key, me);
      return this.#cast(on);
    }
    // もう歩きだした人や、別のしぐさをしている人は、数えない
    const all = [...this.recent].filter(([k, r]) => k === key || (!this.of(k) && near(r.p, p) < CLOSE && r.p.speed < 0.3 && (!r.p.act || r.p.act.kind === 'toy')));
    if (all.length < 2) return;
    const start = Math.max(...all.map(([, r]) => r.at)) + LEAD;
    const song = SONGS[Math.floor(start / 1000) % SONGS.length];
    const b = { start, song, end: start + song.sec * 1000, members: new Map(), done: 0, beat: -1, x: 0, z: 0 };
    for (const [, r] of all) {
      b.x += r.p.x / all.length;
      b.z += r.p.z / all.length;
    }
    if (now > b.end - 1500) return;
    this.bands.push(b);
    for (const [k, r] of all) this.#add(b, k, r);
    this.#cast(b);
    this.app.onstart(b);
  }
  #add(b, key, m) {
    m.hush?.();
    m.hush = null;
    if (m.p.act?.kind !== 'toy') m.p.play('toy', m.item, m.p.heading);
    b.members.set(key, m);
  }
  // パートを分けなおす。人の出入りのたびに。始めた時刻の順なので、どの画面でも同じ分け方になる
  #cast(b) {
    const L = [...b.members.values()].sort((x, y) => x.at - y.at);
    if (!L.length) return;
    const n = {};
    arrange(L.map((m) => PARTS[m.item][1])).forEach((role, i) => {
      const old = L[i].role;
      L[i].role = role;
      L[i].nth = n[role] = (n[role] ?? -1) + 1;
      if (old && old !== role) this.app.onrole(b, L[i]);
    });
  }
  // ear=聞いている人(いなければ null) mine=自分の key
  update(dt, now, ear, mine) {
    let [best, vol] = [null, 0];
    for (const b of [...this.bands]) {
      const { size } = b.members;
      for (const [key, m] of b.members) {
        const { p } = m;
        if (p.speed > 0.3 && p.act?.kind === 'toy') p.stopAct();
        if (!p.root.parent || p.act?.kind !== 'toy') b.members.delete(key);
        else p.act.dur = Math.max(p.act.dur, p.act.t + 1); // 曲が終わるまで鳴らしつづける
      }
      if (b.members.size && b.members.size !== size) this.#cast(b);
      if (now >= b.end || !b.members.size) {
        this.bands.splice(this.bands.indexOf(b), 1);
        if (now >= b.end) {
          for (const [key, m] of b.members) {
            m.p.play('bow');
            this.recent.delete(key);
          }
          this.app.onend(b);
        }
        continue;
      }
      const v = !ear ? 0 : b.members.has(mine) ? 1 : clamp(1.15 - near(b, ear) / HEAR, 0, 0.9);
      if (v > vol) [best, vol] = [b, v];
      const beat = Math.floor(((now - b.start) / 1000) * (b.song.bpm / 60));
      if (beat > b.beat && beat >= 0) {
        b.beat = beat;
        const each = Math.min(0.75, 4 / b.members.size);
        for (const m of b.members.values()) if (Math.random() < each) this.#note(m);
      }
    }
    this.audio.duck(vol > 0.12);
    for (const b of this.bands) this.#sound(b, now, b === best ? vol : 0);
    for (const n of this.notes) {
      if (!n.s.visible) continue;
      n.t += dt;
      const k = n.t / 1.7;
      n.s.visible = k < 1;
      n.s.position.set(n.x + Math.sin(n.t * 4 + n.a) * 0.12, n.y + n.t * 0.55, n.z);
      n.s.scale.setScalar(0.34 * clamp(n.t * 7, 0.01, 1));
      n.s.material.opacity = clamp((1 - k) * 2.5, 0, 1);
      n.s.material.rotation = Math.sin(n.t * 4 + n.a) * 0.25;
    }
  }
  #note({ p, role }) {
    const n = this.notes[this.next++ % NOTES];
    const a = Math.random() * Math.PI * 2;
    Object.assign(n, { t: 0, a, x: p.x + Math.sin(a) * 0.45, y: 1.05 + Math.random() * 0.25, z: p.z + Math.cos(a) * 0.45 });
    n.s.material.color.set(HUE[role]);
    n.s.visible = true;
  }
  // 曲のうち、これから AHEAD 秒ぶんの音を予約する
  #sound(b, now, vol) {
    const pos = (now - b.start) / 1000;
    const from = Math.max(b.done, pos - 0.02);
    const to = pos + AHEAD;
    if (to <= from) return;
    b.done = to;
    if (vol <= 0.02) return;
    // 鳴るのは、いま持っている楽器の、受けもったパートだけ。同じ音色で同じパートの人は、少し大きくして1つにまとめる
    const layers = new Map();
    for (const m of b.members.values()) {
      const voice = PARTS[m.item][0];
      const id = `${m.role}/${voice}/${m.nth % 2}`;
      const o = layers.get(id) || { m, voice, n: 0 };
      o.n++;
      layers.set(id, o);
    }
    const soft = Math.min(1, 1.5 / Math.sqrt(layers.size)); // 大人数でも、音が割れないように
    for (const { m, voice, n } of layers.values()) {
      const loud = vol * soft * 1.25 * (1 + 0.15 * Math.min(3, n - 1));
      for (const e of line(b.song, m.role, voice, m.nth)) {
        if (e.at >= to) break;
        if (e.at >= from) this.audio.note(e.kind, e.f, Math.max(0, e.at - pos), e.len, e.v * loud);
      }
    }
  }
}
