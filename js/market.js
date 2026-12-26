import { ITEMS, LUCKY, MARKET, STALLS } from './data.js';
import { seeded } from './util.js';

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

// { round, ids: 時計まわりに10軒, stock: 店ごとの品ぞろえ, left: 入れかえまでの秒数 }
let last = null;
export function marketAt(now) {
  const sec = now / 1000;
  const round = Math.floor(sec / MARKET.every);
  if (last?.round !== round) last = plan(round);
  return { ...last, left: MARKET.every - (sec - round * MARKET.every) };
}
export function plan(round) {
  const { pick, show } = MARKET;
  const ids = shuffle(Object.entries(pick).flatMap(([kind, n], i) => draw(kind, n, round, 13 + i * 101)), seeded(round * 31 + 7));
  const rnd = seeded(round * 17 + 3);
  const stock = {};
  // 品数の多い店は、その回に並ぶ物もランダムに
  for (const s of STALLS) {
    const goods = ITEMS.filter((i) => i.shop === s.id && i.price).map((i) => i.id);
    const some = shuffle(goods, rnd).slice(0, show);
    if (ids.includes(s.id)) stock[s.id] = goods.filter((id) => some.includes(id));
  }
  return { round, ids, stock };
}

// にぎわいの店。いま出ている店の中から、LUCKY.every 秒ごとに1軒
export function luckyAt(now) {
  const i = Math.floor(now / 1000 / LUCKY.every);
  const { ids, round } = marketAt(now);
  const turn = i % Math.max(1, Math.round(MARKET.every / LUCKY.every));
  return { id: shuffle(ids, seeded(round * 53 + 11))[turn % ids.length], left: LUCKY.every - ((now / 1000) % LUCKY.every) };
}
