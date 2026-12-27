// 音はすべてその場で合成する(音源ファイルなし)。広場の曲は著作権の切れたドイツのクリスマスキャロル。
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => {
  const m = /^([A-G])([b#])?(\d)$/.exec(n);
  return 440 * 2 ** ((NOTE[m[1]] + (m[2] === 'b' ? -1 : m[2] ? 1 : 0) + (m[3] - 4) * 12 - 9) / 12);
};
const parse = (s) => s.trim().split(/\s+/).map((t) => {
  const [n, d] = t.split(':');
  return [n === 'r' ? null : n, +d];
});

const TB_A = 'C4:.5 F4:.75 F4:.25 F4:1 G4:1 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 Bb4:1 E4:1 G4:1 F4:1 r:.5';
const TB_B = 'C5:.5 C5:.5 A4:.5 D5:1.5 C5:.5 C5:.5 Bb4:.5 Bb4:1.5 Bb4:.5 Bb4:.5 G4:.5 C5:1.5 Bb4:.5 Bb4:.5 A4:.5 A4:1 r:.5';
const SN_1 = 'G4:1.5 A4:.5 G4:1 E4:3';
const SN_3 = 'A4:2 A4:1 C5:1.5 B4:.5 A4:1';
const SONGS = [
  // もみの木 O Tannenbaum
  { bpm: 88, lead: 0.5, tune: parse([TB_A, TB_A, TB_B, TB_A].join(' ')), bass: ['F3', 'F3', 'C3', 'F3', 'F3', 'F3', 'C3', 'F3', 'Bb2', 'C3', 'C3', 'F3', 'F3', 'F3', 'C3', 'F3'] },
  // きよしこの夜 Stille Nacht
  { bpm: 82, lead: 0, tune: parse([SN_1, SN_1, 'D5:2 D5:1 B4:3 C5:2 C5:1 G4:3', SN_3, SN_1, SN_3, SN_1, 'D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:6'].join(' ')), bass: ['C3', 'C3', 'C3', 'C3', 'G2', 'G2', 'C3', 'C3', 'F3', 'F3', 'C3', 'C3', 'F3', 'F3', 'C3', 'C3', 'G2', 'G2', 'C3', 'C3', 'C3', 'G2', 'C3', 'C3'] },
];

export class Audio {
  constructor() {
    this.on = localStorage.getItem('penguin-market-sound') !== 'off';
  }
  // ブラウザの決まりで、最初のタップの中で呼ぶ必要がある
  start() {
    if (this.ctx) {
      this.ctx.resume();
      return;
    }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    this.ctx = new C();
    this.out = this.ctx.createGain();
    this.out.gain.value = this.on ? 1 : 0;
    this.out.connect(this.ctx.destination);
    this.to = this.out; // いま作っている音の行き先
    this.music = this.ctx.createGain();
    this.music.gain.value = 0.5;
    const echo = this.ctx.createDelay(1);
    echo.delayTime.value = 0.31;
    const fb = this.ctx.createGain();
    fb.gain.value = 0.3;
    this.music.connect(this.out);
    this.music.connect(echo).connect(fb).connect(echo);
    fb.connect(this.out);
    this.song = 0;
    this.#play();
    document.addEventListener('visibilitychange', () => (document.hidden ? this.ctx.suspend() : this.ctx.resume()));
  }
  // 合奏のあいだは、広場の曲をひかえめに
  duck(on) {
    if (!this.ctx || this.ducked === on) return;
    this.ducked = on;
    this.music.gain.cancelScheduledValues(this.ctx.currentTime);
    this.music.gain.setTargetAtTime(on ? 0.02 : 0.5, this.ctx.currentTime, on ? 0.25 : 0.9);
  }
  toggle() {
    this.on = !this.on;
    localStorage.setItem('penguin-market-sound', this.on ? 'on' : 'off');
    if (this.out) this.out.gain.setTargetAtTime(this.on ? 1 : 0, this.ctx.currentTime, 0.05);
    return this.on;
  }
  // 教会の鐘を n 回。鳴っているあいだは、広場の曲を少しひかえめに
  toll(n = 1) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + 0.06;
    for (let i = 0; i < n; i++) this.#church(t + i * 1.9);
    if (this.ducked || n < 2) return;
    this.music.gain.setTargetAtTime(0.2, t, 0.4);
    this.music.gain.setTargetAtTime(0.5, t + n * 1.9 + 1, 1);
  }
  // 鐘の音は、ずれた倍音の重なり。低い音ほど長くのこる
  #church(when) {
    for (const [k, v, len] of [[0.5, 0.13, 5.5], [1, 0.12, 4.4], [1.19, 0.1, 3.6], [1.5, 0.05, 2.6], [2, 0.12, 2.8], [2.52, 0.05, 1.7], [3.01, 0.045, 1.2], [4.17, 0.03, 0.8], [5.4, 0.018, 0.5]]) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.frequency.value = 262 * k;
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(v, when + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, when + len);
      o.connect(g).connect(this.out);
      o.start(when);
      o.stop(when + len + 0.05);
    }
  }
  // オルゴール風の1音
  #bell(freq, when, vol, len, dest = this.music) {
    for (const [k, v, l] of [[1, 1, 1], [3.01, 0.22, 0.45], [6.1, 0.07, 0.2]]) {
      if (freq * k > 16000) continue;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.frequency.value = freq * k;
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(vol * v, when + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, when + len * l);
      o.connect(g).connect(dest);
      o.start(when);
      o.stop(when + len * l + 0.02);
    }
  }
  #play() {
    const s = SONGS[this.song++ % SONGS.length];
    const beat = 60 / s.bpm;
    const events = [];
    let t = 0;
    for (const [n, d] of s.tune) {
      if (n) events.push([t, hz(n) * 2, 0.15, 1.6]);
      t += d;
    }
    s.bass.forEach((n, i) => {
      const at = s.lead + i * 3;
      if (at >= t) return;
      events.push([at, hz(n), 0.1, 2.2], [at + 1, hz(n) * 1.5, 0.045, 1.3], [at + 2, hz(n) * 2, 0.045, 1.3]);
    });
    events.sort((a, b) => a[0] - b[0]);
    let start = this.ctx.currentTime + 0.4;
    let i = 0;
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      const now = this.ctx.currentTime;
      while (i < events.length && start + events[i][0] * beat < now + 0.6) {
        const [at, f, v, l] = events[i++];
        this.#bell(f, Math.max(now, start + at * beat), v, l);
      }
      if (i >= events.length && now > start + t * beat + 3) this.#play();
    }, 200);
  }
  fx(name) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime;
    const seq = (list, vol = 0.16, len = 0.5) => list.forEach(([n, d]) => this.#bell(hz(n), t + d, vol, len, this.out));
    if (name === 'coin') seq([['B5', 0], ['E6', 0.07]], 0.1, 0.4);
    else if (name === 'buy') seq([['G5', 0], ['C6', 0.08], ['E6', 0.16]], 0.12, 0.5);
    else if (name === 'get') seq([['C5', 0], ['E5', 0.1], ['G5', 0.2], ['C6', 0.3], ['E6', 0.42]], 0.16, 0.9);
    else if (name === 'all') seq(['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6', 'G6'].map((n, i) => [n, i * 0.14]), 0.17, 1.4);
    else if (name === 'clink') seq([['E7', 0], ['B7', 0.015], ['G6', 0.12], ['C7', 0.2]], 0.12, 0.8);
    else if (name === 'grow') seq(['G5', 'B5', 'D6', 'G6', 'B6', 'D7'].map((n, i) => [n, i * 0.09]), 0.12, 1.1);
    else if (name === 'mood') seq(['E5', 'B5', 'F#6', 'G#6', 'B6'].map((n, i) => [n, i * 0.22]), 0.07, 1.8);
    else if (name === 'snow') seq(['B6', 'F#6', 'D#6', 'G#6', 'C#6', 'F#6'].map((n, i) => [n, i * 0.34]), 0.055, 2.2);
    else if (name === 'market') seq([['C6', 0], ['G5', 0.18], ['E6', 0.36], ['C6', 0.54]], 0.12, 1.2);
    else if (name === 'snowfall') {
      this.#noise(t, 0.7, 420, 0.42);
      this.#noise(t + 0.45, 0.9, 260, 0.3);
      seq(['E7', 'C7', 'G6', 'A6', 'E6'].map((n, i) => [n, 0.1 + i * 0.13]), 0.045, 1.2);
    } else if (name === 'jump') this.#glide(330, 720, t, 0.16, 0.1);
    else if (name === 'pat') {
      this.#noise(t, 0.13, 520, 0.34);
      seq([['E6', 0.03]], 0.04, 0.2);
    }
    else if (name === 'say') seq([['A5', 0], ['D6', 0.06]], 0.045, 0.16);
    else if (name === 'count') seq([['A5', 0]], 0.13, 0.3);
    else if (name === 'shutter') {
      this.#noise(t, 0.03, 3600, 0.4);
      this.#noise(t + 0.07, 0.05, 2200, 0.34);
    }
    else if (name === 'win') seq([['G5', 0], ['C6', 0.07], ['E6', 0.14], ['G6', 0.21], ['C7', 0.3]], 0.14, 0.7);
    else if (name === 'boss') seq([['D4', 0], ['D4', 0.16], ['A#4', 0.32]], 0.2, 0.5);
    else if (name === 'bell') seq([['E6', 0], ['E7', 0.01], ['B6', 0.02], ['E6', 0.42], ['E7', 0.43]], 0.2, 1.6);
    else if (name === 'tick') this.#noise(t, 0.025, 2600, 0.16);
    else if (name === 'splash') this.#noise(t, 0.16, 700, 0.2);
    else if (name === 'crack') {
      for (const d of [0, 0.05, 0.08]) this.#noise(t + d, 0.04, 3400, 0.26);
    } else if (name === 'can') {
      this.#noise(t, 0.06, 1800, 0.22);
      seq([['F#6', 0], ['C7', 0.05]], 0.06, 0.16);
    } else if (name === 'bonk') {
      this.#noise(t, 0.09, 240, 0.4);
      seq([['A4', 0]], 0.12, 0.18);
    }
    else if (name === 'vanish') seq(['E7', 'C7', 'A6', 'G6', 'E6', 'C6'].map((n, i) => [n, i * 0.13]), 0.06, 1.2);
    else if (name === 'sleigh') for (let i = 0; i < 16; i++) seq([['E7', i * 0.17], ['A7', i * 0.17 + 0.02]], 0.05 * Math.sin(((i + 1) / 17) * Math.PI) + 0.01, 0.22);
    else if (name === 'miss') this.#noise(t, 0.12, 300, 0.14);
    else if (name === 'pop') this.#noise(t, 0.07, 1400, 0.3);
    else if (name === 'hit') {
      this.#noise(t, 0.05, 2400, 0.2);
      seq([['E6', 0.02]], 0.12, 0.35);
    } else if (name === 'tap') seq([['A5', 0]], 0.05, 0.12);
  }
  // 高さのすべる音(小鳥のさえずりや、ゴムのはずむ音)
  #glide(from, to, when, len, vol, type = 'sine') {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, when);
    o.frequency.exponentialRampToValueAtTime(to, when + len);
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + Math.min(0.03, len * 0.3));
    g.gain.linearRampToValueAtTime(0, when + len);
    o.connect(g).connect(this.to);
    o.start(when);
    o.stop(when + len + 0.02);
  }
  // 合奏の1音(songs.js の event)。wait=いまから何秒後か
  note(kind, f, wait, len, vol) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return;
    this.#sound(kind, f, this.ctx.currentTime + wait, len, vol);
  }
  // のこぎり波をフィルターに通した、のびる音。from と to は、フィルターのひらきぐあい(高さの何倍か)
  #bow(f, t, len, vol, { attack, from, to, shake = 0 }) {
    const g = this.ctx.createGain();
    const cut = this.ctx.createBiquadFilter();
    cut.type = 'lowpass';
    cut.frequency.setValueAtTime(Math.min(12000, f * from), t);
    cut.frequency.linearRampToValueAtTime(Math.min(12000, f * to), t + attack * 1.5);
    const end = t + Math.max(len, attack + 0.06);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol * 0.85, Math.max(t + attack, end - 0.07));
    g.gain.linearRampToValueAtTime(0, end);
    cut.connect(g).connect(this.to);
    for (const k of [1, 1.004]) {
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f * k;
      if (shake && len > 0.25) {
        const v = this.ctx.createOscillator();
        const a = this.ctx.createGain();
        v.frequency.value = 5.6;
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(f * shake, t + 0.3);
        v.connect(a).connect(o.frequency);
        v.start(t);
        v.stop(end + 0.02);
      }
      o.connect(cut);
      o.start(t);
      o.stop(end + 0.02);
    }
  }
  // はじいてへる音。[何倍の高さ, 大きさ, 長さ] の重なり
  #ping(f, t, len, vol, list) {
    for (const [k, v, l] of list) {
      if (f * k > 14000) continue;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.frequency.value = f * k;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * v, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len * l + 0.05);
      o.connect(g).connect(this.to);
      o.start(t);
      o.stop(t + len * l + 0.07);
    }
  }
  #sound(kind, f, t, len, vol) {
    if (kind === 'bell') this.#bell(f, t, vol, len, this.to);
    else if (kind === 'pluck') {
      this.#ping(f, t, Math.max(0.7, len), vol, [[1, 0.8, 1], [2, 0.5, 0.7], [3, 0.3, 0.45], [4, 0.16, 0.32], [5.01, 0.1, 0.22]]);
      this.#noise(t, 0.02, 2400, vol * 0.5);
    } else if (kind === 'wood') this.#ping(f, t, 0.34, vol, [[1, 1, 1], [3.98, 0.32, 0.35], [9.2, 0.12, 0.14]]);
    else if (kind === 'ting') this.#ping(4300, t, 1.1, vol, [[1, 0.6, 1], [1.53, 0.5, 0.8], [2.18, 0.3, 0.6]]);
    else if (kind === 'string') this.#bow(f, t, len, vol, { attack: 0.07, from: 2.2, to: 5, shake: 0.006 });
    else if (kind === 'brass') this.#bow(f, t, len, vol, { attack: 0.035, from: 1.4, to: 6.5 });
    else if (kind === 'flute') {
      this.#glide(f * 0.985, f, t, len, vol);
      this.#glide(f * 2, f * 2.003, t, len, vol * 0.18);
      this.#noise(t, Math.min(0.09, len), f * 2, vol * 0.5);
    } else if (kind === 'reed') for (const k of [1, 1.007]) this.#glide(f * k, f * k * 1.001, t, len, vol, 'sawtooth');
    else if (kind === 'jingle') for (const [k, d] of [[2637, 0], [3520, 0.012], [4435, 0.02]]) this.#bell(k, t + d, vol, 0.24, this.to);
    else if (kind === 'shake') this.#noise(t, 0.05, 3600, vol);
    else if (kind === 'low') {
      this.#glide(150, 62, t, 0.2, vol * 0.5);
      this.#noise(t, 0.12, 190, vol);
    } else this.#noise(t, 0.06, 420, vol);
  }
  // おもちゃの音(toys.js の sound)。vol=1 が自分、はなれた人のものは小さく。戻り値は、途中で止める関数
  toy(name, vol = 1) {
    if (!this.ctx || !this.on || vol <= 0.02) return null;
    const g = this.ctx.createGain();
    g.connect(this.out);
    this.to = g;
    this.#toy(name, vol);
    this.to = this.out;
    return () => g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
  }
  #toy(name, vol) {
    const t = this.ctx.currentTime + 0.12;
    const bells = (list, v, len) => list.forEach(([n, d]) => this.#bell(hz(n), t + d, v * vol, len, this.to));
    const times = (n, step, f) => Array.from({ length: n }, (_, i) => f(t + i * step, i));
    // 「もみの木」の出だし
    const tune = [['C5', 0], ['F5', 0.4], ['F5', 1], ['F5', 1.2], ['G5', 1.6], ['A5', 2.4], ['A5', 3], ['A5', 3.2]];
    // 楽器のおもちゃ [音色, 高さの倍率, 大きさ]
    const solo = { guitar: ['pluck', 0.5, 0.2], harp: ['pluck', 1, 0.17], violin: ['string', 1, 0.055], cello: ['string', 0.25, 0.1], trumpet: ['brass', 0.5, 0.075], tuba: ['brass', 0.25, 0.12], xylo: ['wood', 1, 0.18], harmonica: ['reed', 1, 0.034] }[name];
    if (solo) {
      for (const [n, d] of tune) this.#sound(solo[0], hz(n) * solo[1], t + d * 1.1, d === 1 || d === 3 ? 0.2 : 0.42, solo[2] * vol);
      if (name === 'guitar') for (const [d, list] of [[0.44, ['F3', 'A3', 'C4']], [1.76, ['C3', 'E3', 'Bb3']], [2.64, ['F3', 'C4', 'F4']]]) list.forEach((n, i) => this.#sound('pluck', hz(n), t + d + i * 0.03, 1.4, 0.07 * vol));
    } else if (name === 'triangle') times(5, 0.72, (w, i) => this.#sound('ting', 0, w, 1, (i % 2 ? 0.05 : 0.09) * vol));
    else if (name === 'tambourine') times(14, 0.25, (w, i) => (this.#sound('jingle', 0, w, 0.2, (i % 2 ? 0.03 : 0.055) * vol), i % 4 === 0 && this.#sound('tap', 0, w, 0.1, 0.3 * vol)));
    else if (name === 'cowbell') times(8, 0.4, (w, i) => [562, 845].forEach((f) => this.#glide(f * (i % 2 ? 1.12 : 1), f * (i % 2 ? 1.12 : 1) * 0.99, w, 0.16, 0.06 * vol, 'square')));
    else if (name === 'cuckoo') times(3, 1.2, (w) => (this.#glide(660, 655, w, 0.26, 0.12 * vol, 'sine'), this.#glide(523, 519, w + 0.4, 0.42, 0.12 * vol, 'sine')));
    else if (name === 'march') times(16, 0.25, (w, i) => this.#noise(w, i % 4 ? 0.05 : 0.09, i % 4 ? 1500 : 700, (i % 4 ? 0.14 : 0.24) * vol));
    else if (name === 'bird') {
      for (const d of [0, 0.75, 1.35, 2.2]) for (let i = 0; i < 4; i++) this.#glide(1900 + i * 130, 2700 + (i % 2) * 500, t + d + i * 0.11, 0.09, 0.11 * vol);
    } else if (name === 'breath') times(3, 0.95, (w) => this.#noise(w, 0.6, 900, 0.16 * vol));
    else if (name === 'call') times(4, 0.7, (w, i) => this.#glide(i % 2 ? 520 : 440, i % 2 ? 430 : 560, w, 0.24, 0.1 * vol, 'triangle'));
    else if (name === 'jingle') times(16, 0.19, (w, i) => bells([['E7', w - t], ['A7', w - t + 0.02], ['C#7', w - t + 0.03]], i % 2 ? 0.03 : 0.055, 0.25));
    else if (name === 'bell') bells([0, 0.75, 1.5, 2.25].flatMap((d) => [['E6', d], ['E7', d + 0.01], ['B6', d + 0.02]]), 0.11, 1.4);
    else if (name === 'chime') bells(['E7', 'B6', 'G#6', 'C#7', 'F#6', 'B7', 'E6'].map((n, i) => [n, i * 0.42 + (i % 3) * 0.08]), 0.07, 1.6);
    else if (name === 'rattle') times(16, 0.19, (w, i) => this.#noise(w, 0.05, 3200 + (i % 3) * 700, 0.16 * vol));
    else if (name === 'musicbox') bells(tune.map(([n, d]) => [n.replace('5', '6'), d * 1.35]), 0.12, 1.5);
    else if (name === 'accordion') {
      for (const [n, d] of tune) for (const k of [1, 1.006, 0.5]) this.#glide(hz(n) * k, hz(n) * k * 1.001, t + d * 1.1, d === 1 || d === 3 ? 0.2 : 0.42, 0.035 * vol, 'sawtooth');
    } else if (name === 'drum') times(14, 0.25, (w, i) => this.#noise(w, i % 4 ? 0.06 : 0.12, i % 4 ? 420 : 190, (i % 4 ? 0.26 : 0.5) * vol));
    else if (name === 'thump') times(2, 1.5, (w) => (this.#noise(w + 0.9, 0.16, 120, 0.9 * vol), this.#glide(180, 60, w + 0.9, 0.16, 0.3 * vol)));
    else if (name === 'puck') {
      // こつこつ運んで、すーっとすべらせる(toys.js の dribble と同じ拍)
      times(6, 0.52, (w, i) => this.#noise(w + 0.14, 0.04, i % 2 ? 1250 : 1000, 0.3 * vol));
      this.#noise(t + 2.98, 0.6, 1900, 0.16 * vol);
      bells([['G6', 3.6], ['C7', 3.72]], 0.06, 0.9);
    } else if (name === 'shovel') {
      times(2, 2.4, (w) => {
        this.#noise(w + 0.1, 0.7, 1500, 0.2 * vol); // ざくっとすくう
        this.#noise(w + 1.72, 0.22, 420, 0.4 * vol); // ふわっと落ちる
      });
    } else if (name === 'boing') times(6, 0.52, (w) => this.#glide(240, 480, w, 0.16, 0.12 * vol));
    else if (name === 'tick') times(14, 0.25, (w, i) => this.#noise(w, 0.025, i % 2 ? 2300 : 1700, 0.24 * vol));
    else if (name === 'crack') times(3, 1.05, (w) => [0.2, 0.25].forEach((d) => this.#noise(w + d, 0.04, 2600, 0.32 * vol)));
    else if (name === 'whirr') this.#glide(620, 300, t, 3.6, 0.03 * vol, 'triangle');
    else if (name === 'train') {
      times(2, 0.32, (w, i) => [660, 830].forEach((f) => this.#glide(f, f * 0.99, w, i ? 0.55 : 0.2, 0.05 * vol, 'triangle')));
      times(18, 0.23, (w, i) => this.#noise(w + 0.9, 0.09, 700, (i % 4 ? 0.09 : 0.18) * vol));
    } else if (name === 'quack') times(6, 0.62, (w) => this.#glide(420, 260, w, 0.14, 0.07 * vol, 'sawtooth'));
    else if (name === 'gallop') times(8, 0.52, (w) => [0, 0.11, 0.22].forEach((d) => this.#noise(w + d, 0.05, 900, 0.2 * vol)));
    else if (name === 'soft') bells([['E5', 0], ['G5', 0.18], ['C6', 0.36]], 0.07, 1.1);
  }
  #noise(t, len, freq, vol) {
    const n = Math.ceil(this.ctx.sampleRate * len);
    const b = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    s.connect(f).connect(g).connect(this.to);
    s.start(t);
  }
}
