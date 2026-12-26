import * as THREE from '../vendor/three.min.js';
import { MOOD } from './data.js';
import { clamp, seeded } from './util.js';

// ツリーの雰囲気。時計だけで決まり、全員の画面で同時に、根もとから上へ少しずつうつりかわる。
// bulbs=豆電球の色 star=星 leaf=葉にかける色 light=広場を照らす色 sky=空にかける色 snow=雪の量
// aurora=オーロラの濃さ move: still / candle(ろうそくのゆらぎ) / fall(光が流れ落ちる) / wave(光の波) / rainbow(色がめぐる)
export const MOODS = [
  { id: 'classic', ja: '聖なる夜', en: 'Classic Christmas', de: 'Klassische Weihnacht', bulbs: ['#ffcf6b', '#ffcf6b', '#ff6a55', '#7fd4ff', '#ffcf6b', '#8dffb0'], star: '#ffdf80', leaf: [0.82, 0.86, 0.82], light: '#ffc98a', sky: [1, 1, 1], snow: 1, aurora: 0, move: 'still' },
  { id: 'silver', ja: '白銀の森', en: 'Silver Forest', de: 'Silberwald', bulbs: ['#ffffff', '#dff0ff', '#a9d8ff', '#ffffff', '#c9e6ff', '#fff3d0'], star: '#f4fbff', leaf: [5.2, 2.7, 4.2], light: '#cfe4ff', sky: [1.05, 1.15, 1.25], snow: 1.7, aurora: 0, move: 'fall' },
  { id: 'redgold', ja: '赤と金のワルツ', en: 'Red and Gold Waltz', de: 'Walzer in Rot und Gold', bulbs: ['#ff3326', '#ffc23d', '#ff3326', '#ff3326', '#ffdd7a', '#ff3326'], star: '#ff5b45', leaf: [0.62, 0.66, 0.52], light: '#ff9a5c', sky: [1.35, 0.9, 1], snow: 0.8, aurora: 0, move: 'wave' },
  { id: 'aurora', ja: 'オーロラの夜', en: 'Northern Lights', de: 'Nordlicht', bulbs: ['#5cffb0', '#4fd8ff', '#8c7bff', '#5cffb0', '#b58cff', '#7dffd8'], star: '#c8ffe6', leaf: [0.7, 1.35, 1.7], light: '#7fe8c8', sky: [0.75, 1.1, 1.1], snow: 0.7, aurora: 1, move: 'wave' },
  { id: 'candle', ja: 'ろうそくの灯り', en: 'By Candlelight', de: 'Kerzenschein', bulbs: ['#ffb347', '#ff9d2e', '#ffc46b', '#ffb347', '#ffa63d', '#ffd08a'], star: '#ffc46b', leaf: [0.78, 0.84, 0.5], light: '#ffab55', sky: [0.85, 0.8, 0.85], snow: 0.9, aurora: 0, move: 'candle' },
  { id: 'rose', ja: 'ばら色のたそがれ', en: 'Rosy Twilight', de: 'Rosa Dämmerung', bulbs: ['#ff8fc0', '#ffd0e2', '#ff6fa8', '#ffc9a0', '#ffb0d6', '#fff0f6'], star: '#ffd6e6', leaf: [2.3, 1.2, 1.75], light: '#ffa9b8', sky: [1.75, 1.1, 1.35], snow: 0.9, aurora: 0, move: 'still' },
  { id: 'blue', ja: '真夜中の青', en: 'Midnight Blue', de: 'Mitternachtsblau', bulbs: ['#4f8bff', '#7fb8ff', '#3f6bff', '#a9d0ff', '#4f8bff', '#8f7bff'], star: '#cfe2ff', leaf: [0.65, 1.05, 2.1], light: '#86aaff', sky: [0.7, 0.85, 1.25], snow: 1.2, aurora: 0, move: 'fall' },
  { id: 'rainbow', ja: 'にじいろの輪舞', en: 'Rainbow Round Dance', de: 'Regenbogenreigen', bulbs: ['#ff5a5a', '#ffb03d', '#ffe95c', '#5cff8f', '#5cb8ff', '#c77bff'], star: '#ffffff', leaf: [0.5, 0.56, 0.6], light: '#ffd6b0', sky: [1.1, 1, 1.2], snow: 1, aurora: 0.25, move: 'rainbow' },
];

function moodOf(i) {
  const n = MOODS.length;
  const turn = (t) => {
    const rnd = seeded(t * 977 + 29);
    return MOODS.map((m) => [rnd(), m]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  };
  const t = Math.floor(i / n);
  const list = turn(t);
  // 前の回の最後と同じ雰囲気が続かないように
  const before = turn(t - 1)[n - 1];
  if (list[0] === before) list.push(list.shift());
  return list[i - t * n];
}
// { a: 前の雰囲気, b: いまの雰囲気, k: 0〜1 どこまでうつったか }
export function moodAt(now) {
  const sec = now / 1000 - MOOD.shift;
  const i = Math.floor(sec / MOOD.every);
  const t = clamp((sec - i * MOOD.every) / MOOD.blend, 0, 1);
  return { a: moodOf(i - 1), b: moodOf(i), k: t };
}

const col = (c) => new THREE.Color(c);
for (const m of MOODS) Object.assign(m, { bulbC: m.bulbs.map(col), starC: col(m.star), lightC: col(m.light), leafC: new THREE.Color(...m.leaf), skyC: new THREE.Color(...m.sky) });
