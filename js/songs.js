// 合奏の曲。どれも著作権の切れたクリスマスの歌。tune=メロディ(音:拍) chords=和音(コード:拍) bar=1小節の拍数
const parse = (s) => s.trim().split(/\s+/).map((x) => {
  const [n, d] = x.split(':');
  return [n, +d];
});
const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (n) => {
  const m = /^([A-G])([b#])?(\d)$/.exec(n);
  return PITCH[m[1]] + (m[2] === 'b' ? -1 : m[2] ? 1 : 0) + m[3] * 12 + 12;
};
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

const JB = 'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5';
const DECK = 'C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 F4:1 E4:1 F4:2';
const DECK_C = 'F:4 F:4 C:2 F:2 C:2 F:2';
export const SONGS = [
  { ja: 'ジングルベル', en: 'Jingle Bells', de: 'Jingle Bells', bpm: 186, bar: 4,
    tune: parse(`${JB} E4:1 D4:1 D4:1 E4:1 D4:2 G4:2 ${JB} G4:1 G4:1 F4:1 D4:1 C4:4`),
    chords: parse('C:4 C:4 C:4 C:4 F:4 C:4 D:4 G:4 C:4 C:4 C:4 C:4 F:4 C:4 G:4 C:4') },
  { ja: 'おめでとうクリスマス', en: 'We Wish You a Merry Christmas', de: 'We Wish You a Merry Christmas', bpm: 164, bar: 3,
    tune: parse('r:2 D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2 D4:1 G4:1 G4:1 G4:1 F#4:2 F#4:1 G4:1 F#4:1 E4:1 D4:2 A4:1 B4:1 A4:1 G4:1 D5:1 D4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:3'),
    chords: parse('G:3 G:3 C:3 A:3 D:3 G:3 Em:3 Am:2 D:1 G:3 G:3 D:3 Em:3 D:3 G:3 D:3 Am:2 D:1 G:3') },
  { ja: 'ひいらぎかざろう', en: 'Deck the Halls', de: 'Deck the Halls', bpm: 190, bar: 4,
    tune: parse(`${DECK} ${DECK} G4:1.5 A4:.5 Bb4:1 G4:1 A4:1.5 Bb4:.5 C5:1 G4:1 A4:.5 B4:.5 C5:1 D5:.5 E5:.5 F5:1 E5:1 D5:1 C5:2 C5:1.5 Bb4:.5 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 D5:.5 D5:.5 D5:.5 D5:.5 C5:1.5 Bb4:.5 A4:1 G4:1 F4:2`),
    chords: parse(`${DECK_C} ${DECK_C} C:4 F:4 F:2 C:2 G:2 C:2 F:4 F:4 Bb:2 F:2 C:2 F:2`) },
];

// ---------- パート ----------
// 曲は4つのパートでできている: drum=リズム bass=低い音 melody=歌 chorus=ハモリや和音。
// 楽器を持った人が受けもったパートだけが、その楽器の音色で鳴る。
const triad = (c) => {
  const m = /^([A-G]b?)(m)?$/.exec(c);
  const root = midi(`${m[1]}3`);
  return [root, root + (m[2] ? 3 : 4), root + 7];
};
for (const s of SONGS) {
  s.notes = []; // 歌 { b:何拍目, d:長さ, m:高さ }
  s.steps = []; // 1拍ごとの和音 { b, first:小節か和音のはじめ, tones }
  let b = 0;
  for (const [n, d] of s.tune) {
    if (n !== 'r') s.notes.push({ b, d, m: midi(n) });
    b += d;
  }
  let c = 0;
  for (const [name, d] of s.chords) {
    for (let i = 0; i < d; i++) s.steps.push({ b: c + i, first: i === 0 || (c + i) % s.bar === 0, tones: triad(name) });
    c += d;
  }
  if (c !== b) throw new Error(`${s.en}: ${b} / ${c}`);
  s.beats = b;
  s.sec = (b * 60) / s.bpm;
}

// 楽器の音色。kind は audio.js の note。up=何半音ずらすか v=大きさ len=音をのばす拍(書かなければ、譜面の長さ)
// chorus の way: line=歌に寄りそってハモる chord=和音をきざむ arp=和音をころがす long=小節のはじめに鳴らす
export const VOICES = {
  flute: { kind: 'flute', melody: { up: 12, v: 0.1 }, chorus: { way: 'line', up: 12, v: 0.075 } },
  box: { kind: 'bell', melody: { up: 24, v: 0.12, len: 3 }, chorus: { way: 'arp', up: 24, v: 0.06, len: 3 } },
  bells: { kind: 'bell', melody: { up: 24, v: 0.1, len: 4 }, chorus: { way: 'long', up: 24, v: 0.12, len: 5 } },
  chimes: { kind: 'bell', melody: { up: 24, v: 0.08, len: 3 }, chorus: { way: 'arp', up: 36, v: 0.05, len: 3 } },
  accordion: { kind: 'reed', melody: { up: 0, v: 0.045 }, chorus: { way: 'chord', up: 0, v: 0.02 }, bass: { up: 0, v: 0.05, len: 0.9 } },
  harmonica: { kind: 'reed', melody: { up: 12, v: 0.034 }, chorus: { way: 'line', up: 12, v: 0.026 } },
  guitar: { kind: 'pluck', melody: { up: 0, v: 0.2, len: 3 }, chorus: { way: 'chord', up: 0, v: 0.085, len: 1.6 }, bass: { up: 0, v: 0.24, len: 3 } },
  harp: { kind: 'pluck', melody: { up: 12, v: 0.16, len: 4 }, chorus: { way: 'arp', up: 12, v: 0.12, len: 4 }, bass: { up: 0, v: 0.22, len: 4 } },
  violin: { kind: 'string', melody: { up: 12, v: 0.055 }, chorus: { way: 'line', up: 12, v: 0.042 } },
  trumpet: { kind: 'brass', melody: { up: 0, v: 0.075 }, chorus: { way: 'line', up: 0, v: 0.05 } },
  tuba: { kind: 'brass', melody: { up: -12, v: 0.1 }, bass: { up: 0, v: 0.12, len: 0.8 } },
  cello: { kind: 'string', melody: { up: -12, v: 0.09 }, bass: { up: 0, v: 0.11, len: 1.8 } },
  xylo: { kind: 'wood', melody: { up: 12, v: 0.17, len: 1 }, chorus: { way: 'arp', up: 12, v: 0.1, len: 1 } },
  drum: { drum: (o) => (o.on || o.last ? [[o.down ? 'low' : 'tap', o.down ? 0.6 : o.on ? 0.3 : 0.2]] : []) },
  jingle: { drum: (o) => [['jingle', o.on ? 0.05 : 0.024]] },
  shaker: { drum: (o) => [['shake', o.on ? 0.13 : 0.22]] },
  triangle: { drum: (o) => (o.down || o.half ? [['ting', o.down ? 0.07 : 0.035]] : []) },
  cowbell: { drum: (o) => (o.on && !o.down ? [['tap', 0.16], ['ting', 0.022]] : []) },
  tambourine: { drum: (o) => (o.on && !o.down ? [['jingle', 0.055], ['shake', 0.14]] : o.last ? [['jingle', 0.03]] : []) },
};
// 和音の中で、m より gap 半音以上低い、いちばん高い音
const below = (tones, m, gap) => {
  let best = tones[0] - 12;
  for (const t of tones) for (const o of [-12, 0, 12, 24]) if (t + o <= m - gap && t + o > best) best = t + o;
  return best;
};
const made = new Map();
// 曲・パート・音色から、鳴らす音のならび { at:秒, kind, f:高さ, len:秒, v:大きさ } をつくる。
// n=同じパートの何人目か。2人目は、高さや音を変えて重ねる
export function line(song, role, voice, n = 0) {
  const second = n % 2 === 1;
  const id = `${song.en}/${role}/${voice}/${second}`;
  if (made.has(id)) return made.get(id);
  const beat = 60 / song.bpm;
  const V = VOICES[voice];
  const y = V[role];
  const out = [];
  const put = (b, m, d, v = y.v) => out.push({ at: b * beat, kind: V.kind, f: hz(m + y.up), len: (y.len ?? d * 0.94) * beat, v });
  if (role === 'drum') {
    const half = song.bar === 4 ? 4 : 0;
    for (let i = 0; i < song.beats * 2; i++) {
      const q = i % (song.bar * 2);
      const at = { on: i % 2 === 0, down: q === 0, last: q > song.bar * 2 - 3, half: half && q === half };
      for (const [kind, v] of V.drum(at)) out.push({ at: (i / 2) * beat, kind, f: 0, len: 0.3 * beat, v });
    }
  } else if (role === 'melody') {
    for (const o of song.notes) put(o.b, o.m + (second ? (y.up > 12 ? -12 : 12) : 0), o.d, second ? y.v * 0.7 : y.v);
  } else if (role === 'bass') {
    song.steps.forEach((o) => {
      const [root, , fifth] = o.tones;
      if (o.first) put(o.b, root, 1.6);
      else if (o.b % song.bar === 2) put(o.b, second ? root + 12 : fifth - 12, 1, y.v * 0.7);
    });
  } else if (y.way === 'line') {
    for (const o of song.notes) {
      if (o.d < 1 && !Number.isInteger(o.b)) continue;
      put(o.b, below(song.steps[Math.floor(o.b)].tones, o.m, second ? 7 : 3), Math.max(o.d, 1));
    }
  } else {
    for (const o of song.steps) {
      const [r, third, fifth] = o.tones;
      if (y.way === 'long') {
        if (o.first) for (const m of second ? [third, r + 12] : [r, fifth]) put(o.b, m, 1);
      } else if (y.way === 'arp') {
        const four = second ? [fifth, r + 12, third + 12, r + 12] : [r, third, fifth, r + 12];
        for (const k of [0, 1]) put(o.b + k / 2, four[(o.b % 2) * 2 + k], 1);
      } else if (!o.first || second) for (const m of second ? [r, fifth] : [third, fifth, r + 12]) put(o.b, m, 0.45);
    }
  }
  out.sort((a, b) => a.at - b.at);
  made.set(id, out);
  return out;
}
