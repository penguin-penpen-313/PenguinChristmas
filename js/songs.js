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

// 曲を、楽器ごとの音のならびにひらく。event = { at:秒, kind:音色(audio.js の note), f:高さ, len:秒, v:大きさ }
const triad = (c) => {
  const m = /^([A-G]b?)(m)?$/.exec(c);
  const root = midi(`${m[1]}3`);
  return [root, root + (m[2] ? 3 : 4), root + 7];
};
for (const s of SONGS) {
  const beat = 60 / s.bpm;
  const parts = { base: [], tune: [], flute: [], box: [], accordion: [], bells: [], chimes: [], jingle: [], shaker: [], drum: [] };
  const put = (part, b, kind, m, len, v) => parts[part].push({ at: b * beat, kind, f: hz(m), len: len * beat, v });
  let b = 0;
  for (const [n, d] of s.tune) {
    if (n !== 'r') {
      const m = midi(n);
      put('tune', b, 'bell', m + 12, 3, 0.13);
      put('flute', b, 'flute', m + 12, d * 0.94, 0.1);
      put('box', b, 'bell', m + 24, 3, 0.12);
      if (Number.isInteger(b)) put('box', b, 'bell', m + 12, 2, 0.05);
      put('accordion', b, 'reed', m, d * 0.94, 0.045);
    }
    b += d;
  }
  s.beats = b;
  s.sec = b * beat;
  let c = 0;
  for (const [name, d] of s.chords) {
    const [r, third, fifth] = triad(name);
    for (let i = 0; i < d; i++) {
      const at = c + i;
      const first = at % s.bar === 0 || i === 0;
      put('base', at, 'bell', first ? r : [third, fifth][i % 2] + 12, 2.4, first ? 0.12 : 0.04);
      if (first) put('accordion', at, 'reed', r, 0.8, 0.05);
      else for (const m of [third, fifth, r + 12]) put('accordion', at, 'reed', m, 0.45, 0.018);
      if (first) for (const m of [r + 24, fifth + 24]) put('bells', at, 'bell', m, 5, 0.12);
      [r, third, fifth, r + 12].slice((at % 2) * 2, (at % 2) * 2 + 2).forEach((m, k) => put('chimes', at + k / 2, 'bell', m + 36, 3, 0.05));
    }
    c += d;
  }
  if (c !== b) throw new Error(`${s.en}: ${b} / ${c}`);
  for (let i = 0; i < b * 2; i++) {
    const on = i % 2 === 0;
    const down = i % (s.bar * 2) === 0;
    put('jingle', i / 2, 'jingle', 0, 0.5, on ? 0.05 : 0.024);
    put('shaker', i / 2, 'shake', 0, 0.2, on ? 0.13 : 0.22);
    if (on || i % (s.bar * 2) > s.bar * 2 - 3) put('drum', i / 2, down ? 'low' : 'tap', 0, 0.3, down ? 0.6 : on ? 0.3 : 0.2);
  }
  for (const list of Object.values(parts)) list.sort((x, y) => x.at - y.at);
  s.parts = parts;
}
