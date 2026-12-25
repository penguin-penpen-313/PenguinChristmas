// ゲームの中身(値段・景品・お店)。難しさの調整はこのファイルだけで済みます。

export const START_COINS = 10;
export const MAX_PLAYERS = 20;

// use: eat=食べ物 drink=飲み物 hold=手に持つ head=頭にかぶる neck=首につける
export const ITEMS = [
  { id: 'gluehwein', ja: 'ホットワイン', en: 'Mulled wine', de: 'Glühwein', shop: 'glueh', price: 8, use: 'drink', note: ['シナモンと丁子が香る、市場の主役。', 'The star of the market, scented with cinnamon and cloves.', 'Der Star des Marktes, mit Zimt und Nelken.'] },
  { id: 'punsch', ja: 'こどもパンチ', en: "Kids' punch", de: 'Kinderpunsch', shop: 'glueh', price: 5, use: 'drink', note: ['ぶどうとりんごの、お酒なしの一杯。', 'A cup of grape and apple, no alcohol.', 'Traube und Apfel, ganz ohne Alkohol.'] },
  { id: 'schoko', ja: 'ホットチョコレート', en: 'Hot chocolate', de: 'Heiße Schokolade', shop: 'glueh', price: 6, use: 'drink', note: ['生クリームをこんもりのせて。', 'With a big heap of whipped cream.', 'Mit einem großen Berg Sahne.'] },
  { id: 'mug', ja: 'ブーツのマグカップ', en: 'Boot mug', de: 'Glühweinstiefel', shop: 'glueh', price: 55, use: 'hold', note: ['毎年柄が変わる、長ぐつ形のカップ。', 'A boot-shaped mug with a new design every year.', 'Der Stiefelbecher, jedes Jahr mit neuem Motiv.'] },

  { id: 'schmalz', ja: 'シュマルツクーヘン', en: 'Mini doughnuts', de: 'Schmalzkuchen', shop: 'schmalz', price: 8, use: 'eat', note: ['揚げたての小さなドーナツに粉砂糖。', 'Little doughnuts, fresh from the fryer, with icing sugar.', 'Frisch ausgebacken und mit Puderzucker bestäubt.'] },
  { id: 'mandel', ja: '焼きアーモンド', en: 'Candied almonds', de: 'Gebrannte Mandeln', shop: 'schmalz', price: 10, use: 'eat', note: ['砂糖をからめて、銅鍋でカリカリに。', 'Tossed in sugar in a copper pan until crunchy.', 'Im Kupferkessel knusprig karamellisiert.'] },
  { id: 'obst', ja: 'チョコいちご', en: 'Chocolate strawberries', de: 'Schokofrüchte', shop: 'schmalz', price: 12, use: 'eat', note: ['いちごの串をチョコにくぐらせて。', 'Strawberries on a stick, dipped in chocolate.', 'Erdbeeren am Spieß, in Schokolade getaucht.'] },

  { id: 'wurst', ja: '焼きソーセージ', en: 'Grilled sausage', de: 'Bratwurst', shop: 'wurst', price: 10, use: 'eat', note: ['パンからはみ出すのが正しい姿。', "It's meant to stick out of the bun.", 'Sie muss über das Brötchen hinausragen.'] },
  { id: 'reibe', ja: 'じゃがいものパンケーキ', en: 'Potato pancakes', de: 'Reibekuchen', shop: 'wurst', price: 9, use: 'eat', note: ['りんごソースをつけて食べる。', 'Best with apple sauce.', 'Am besten mit Apfelmus.'] },
  { id: 'pilz', ja: 'きのこのクリーム煮', en: 'Creamy mushrooms', de: 'Champignonpfanne', shop: 'wurst', price: 15, use: 'eat', note: ['大きな鉄鍋でぐつぐつ。', 'Bubbling away in a huge iron pan.', 'Brodelt in der großen Eisenpfanne.'] },

  { id: 'herz', ja: 'レープクーヘンハート', en: 'Gingerbread heart', de: 'Lebkuchenherz', shop: 'lebk', price: 32, use: 'neck', note: ['首から下げて歩く、大きなハート。', 'A big heart to wear around your neck.', 'Ein großes Herz zum Umhängen.'] },
  { id: 'stollen', ja: 'シュトレン', en: 'Stollen', de: 'Christstollen', shop: 'lebk', price: 32, use: 'eat', note: ['クリスマスまで少しずつ切り分ける。', 'Sliced little by little until Christmas.', 'Bis Weihnachten jeden Tag ein Scheibchen.'] },
  { id: 'brezel', ja: 'プレッツェル', en: 'Pretzel', de: 'Brezel', shop: 'lebk', price: 8, use: 'eat', note: ['岩塩がぱらり。', 'With a sprinkle of rock salt.', 'Mit grobem Salz bestreut.'] },
  { id: 'stern', ja: 'シナモンの星', en: 'Cinnamon stars', de: 'Zimtsterne', shop: 'lebk', price: 12, use: 'eat', note: ['白い砂糖衣の星形クッキー。', 'Star-shaped biscuits with white icing.', 'Sternchen mit weißem Zuckerguss.'] },

  { id: 'kugel', ja: 'ガラスの飾り玉', en: 'Glass bauble', de: 'Glaskugel', shop: 'glas', price: 55, use: 'hold', note: ['息を吹き込んで作る、赤い玉。', 'A red bauble, blown by mouth.', 'Eine rote Kugel, mundgeblasen.'] },
  { id: 'stroh', ja: 'わらの星', en: 'Straw star', de: 'Strohstern', shop: 'glas', price: 38, use: 'hold', note: ['麦わらを編んだ素朴な星。', 'A simple star woven from straw.', 'Ein schlichter Stern, aus Stroh gebunden.'] },
  { id: 'dome', ja: 'スノードーム', en: 'Snow globe', de: 'Schneekugel', shop: 'glas', price: 100, use: 'hold', note: ['振ると、小さな市場に雪が降る。', 'Shake it and snow falls on a tiny market.', 'Schütteln, und es schneit auf den kleinen Markt.'] },
  { id: 'adstern', ja: '星のランタン', en: 'Star lantern', de: 'Adventsstern', shop: 'glas', price: 130, use: 'hold', note: ['窓辺をあたたかく照らす。', 'A warm glow for your window.', 'Leuchtet warm im Fenster.'] },

  { id: 'nuss', ja: 'くるみ割り人形', en: 'Nutcracker', de: 'Nussknacker', shop: 'holz', price: 140, use: 'hold', note: ['いかめしい顔で家を守る。', 'Guards the house with a stern face.', 'Bewacht mit strenger Miene das Haus.'] },
  { id: 'raeucher', ja: '煙出し人形', en: 'Incense smoker', de: 'Räuchermännchen', shop: 'holz', price: 120, use: 'hold', note: ['お香をたくと口から煙がぽわり。', 'Light the incense and smoke puffs from his mouth.', 'Mit Räucherkerze pafft er kleine Wölkchen.'] },
  { id: 'pyramide', ja: 'クリスマスピラミッド', en: 'Christmas pyramid', de: 'Weihnachtspyramide', shop: 'holz', price: 190, use: 'hold', note: ['ろうそくの熱で羽根が回る。', 'The heat of the candles turns its blades.', 'Die Wärme der Kerzen dreht das Flügelrad.'] },
  { id: 'bogen', ja: 'アーチの燭台', en: 'Candle arch', de: 'Schwibbogen', shop: 'holz', price: 160, use: 'hold', note: ['鉱山の町で生まれた、七つの灯り。', 'Seven lights from the old mining towns.', 'Sieben Lichter aus dem Erzgebirge.'] },

  { id: 'muetze', ja: 'サンタ帽', en: 'Santa hat', de: 'Weihnachtsmütze', shop: 'woll', price: 65, use: 'head', note: ['これをかぶれば気分はサンタ。', "Put it on and you're Santa.", 'Aufsetzen und Weihnachtsmann sein.'] },
  { id: 'schal', ja: '赤いマフラー', en: 'Red scarf', de: 'Wollschal', shop: 'woll', price: 60, use: 'neck', note: ['ペンギンの短い首にもぴったり。', "Fits even a penguin's short neck.", 'Passt sogar um den kurzen Pinguinhals.'] },
  { id: 'ohren', ja: 'ふわふわ耳あて', en: 'Fluffy earmuffs', de: 'Ohrenschützer', shop: 'woll', price: 55, use: 'head', note: ['耳がどこかは気にしない。', "Don't ask where the ears are.", 'Wo die Ohren sind? Egal.'] },

  { id: 'teddy', ja: 'テディベア', en: 'Teddy bear', de: 'Teddybär', shop: 'schiess', use: 'hold', note: ['射的の名手のあかし。', 'The mark of a sharpshooter.', 'Das Zeichen aller Meisterschützen.'] },
  { id: 'rentier', ja: '木のトナカイ', en: 'Wooden reindeer', de: 'Holzrentier', shop: 'ring', use: 'hold', note: ['輪投げ名人だけの相棒。', 'A companion for ring toss champions only.', 'Der Gefährte für wahre Ringwurfprofis.'] },
  { id: 'goldp', ja: '金のペンギン', en: 'Golden penguin', de: 'Goldpinguin', shop: 'los', use: 'hold', note: ['くじ限定。なでるとご利益があるとか。', 'Prize draw only. Stroke it for good luck, they say.', 'Nur an der Losbude. Streicheln soll Glück bringen.'] },
  { id: 'lok', ja: 'おもちゃの汽車', en: 'Toy train', de: 'Spielzeuglok', shop: 'los', use: 'hold', note: ['くじ限定。煙突からわたの煙。', 'Prize draw only. Cotton smoke from the chimney.', 'Nur an der Losbude. Mit Watterauch aus dem Schornstein.'] },
  { id: 'glocke', ja: '金のベル', en: 'Golden bell', de: 'Goldglocke', shop: 'los', use: 'hold', note: ['くじ限定。澄んだ音がする。', 'Prize draw only. It rings clear as ice.', 'Nur an der Losbude. Mit glockenklarem Ton.'] },
];
export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const TOTAL = ITEMS.length;
export const LOTTERY_ITEMS = ITEMS.filter((i) => i.shop === 'los').map((i) => i.id);

// slot は円周を12等分した位置。0=入口の門、1=掲示板。
export const STALLS = [
  { id: 'glueh', slot: 2, ja: 'ホットワイン', en: 'Mulled Wine', de: 'Glühwein', colors: ['#b3202c', '#fff4e2'], keeper: 1 },
  { id: 'schiess', slot: 3, ja: '射的', en: 'Shooting Gallery', de: 'Schießbude', colors: ['#1d4f91', '#fff4e2'], keeper: 13, game: true },
  { id: 'glas', slot: 4, ja: '飾りもの', en: 'Ornaments', de: 'Christbaumschmuck', colors: ['#5b2a6e', '#f7e9ff'], keeper: 5 },
  { id: 'wurst', slot: 5, ja: '焼きソーセージ', en: 'Grilled Sausage', de: 'Bratwurst', colors: ['#c2571a', '#fff4e2'], keeper: 3 },
  { id: 'ring', slot: 6, ja: '輪投げ', en: 'Ring Toss', de: 'Ringwurf', colors: ['#1c7a5a', '#fff4e2'], keeper: 17, game: true },
  { id: 'holz', slot: 7, ja: '木のおもちゃ', en: 'Wooden Toys', de: 'Holzkunst', colors: ['#7a2c1d', '#ffe3b8'], keeper: 11 },
  { id: 'schmalz', slot: 8, ja: '揚げ菓子', en: 'Doughnuts', de: 'Schmalzkuchen', colors: ['#d1487a', '#fff4e2'], keeper: 4 },
  { id: 'los', slot: 9, ja: 'くじ引き', en: 'Prize Draw', de: 'Losbude', colors: ['#c99a1b', '#8f1526'], keeper: 0, game: true },
  { id: 'woll', slot: 10, ja: '毛糸のお店', en: 'Woollens', de: 'Wollwaren', colors: ['#2c6f8f', '#fff4e2'], keeper: 7 },
  { id: 'lebk', slot: 11, ja: '焼き菓子', en: 'Gingerbread', de: 'Lebkuchen', colors: ['#8a5226', '#ffe9c9'], keeper: 2 },
];
export const STALL = Object.fromEntries(STALLS.map((s) => [s.id, s]));

export const GAMES = {
  // 射的: コルク8発。的は下の段ほど大きく遅い。累計 need 回当てるとテディベア。的の速さと当たりやすさは games.js。
  schiess: { fee: 3, shots: 8, time: 30, coins: [1, 2, 3], prize: 'teddy', need: 35, stat: 'hits' },
  // 輪投げ: 輪5本。手前から奥へ 1L/2L/3L、奥の中央だけ金の棒。累計 need 本入ると木のトナカイ。
  ring: { fee: 3, shots: 5, coins: [1, 2, 3], gold: 5, prize: 'rentier', need: 20, stat: 'rings' },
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
