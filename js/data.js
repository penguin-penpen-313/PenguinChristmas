// ゲームの中身(値段・景品・お店)。難しさの調整はこのファイルだけで済みます。

export const START_COINS = 10;
export const MAX_PLAYERS = 20;

// use: eat=食べ物 drink=飲み物 hold=手に持つ head=頭にかぶる neck=首につける
export const ITEMS = [
  { id: 'gluehwein', ja: 'ホットワイン', de: 'Glühwein', shop: 'glueh', price: 8, use: 'drink', note: 'シナモンと丁子が香る、市場の主役。' },
  { id: 'punsch', ja: 'こどもパンチ', de: 'Kinderpunsch', shop: 'glueh', price: 5, use: 'drink', note: 'ぶどうとりんごの、お酒なしの一杯。' },
  { id: 'schoko', ja: 'ホットチョコレート', de: 'Heiße Schokolade', shop: 'glueh', price: 6, use: 'drink', note: '生クリームをこんもりのせて。' },
  { id: 'mug', ja: 'ブーツのマグカップ', de: 'Glühweinstiefel', shop: 'glueh', price: 55, use: 'hold', note: '毎年柄が変わる、長ぐつ形のカップ。' },

  { id: 'schmalz', ja: 'シュマルツクーヘン', de: 'Schmalzkuchen', shop: 'schmalz', price: 8, use: 'eat', note: '揚げたての小さなドーナツに粉砂糖。' },
  { id: 'mandel', ja: '焼きアーモンド', de: 'Gebrannte Mandeln', shop: 'schmalz', price: 10, use: 'eat', note: '砂糖をからめて、銅鍋でカリカリに。' },
  { id: 'obst', ja: 'チョコいちご', de: 'Schokofrüchte', shop: 'schmalz', price: 12, use: 'eat', note: 'いちごの串をチョコにくぐらせて。' },

  { id: 'wurst', ja: '焼きソーセージ', de: 'Bratwurst', shop: 'wurst', price: 10, use: 'eat', note: 'パンからはみ出すのが正しい姿。' },
  { id: 'reibe', ja: 'じゃがいものパンケーキ', de: 'Reibekuchen', shop: 'wurst', price: 9, use: 'eat', note: 'りんごソースをつけて食べる。' },
  { id: 'pilz', ja: 'きのこのクリーム煮', de: 'Champignonpfanne', shop: 'wurst', price: 15, use: 'eat', note: '大きな鉄鍋でぐつぐつ。' },

  { id: 'herz', ja: 'レープクーヘンハート', de: 'Lebkuchenherz', shop: 'lebk', price: 32, use: 'neck', note: '首から下げて歩く、大きなハート。' },
  { id: 'stollen', ja: 'シュトレン', de: 'Christstollen', shop: 'lebk', price: 32, use: 'eat', note: 'クリスマスまで少しずつ切り分ける。' },
  { id: 'brezel', ja: 'プレッツェル', de: 'Brezel', shop: 'lebk', price: 8, use: 'eat', note: '岩塩がぱらり。' },
  { id: 'stern', ja: 'シナモンの星', de: 'Zimtsterne', shop: 'lebk', price: 12, use: 'eat', note: '白い砂糖衣の星形クッキー。' },

  { id: 'kugel', ja: 'ガラスの飾り玉', de: 'Glaskugel', shop: 'glas', price: 55, use: 'hold', note: '息を吹き込んで作る、赤い玉。' },
  { id: 'stroh', ja: 'わらの星', de: 'Strohstern', shop: 'glas', price: 38, use: 'hold', note: '麦わらを編んだ素朴な星。' },
  { id: 'dome', ja: 'スノードーム', de: 'Schneekugel', shop: 'glas', price: 100, use: 'hold', note: '振ると、小さな市場に雪が降る。' },
  { id: 'adstern', ja: '星のランタン', de: 'Adventsstern', shop: 'glas', price: 130, use: 'hold', note: '窓辺をあたたかく照らす。' },

  { id: 'nuss', ja: 'くるみ割り人形', de: 'Nussknacker', shop: 'holz', price: 140, use: 'hold', note: 'いかめしい顔で家を守る。' },
  { id: 'raeucher', ja: '煙出し人形', de: 'Räuchermännchen', shop: 'holz', price: 120, use: 'hold', note: 'お香をたくと口から煙がぽわり。' },
  { id: 'pyramide', ja: 'クリスマスピラミッド', de: 'Weihnachtspyramide', shop: 'holz', price: 190, use: 'hold', note: 'ろうそくの熱で羽根が回る。' },
  { id: 'bogen', ja: 'アーチの燭台', de: 'Schwibbogen', shop: 'holz', price: 160, use: 'hold', note: '鉱山の町で生まれた、七つの灯り。' },

  { id: 'muetze', ja: 'サンタ帽', de: 'Weihnachtsmütze', shop: 'woll', price: 65, use: 'head', note: 'これをかぶれば気分はサンタ。' },
  { id: 'schal', ja: '赤いマフラー', de: 'Wollschal', shop: 'woll', price: 60, use: 'neck', note: 'ペンギンの短い首にもぴったり。' },
  { id: 'ohren', ja: 'ふわふわ耳あて', de: 'Ohrenschützer', shop: 'woll', price: 55, use: 'head', note: '耳がどこかは気にしない。' },

  { id: 'teddy', ja: 'テディベア', de: 'Teddybär', shop: 'schiess', use: 'hold', note: '射的の名手のあかし。' },
  { id: 'rentier', ja: '木のトナカイ', de: 'Holzrentier', shop: 'ring', use: 'hold', note: '輪投げ名人だけの相棒。' },
  { id: 'goldp', ja: '金のペンギン', de: 'Goldpinguin', shop: 'los', use: 'hold', note: 'くじ限定。なでるとご利益があるとか。' },
  { id: 'lok', ja: 'おもちゃの汽車', de: 'Spielzeuglok', shop: 'los', use: 'hold', note: 'くじ限定。煙突からわたの煙。' },
  { id: 'glocke', ja: '金のベル', de: 'Goldglocke', shop: 'los', use: 'hold', note: 'くじ限定。澄んだ音がする。' },
];
export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const TOTAL = ITEMS.length;
export const LOTTERY_ITEMS = ITEMS.filter((i) => i.shop === 'los').map((i) => i.id);

// slot は円周を12等分した位置。0=入口の門、1=掲示板。
export const STALLS = [
  { id: 'glueh', slot: 2, ja: 'ホットワイン', de: 'Glühwein', colors: ['#b3202c', '#fff4e2'], keeper: 1 },
  { id: 'schiess', slot: 3, ja: '射的', de: 'Schießbude', colors: ['#1d4f91', '#fff4e2'], keeper: 13, game: true },
  { id: 'glas', slot: 4, ja: '飾りもの', de: 'Christbaumschmuck', colors: ['#5b2a6e', '#f7e9ff'], keeper: 5 },
  { id: 'wurst', slot: 5, ja: '焼きソーセージ', de: 'Bratwurst', colors: ['#c2571a', '#fff4e2'], keeper: 3 },
  { id: 'ring', slot: 6, ja: '輪投げ', de: 'Ringwurf', colors: ['#1c7a5a', '#fff4e2'], keeper: 17, game: true },
  { id: 'holz', slot: 7, ja: '木のおもちゃ', de: 'Holzkunst', colors: ['#7a2c1d', '#ffe3b8'], keeper: 11 },
  { id: 'schmalz', slot: 8, ja: '揚げ菓子', de: 'Schmalzkuchen', colors: ['#d1487a', '#fff4e2'], keeper: 4 },
  { id: 'los', slot: 9, ja: 'くじ引き', de: 'Losbude', colors: ['#c99a1b', '#8f1526'], keeper: 0, game: true },
  { id: 'woll', slot: 10, ja: '毛糸のお店', de: 'Wollwaren', colors: ['#2c6f8f', '#fff4e2'], keeper: 7 },
  { id: 'lebk', slot: 11, ja: '焼き菓子', de: 'Lebkuchen', colors: ['#8a5226', '#ffe9c9'], keeper: 2 },
];
export const STALL = Object.fromEntries(STALLS.map((s) => [s.id, s]));

export const GAMES = {
  // 射的: コルク8発。的は下の段ほど大きく遅い。累計 need 回当てるとテディベア。
  schiess: { fee: 4, shots: 8, time: 30, coins: [1, 2, 3], prize: 'teddy', need: 40, stat: 'hits' },
  // 輪投げ: 輪5本。手前から奥へ 1L/2L/3L、奥の中央だけ金の棒。累計 need 本入ると木のトナカイ。
  ring: { fee: 4, shots: 5, coins: [1, 2, 3], gold: 5, prize: 'rentier', need: 25, stat: 'rings' },
  // くじ: まだ持っていない限定グッズが1つにつき itemRate の確率。pity 回はずれたら次は必ず当たる。
  los: { fee: 5, itemRate: 0.08, pity: 12, coins: [[1, 26], [3, 26], [5, 19], [8, 12], [15, 5], [40, 1]] },
};

// 広場に落ちているコイン(自分にだけ見える)。0L になっても必ず復帰できる。
export const GROUND = { every: 28, max: 3 };

// 協力目標: 全員が新しく手に入れたグッズの合計。達成するたびに花火が上がり、最後でツリーの灯りが全部ともる。
export const GOALS = [20, 50, 100, 180, 300];
// カードがこの枚数になるとツリーがいちばん明るくなる
export const CARDS_FULL = 60;

// taken: いま当たりから外すグッズ
export function drawLottery(taken, dry, rnd = Math.random) {
  const g = GAMES.los;
  const left = LOTTERY_ITEMS.filter((id) => !taken.includes(id));
  if (left.length && (dry >= g.pity - 1 || rnd() < g.itemRate * left.length)) {
    return { item: left[Math.floor(rnd() * left.length)] };
  }
  let r = rnd() * g.coins.reduce((s, c) => s + c[1], 0);
  for (const [coins, w] of g.coins) if ((r -= w) < 0) return { coins };
  return { coins: 1 };
}
