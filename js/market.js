import { ITEMS, LUCKY, MARKET, STALLS } from './data.js';
import { hash, seeded } from './util.js';

// 出店のならび。サーバーの時計だけで決まるので、通信しなくても全員に同じ店が同じ場所に出る。

const shuffle = (list, rnd) => list.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

// 種類ごとに山札を切って、上から順に出す。山札を配りおえるまでに全部の店が1回は出る
function draw(kind, n, round, salt) {
  const all = STALLS.filter((s) => s.kind === kind).map((s) => s.id);
  const turns = Math.ceil(all.length / n);
  const rnd = seeded(Math.floor(round / turns) * 7919 + salt);
  const deck = shuffle(all, rnd);
  const i = (round % turns) * n;
  const out = deck.slice(i, i + n);
  const rest = shuffle(deck.filter((x) => !out.includes(x)), rnd);
  while (out.length < n) out.push(rest.pop());
  return out;
}

// その店が、この区切りの中で何回目に来たか(0から)。同じ店がまた来たときに、品ぞろえをずらすため
const BLOCK = 60;
const open = (s, r) => draw(s.kind, MARKET.pick[s.kind], r, 13 + Object.keys(MARKET.pick).indexOf(s.kind) * 101).includes(s.id);
function visits(s, round) {
  let n = 0;
  for (let r = round - (round % BLOCK); r < round; r++) if (open(s, r)) n++;
  return n;
}
// 棚の品物。店ごとに品物を混ぜた列を作っておき、来るたびに続きの show 個をならべる。
// だから、来るたびに顔ぶれが変わり、何回か通えば全部に出会える
function shelf(s, round) {
  const goods = ITEMS.filter((i) => i.shop === s.id && i.price).map((i) => i.id);
  const line = shuffle(goods, seeded(hash(`${s.id}:${Math.floor(round / BLOCK)}`)));
  const pickFrom = (at) => {
    const now = new Set(line.map((_, k) => line[(at + k) % line.length]).slice(0, MARKET.show));
    return goods.filter((id) => now.has(id));
  };
  const n = visits(s, round);
  const now = pickFrom(n * MARKET.show);
  if (n || !goods.length) return now;
  // 列を混ぜなおした直後だけは、たまたま前回と同じ顔ぶれにならないか確かめる
  let r = round - (round % BLOCK) - 1;
  while (!open(s, r)) r--;
  return shelf(s, r).join() === now.join() ? pickFrom(1) : now;
}

// { round, ids: 時計まわりに10軒, stock: 店ごとの品ぞろえ, left: 入れかえまでの秒数 }
let last = null;
export function marketAt(now) {
  const sec = now / 1000;
  const round = Math.floor(sec / MARKET.every);
  if (last?.round !== round) last = plan(round);
  return { ...last, left: MARKET.every - (sec - round * MARKET.every) };
}
export function plan(round) {
  const ids = shuffle(Object.entries(MARKET.pick).flatMap(([kind, n], i) => draw(kind, n, round, 13 + i * 101)), seeded(round * 31 + 7));
  return { round, ids, stock: Object.fromEntries(STALLS.filter((s) => ids.includes(s.id)).map((s) => [s.id, shelf(s, round)])) };
}

// にぎわいの店。いま出ている店の中から、LUCKY.every 秒ごとに1軒
export function luckyAt(now) {
  const i = Math.floor(now / 1000 / LUCKY.every);
  const { ids, round } = marketAt(now);
  const turn = i % Math.max(1, Math.round(MARKET.every / LUCKY.every));
  return { id: shuffle(ids, seeded(round * 53 + 11))[turn % ids.length], left: LUCKY.every - ((now / 1000) % LUCKY.every) };
}
