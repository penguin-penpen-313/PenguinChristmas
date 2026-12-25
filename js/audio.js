// 音はすべてその場で合成する(音源ファイルなし)。曲は著作権の切れたドイツのクリスマスキャロル。
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => {
  const m = /^([A-G])(b|#)?(\d)$/.exec(n);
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
  toggle() {
    this.on = !this.on;
    localStorage.setItem('penguin-market-sound', this.on ? 'on' : 'off');
    if (this.out) this.out.gain.setTargetAtTime(this.on ? 1 : 0, this.ctx.currentTime, 0.05);
    return this.on;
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
    else if (name === 'miss') this.#noise(t, 0.12, 300, 0.14);
    else if (name === 'pop') this.#noise(t, 0.07, 1400, 0.3);
    else if (name === 'hit') {
      this.#noise(t, 0.05, 2400, 0.2);
      seq([['E6', 0.02]], 0.12, 0.35);
    } else if (name === 'tap') seq([['A5', 0]], 0.05, 0.12);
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
    s.connect(f).connect(g).connect(this.out);
    s.start(t);
  }
}
