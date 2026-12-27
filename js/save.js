import { GAMES, ITEM, MAX_COINS, MAX_EACH, MAX_NAME, SLOT, TOTAL, cleanName } from './data.js';
import { nameOf } from './i18n.js';
import { SPECIES } from './penguin.js';

// この端末に保存してあるデータの点検。書きかえられたり、こわれたりしていても、画面が止まらない形にして返す。
//   上限をこえただけの物     → 上限までへらして、そのまま続ける
//   数や種類が合わない物     → faults に理由を入れる。はじめの画面で知らせて、なおすまで市場に入れない
//   いまの版にないグッズなど → だまって取りのぞく(前の版に戻したときのため)
// 戻り値 { state: なおしたデータ(読めなければ null), faults: ['name','sp','coins','goods'] のうち合わないもの }

const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const count = (n) => Number.isInteger(n) && n >= 0;
const within = (n, max) => (Number.isFinite(+n) ? Math.min(max, Math.max(0, Math.floor(+n))) : 0);

export function checkSave(s) {
  if (!isMap(s)) return { state: null, faults: ['all'] };
  const faults = new Set();
  const must = (ok, why) => ok || faults.add(why);

  must(Number.isInteger(s.sp) && SPECIES[s.sp], 'sp');
  const sp = faults.has('sp') ? 0 : s.sp;
  const typed = typeof s.name === 'string' ? cleanName(s.name) : '';
  must(typed && s.name.length <= MAX_NAME, 'name');
  const name = typed || nameOf(SPECIES[sp]).slice(0, MAX_NAME);

  must(count(s.coins), 'coins');
  const coins = within(s.coins, MAX_COINS);

  // got=手に入れたことのある種類 have=いま持っている数。手に入れるときは必ず両方に入るので、have だけにある物はおかしい
  must(Array.isArray(s.got) && isMap(s.have), 'goods');
  const raw = Array.isArray(s.got) ? s.got : [];
  must(raw.length <= TOTAL && new Set(raw).size === raw.length, 'goods');
  const got = [...new Set(raw)].filter((id) => ITEM[id]);
  const have = {};
  const gift = {}; // もらった数。have をこえない
  for (const [id, n] of Object.entries(isMap(s.have) ? s.have : {})) {
    if (!ITEM[id]) continue;
    must(count(n) && (!n || got.includes(id)), 'goods');
    if (got.includes(id)) have[id] = within(n, MAX_EACH);
    if (have[id] && s.gift?.[id]) gift[id] = within(s.gift[id], have[id]);
  }
  // 飲みおわったコップを持ったまま閉じたときなど、もうない物は身につけない
  const eq = {};
  for (const [k, id] of Object.entries(s.eq || {})) if (ITEM[id] && have[id] && SLOT[ITEM[id].use] === k) eq[k] = id;

  // 店ごとの「景品まで」の点。hits と rings は、店が2軒だったころの名前
  const old = isMap(s.stats) ? s.stats : {};
  const stats = { dry: within(old.dry, 99) };
  for (const id of Object.keys(GAMES)) {
    const n = within(old[id] ?? { schiess: old.hits, ring: old.rings }[id], GAMES[id].need - 1);
    if (n) stats[id] = n;
  }
  const state = { name, sp, coins, got, have, gift, eq, stats, trade: null, done: got.length >= TOTAL };
  // 記念品の記録は、前の版では高さ(メートル)、いまはグッズのid
  if (Array.isArray(s.marks)) state.marks = [...new Set(s.marks.map((m) => ({ 7: 'spitze', 8: 'schnuppe', 9: 'krone' }[m] || m)))].filter((m) => ITEM[m]);
  if (isMap(s.trade) && /^[-\w]{1,40}$/.test(s.trade.id) && /^[ab]$/.test(s.trade.side)) state.trade = { id: s.trade.id, side: s.trade.side };
  if (Number.isFinite(s.santa?.n) && Array.isArray(s.santa.o)) state.santa = { n: s.santa.n, o: s.santa.o.filter(Number.isInteger).slice(0, 20) };
  if (Number.isFinite(s.snow?.id)) state.snow = { id: s.snow.id, ...(s.snow.got && { got: true }) };
  if (count(s.ng?.n) && Number.isFinite(s.ng.until)) state.ng = { n: s.ng.n, until: s.ng.until };
  if (ITEM[s.first] && have[s.first]) state.first = s.first;
  if (s.tips) state.tips = 1;
  return { state, faults: [...faults] };
}
