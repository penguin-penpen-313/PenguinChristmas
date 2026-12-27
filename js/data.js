// ゲームの中身(値段・景品・お店・木の育ち方・サンタ)。難しさの調整はこのファイルだけで済みます。
// 品物は、ここの ITEMS と、v1.1 で増えた分の items4.js。
import { NEW_ITEMS } from './items4.js';

export const VERSION = '1.1.2'; // タイトル画面の右下に出る
export const START_COINS = 20;
export const START_GIFTS = ['stroh', 'kugel', 'kugelb', 'bommel', 'stange']; // 入場したときに1つもらえる飾り
export const MAX_PLAYERS = 20;
export const MAX_NAME = 20;
export const MAX_COINS = 10_000_000; // 持てるコインの上限
export const MAX_EACH = 200; // 同じグッズを持てる数の上限(ツリーに飾っている分もふくむ)
// 名前から、目に見えない文字や、文字の向きを変える記号を取りのぞく
export const cleanName = (s) => s.replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, MAX_NAME);

// use: eat=食べ物 drink=飲み物 hold=手に持つ
//   head=頭にかぶる eyes=めがね neck=首につける body=上着 legs=ズボン・スカート feet=くつ
//   eat と drink は食べる用。それ以外は「雑貨」で、ツリーに飾れる。
// shop: 手に入るお店のid。price がない物は景品。santa=サンタのプレゼントだけ、fest=ツリーが育った記念だけ
//   schneew=雪の日のそり屋だけ、mann=みんなで雪だるまを完成させた記念だけ、ehre=たくさん集めた記念だけ
export const ITEMS = [
  // ---------- ホットワインの店 ----------
  { id: 'gluehwein', ja: 'ホットワイン', en: 'Mulled wine', de: 'Glühwein', shop: 'glueh', price: 8, use: 'drink', note: ['シナモンと丁子が香る、市場の主役。', 'The star of the market, scented with cinnamon and cloves.', 'Der Star des Marktes, mit Zimt und Nelken.'] },
  { id: 'punsch', ja: 'こどもパンチ', en: "Kids' punch", de: 'Kinderpunsch', shop: 'glueh', price: 5, use: 'drink', note: ['ぶどうとりんごの、お酒なしの一杯。', 'A cup of grape and apple, no alcohol.', 'Traube und Apfel, ganz ohne Alkohol.'] },
  { id: 'schoko', ja: 'ホットチョコレート', en: 'Hot chocolate', de: 'Heiße Schokolade', shop: 'glueh', price: 6, use: 'drink', note: ['生クリームをこんもりのせて。', 'With a big heap of whipped cream.', 'Mit einem großen Berg Sahne.'] },
  { id: 'eier', ja: 'たまごパンチ', en: 'Egg punch', de: 'Eierpunsch', shop: 'glueh', price: 7, use: 'drink', note: ['とろりと甘い、たまごの一杯。', 'Sweet, thick and golden.', 'Süß, cremig und goldgelb.'] },
  { id: 'laterne', ja: 'ブリキのランタン', en: 'Tin lantern', de: 'Blechlaterne', shop: 'glueh', price: 22, use: 'hold', note: ['星の穴から、ろうそくの光がこぼれる。', 'Candlelight spills out through little stars.', 'Durch kleine Sterne fällt Kerzenlicht.'] },
  { id: 'mug', ja: 'ブーツのマグカップ', en: 'Boot mug', de: 'Glühweinstiefel', shop: 'glueh', price: 26, use: 'hold', note: ['毎年柄が変わる、長ぐつ形のカップ。', 'A boot-shaped mug with a new design every year.', 'Der Stiefelbecher, jedes Jahr mit neuem Motiv.'] },

  // ---------- 揚げ菓子の店 ----------
  { id: 'schmalz', ja: 'シュマルツクーヘン', en: 'Mini doughnuts', de: 'Schmalzkuchen', shop: 'schmalz', price: 8, use: 'eat', note: ['揚げたての小さなドーナツに粉砂糖。', 'Little doughnuts, fresh from the fryer, with icing sugar.', 'Frisch ausgebacken und mit Puderzucker bestäubt.'] },
  { id: 'mandel', ja: '焼きアーモンド', en: 'Candied almonds', de: 'Gebrannte Mandeln', shop: 'schmalz', price: 10, use: 'eat', note: ['砂糖をからめて、銅鍋でカリカリに。', 'Tossed in sugar in a copper pan until crunchy.', 'Im Kupferkessel knusprig karamellisiert.'] },
  { id: 'obst', ja: 'チョコいちご', en: 'Chocolate strawberries', de: 'Schokofrüchte', shop: 'schmalz', price: 12, use: 'eat', note: ['いちごの串をチョコにくぐらせて。', 'Strawberries on a stick, dipped in chocolate.', 'Erdbeeren am Spieß, in Schokolade getaucht.'] },
  { id: 'banane', ja: 'チョコバナナ', en: 'Chocolate banana', de: 'Schokobanane', shop: 'schmalz', price: 9, use: 'eat', note: ['カラフルなつぶつぶは、多いほうがえらい。', 'The more sprinkles, the better.', 'Je mehr Streusel, desto besser.'] },
  { id: 'stange', ja: 'キャンディの杖', en: 'Candy cane', de: 'Zuckerstange', shop: 'schmalz', price: 10, use: 'hold', note: ['かざり用。がまんして食べないこと。', 'For decorating only. Try not to eat it.', 'Nur zum Schmücken. Nicht naschen!'] },

  // ---------- 焼きソーセージの店 ----------
  { id: 'wurst', ja: '焼きソーセージ', en: 'Grilled sausage', de: 'Bratwurst', shop: 'wurst', price: 10, use: 'eat', note: ['パンからはみ出すのが正しい姿。', "It's meant to stick out of the bun.", 'Sie muss über das Brötchen hinausragen.'] },
  { id: 'reibe', ja: 'じゃがいものパンケーキ', en: 'Potato pancakes', de: 'Reibekuchen', shop: 'wurst', price: 9, use: 'eat', note: ['りんごソースをつけて食べる。', 'Best with apple sauce.', 'Am besten mit Apfelmus.'] },
  { id: 'pilz', ja: 'きのこのクリーム煮', en: 'Creamy mushrooms', de: 'Champignonpfanne', shop: 'wurst', price: 15, use: 'eat', note: ['大きな鉄鍋でぐつぐつ。', 'Bubbling away in a huge iron pan.', 'Brodelt in der großen Eisenpfanne.'] },
  { id: 'krug', ja: '陶器のジョッキ', en: 'Stoneware mug', de: 'Bierkrug', shop: 'wurst', price: 20, use: 'hold', note: ['灰色の器に、青い絵つけ。', 'Grey stoneware with blue painting.', 'Graues Steinzeug, blau bemalt.'] },

  // ---------- 焼き菓子の店 ----------
  { id: 'brezel', ja: 'プレッツェル', en: 'Pretzel', de: 'Brezel', shop: 'lebk', price: 8, use: 'eat', note: ['岩塩がぱらり。', 'With a sprinkle of rock salt.', 'Mit grobem Salz bestreut.'] },
  { id: 'stern', ja: 'シナモンの星', en: 'Cinnamon stars', de: 'Zimtsterne', shop: 'lebk', price: 12, use: 'eat', note: ['白い砂糖衣の星形クッキー。', 'Star-shaped biscuits with white icing.', 'Sternchen mit weißem Zuckerguss.'] },
  { id: 'stollen', ja: 'シュトレン', en: 'Stollen', de: 'Christstollen', shop: 'lebk', price: 16, use: 'eat', note: ['クリスマスまで少しずつ切り分ける。', 'Sliced little by little until Christmas.', 'Bis Weihnachten jeden Tag ein Scheibchen.'] },
  { id: 'herz', ja: 'レープクーヘンハート', en: 'Gingerbread heart', de: 'Lebkuchenherz', shop: 'lebk', price: 16, use: 'neck', note: ['首から下げて歩く、大きなハート。', 'A big heart to wear around your neck.', 'Ein großes Herz zum Umhängen.'] },
  { id: 'hexen', ja: 'お菓子の家', en: 'Gingerbread house', de: 'Hexenhäuschen', shop: 'lebk', price: 30, use: 'hold', note: ['魔女は留守。屋根は砂糖の雪。', 'The witch is out. The roof is sugar snow.', 'Die Hexe ist nicht da. Auf dem Dach liegt Zuckerschnee.'] },

  // ---------- 飾りものの店 ----------
  { id: 'stroh', ja: 'わらの星', en: 'Straw star', de: 'Strohstern', shop: 'glas', price: 10, use: 'hold', note: ['麦わらを編んだ素朴な星。', 'A simple star woven from straw.', 'Ein schlichter Stern, aus Stroh gebunden.'] },
  { id: 'kugel', ja: '赤いガラス玉', en: 'Red bauble', de: 'Rote Glaskugel', shop: 'glas', price: 12, use: 'hold', note: ['息を吹き込んで作る、赤い玉。', 'A red bauble, blown by mouth.', 'Eine rote Kugel, mundgeblasen.'] },
  { id: 'kugelb', ja: '青いガラス玉', en: 'Blue bauble', de: 'Blaue Glaskugel', shop: 'glas', price: 12, use: 'hold', note: ['冬の夜空をうつした青。', 'As blue as a winter night.', 'So blau wie die Winternacht.'] },
  { id: 'kugelg', ja: '金のガラス玉', en: 'Golden bauble', de: 'Goldene Glaskugel', shop: 'glas', price: 14, use: 'hold', note: ['のぞきこむと、自分の顔がまんまる。', 'Look into it and your face goes round.', 'Wer hineinschaut, wird kugelrund.'] },
  { id: 'eiszapf', ja: 'ガラスのつらら', en: 'Glass icicle', de: 'Glaszapfen', shop: 'glas', price: 13, use: 'hold', note: ['とけない、ねじれたつらら。', 'A twisted icicle that never melts.', 'Ein gedrehter Eiszapfen, der nie schmilzt.'] },
  { id: 'flocke', ja: '雪の結晶', en: 'Snowflake', de: 'Schneeflocke', shop: 'glas', price: 15, use: 'hold', note: ['六つの枝が、きらりと光る。', 'Six arms that catch the light.', 'Sechs Zweige, die im Licht glitzern.'] },
  { id: 'zapfen', ja: '銀のまつぼっくり', en: 'Silver pine cone', de: 'Silberner Tannenzapfen', shop: 'glas', price: 17, use: 'hold', note: ['森のおみやげを、銀色にそめて。', 'A gift from the forest, painted silver.', 'Ein Geschenk des Waldes, versilbert.'] },
  { id: 'gurke', ja: 'きゅうりの飾り', en: 'Christmas pickle', de: 'Weihnachtsgurke', shop: 'glas', price: 18, use: 'hold', note: ['ツリーに隠し、最初に見つけた人に幸運が。', 'Hide it in the tree. Whoever finds it first gets the luck.', 'Im Baum versteckt. Wer sie zuerst findet, hat Glück.'] },
  { id: 'vogel', ja: 'ガラスの小鳥', en: 'Glass bird', de: 'Glasvögelchen', shop: 'glas', price: 24, use: 'hold', note: ['しっぽは本物そっくりの、ふさふさ。', 'With a tail as fluffy as a real one.', 'Mit einem Schwanz so buschig wie echt.'] },
  { id: 'engel', ja: 'ちいさな天使', en: 'Little angel', de: 'Weihnachtsengel', shop: 'glas', price: 28, use: 'hold', note: ['みんなの願いを、星まで届ける係。', 'Carries every wish up to the star.', 'Bringt alle Wünsche hinauf zum Stern.'] },
  { id: 'dome', ja: 'スノードーム', en: 'Snow globe', de: 'Schneekugel', shop: 'glas', price: 38, use: 'hold', note: ['振ると、小さな市場に雪が降る。', 'Shake it and snow falls on a tiny market.', 'Schütteln, und es schneit auf den kleinen Markt.'] },
  { id: 'adstern', ja: '星のランタン', en: 'Star lantern', de: 'Adventsstern', shop: 'glas', price: 45, use: 'hold', note: ['窓辺をあたたかく照らす。', 'A warm glow for your window.', 'Leuchtet warm im Fenster.'] },

  // ---------- 木のおもちゃの店 ----------
  { id: 'kreisel', ja: 'こま', en: 'Spinning top', de: 'Kreisel', shop: 'holz', price: 12, use: 'hold', note: ['ひとひねりで、ずっと回る。', 'One twist and it spins for ages.', 'Einmal drehen, und er tanzt ewig.'] },
  { id: 'baum', ja: '木のちいさなツリー', en: 'Little wooden tree', de: 'Holzbäumchen', shop: 'holz', price: 14, use: 'hold', note: ['ツリーに飾る、ツリー。', 'A tree to hang on the tree.', 'Ein Baum für den Baum.'] },
  { id: 'trommel', ja: 'おもちゃの太鼓', en: 'Toy drum', de: 'Spielzeugtrommel', shop: 'holz', price: 20, use: 'hold', note: ['とん、とん。朝はやくは禁止。', 'Rat-a-tat. Not before breakfast.', 'Ram-tam-tam. Aber nicht vor dem Frühstück.'] },
  { id: 'auto', ja: '木の自動車', en: 'Wooden car', de: 'Holzauto', shop: 'holz', price: 22, use: 'hold', note: ['屋根にツリーをのせて帰り道。', 'Driving home with a tree on the roof.', 'Mit dem Baum auf dem Dach nach Hause.'] },
  { id: 'igel', ja: '木のはりねずみ', en: 'Wooden hedgehog', de: 'Holzigel', shop: 'holz', price: 24, use: 'hold', note: ['針は木くぎ。さわっても痛くない。', "His spines are wooden pegs. They don't prick.", 'Die Stacheln sind aus Holz und pieksen nicht.'] },
  { id: 'eule', ja: '木のふくろう', en: 'Wooden owl', de: 'Holzeule', shop: 'holz', price: 24, use: 'hold', note: ['夜の市場を、まるい目で見はる。', 'Watches the night market with round eyes.', 'Wacht mit runden Augen über den Markt.'] },
  { id: 'schaukel', ja: '木馬', en: 'Rocking horse', de: 'Schaukelpferd', shop: 'holz', price: 32, use: 'hold', note: ['ゆらゆら、どこまでも走っていける。', 'Rock away and ride as far as you like.', 'Schaukelnd bis ans Ende der Welt.'] },
  { id: 'haus', ja: '明かりの家', en: 'Light house', de: 'Lichterhaus', shop: 'holz', price: 36, use: 'hold', note: ['窓のむこうで、だれかが待っている。', 'Someone is waiting behind the windows.', 'Hinter den Fenstern wartet jemand.'] },
  { id: 'raeucher', ja: '煙出し人形', en: 'Incense smoker', de: 'Räuchermännchen', shop: 'holz', price: 42, use: 'hold', note: ['お香をたくと口から煙がぽわり。', 'Light the incense and smoke puffs from his mouth.', 'Mit Räucherkerze pafft er kleine Wölkchen.'] },
  { id: 'nuss', ja: 'くるみ割り人形', en: 'Nutcracker', de: 'Nussknacker', shop: 'holz', price: 48, use: 'hold', note: ['いかめしい顔で家を守る。', 'Guards the house with a stern face.', 'Bewacht mit strenger Miene das Haus.'] },
  { id: 'bogen', ja: 'アーチの燭台', en: 'Candle arch', de: 'Schwibbogen', shop: 'holz', price: 54, use: 'hold', note: ['鉱山の町で生まれた、七つの灯り。', 'Seven lights from the old mining towns.', 'Sieben Lichter aus dem Erzgebirge.'] },
  { id: 'pyramide', ja: 'クリスマスピラミッド', en: 'Christmas pyramid', de: 'Weihnachtspyramide', shop: 'holz', price: 65, use: 'hold', note: ['ろうそくの熱で羽根が回る。', 'The heat of the candles turns its blades.', 'Die Wärme der Kerzen dreht das Flügelrad.'] },

  // ---------- 毛糸の店 ----------
  { id: 'bommel', ja: '毛糸のポンポン', en: 'Pompom', de: 'Bommel', shop: 'woll', price: 9, use: 'hold', note: ['ふわふわ。いくつでも飾りたくなる。', "Fluffy. You'll want more than one.", 'So flauschig, dass einer nie reicht.'] },
  { id: 'filz', ja: 'フェルトのハート', en: 'Felt heart', de: 'Filzherz', shop: 'woll', price: 12, use: 'hold', note: ['ふちは白い糸で、ひと針ずつ。', 'Stitched by hand in white thread.', 'Von Hand mit weißem Garn genäht.'] },
  { id: 'socke', ja: 'クリスマスのくつした', en: 'Christmas stocking', de: 'Weihnachtssocke', shop: 'woll', price: 16, use: 'hold', note: ['大きいほど、期待もふくらむ。', 'The bigger it is, the bigger the hopes.', 'Je größer die Socke, desto größer die Hoffnung.'] },
  { id: 'handsch', ja: 'ちいさな手ぶくろ', en: 'Little mittens', de: 'Kleine Fäustlinge', shop: 'woll', price: 16, use: 'hold', note: ['ひもでつながった、ふたごの手ぶくろ。', 'Twins on a string.', 'Zwillinge an einer Schnur.'] },
  { id: 'wichtel', ja: 'ひげの小人', en: 'Bearded gnome', de: 'Weihnachtswichtel', shop: 'woll', price: 24, use: 'hold', note: ['夜中にこっそり片づけてくれるらしい。', 'They say he tidies up at night.', 'Nachts räumt er heimlich auf, sagt man.'] },
  { id: 'schaf', ja: '毛糸のひつじ', en: 'Woolly sheep', de: 'Wollschaf', shop: 'woll', price: 24, use: 'hold', note: ['この店の毛糸は、みんなこの子のおかげ。', 'All the wool in this shop is thanks to her.', 'Ihr verdankt der Laden seine Wolle.'] },
  { id: 'pulli', ja: 'ミニセーター', en: 'Mini jumper', de: 'Mini-Pullover', shop: 'woll', price: 26, use: 'hold', note: ['だれも着られない、いちばん小さい一着。', 'The smallest one of all. It fits nobody.', 'Der kleinste von allen. Er passt niemandem.'] },
  { id: 'ohren', ja: 'ふわふわ耳あて', en: 'Fluffy earmuffs', de: 'Ohrenschützer', shop: 'woll', price: 24, use: 'head', note: ['耳がどこかは気にしない。', "Don't ask where the ears are.", 'Wo die Ohren sind? Egal.'] },
  { id: 'schal', ja: '赤いマフラー', en: 'Red scarf', de: 'Wollschal', shop: 'woll', price: 28, use: 'neck', note: ['ペンギンの短い首にもぴったり。', "Fits even a penguin's short neck.", 'Passt sogar um den kurzen Pinguinhals.'] },
  { id: 'muetze', ja: 'サンタ帽', en: 'Santa hat', de: 'Weihnachtsmütze', shop: 'woll', price: 32, use: 'head', note: ['これをかぶれば気分はサンタ。', "Put it on and you're Santa.", 'Aufsetzen und Weihnachtsmann sein.'] },

  // ---------- 射的の景品 ----------
  { id: 'ente', ja: '木のあひる', en: 'Wooden duck', de: 'Holzente', shop: 'schiess', use: 'hold', note: ['引っぱると、かたかたついてくる。', 'Pull her along and she clatters after you.', 'Klappert brav hinter dir her.'] },
  { id: 'fuchs', ja: 'きつねのぬいぐるみ', en: 'Plush fox', de: 'Stofffuchs', shop: 'schiess', use: 'hold', note: ['しっぽがいちばんふかふか。', 'His tail is the softest part.', 'Am weichsten ist sein Schwanz.'] },
  { id: 'teddy', ja: 'テディベア', en: 'Teddy bear', de: 'Teddybär', shop: 'schiess', use: 'hold', note: ['射的の名手のあかし。', 'The mark of a sharpshooter.', 'Das Zeichen aller Meisterschützen.'] },
  { id: 'pingu', ja: 'ペンギンのぬいぐるみ', en: 'Plush penguin', de: 'Stoffpinguin', shop: 'schiess', use: 'hold', note: ['目が合うと、つれて帰るしかない。', 'Once your eyes meet, you have to take it home.', 'Einmal angeschaut, schon muss er mit.'] },
  { id: 'eisb', ja: 'しろくまのぬいぐるみ', en: 'Plush polar bear', de: 'Stoffeisbär', shop: 'schiess', use: 'hold', note: ['北極から来た。ペンギンに会うのは初めて。', "All the way from the Arctic. He's never met a penguin before.", 'Kommt vom Nordpol und hat noch nie einen Pinguin gesehen.'] },

  // ---------- 輪投げの景品 ----------
  { id: 'fisch', ja: '木のさかな', en: 'Wooden fish', de: 'Holzfisch', shop: 'ring', use: 'hold', note: ['ペンギンが見つめてしまう、罪なやつ。', "Penguins can't stop staring at it.", 'Pinguine starren ihn viel zu lange an.'] },
  { id: 'schwan', ja: 'ガラスの白鳥', en: 'Glass swan', de: 'Glasschwan', shop: 'ring', use: 'hold', note: ['首のカーブに、輪がかかりそう。', 'Her neck looks ready for a ring.', 'Um ihren Hals passt glatt ein Ring.'] },
  { id: 'rentier', ja: '木のトナカイ', en: 'Wooden reindeer', de: 'Holzrentier', shop: 'ring', use: 'hold', note: ['輪投げ名人だけの相棒。', 'A companion for ring toss champions only.', 'Der Gefährte für wahre Ringwurfprofis.'] },
  { id: 'kranz', ja: 'もみのリース', en: 'Fir wreath', de: 'Tannenkranz', shop: 'ring', use: 'hold', note: ['大きすぎる輪は、飾りになりました。', 'The ring that was too big to throw.', 'Der Ring, der zum Werfen zu groß war.'] },

  // ---------- くじ引き限定(ドイツの幸運のお守りなど) ----------
  { id: 'klee', ja: '四つ葉のクローバー', en: 'Four-leaf clover', de: 'Glücksklee', shop: 'los', use: 'hold', note: ['くじ限定。年の終わりに贈る幸運。', 'Prize draw only. Luck to give at the end of the year.', 'Nur an der Losbude. Glück zum Jahreswechsel.'] },
  { id: 'hufe', ja: '金の蹄鉄', en: 'Golden horseshoe', de: 'Hufeisen', shop: 'los', use: 'hold', note: ['くじ限定。幸運がこぼれないよう上向きに。', 'Prize draw only. Open side up, so the luck stays in.', 'Nur an der Losbude. Nach oben offen, damit das Glück bleibt.'] },
  { id: 'gpilz', ja: 'しあわせのきのこ', en: 'Lucky mushroom', de: 'Glückspilz', shop: 'los', use: 'hold', note: ['くじ限定。ドイツで「幸運な人」のこと。', 'Prize draw only. In German, a lucky person is a "lucky mushroom".', 'Nur an der Losbude. Wer ihn zieht, ist selbst einer.'] },
  { id: 'schwein', ja: 'しあわせのぶた', en: 'Lucky pig', de: 'Glücksschwein', shop: 'los', use: 'hold', note: ['くじ限定。四つ葉をくわえてやってくる。', 'Prize draw only. It brings you a clover.', 'Nur an der Losbude. Es bringt dir ein Kleeblatt.'] },
  { id: 'goldp', ja: '金のペンギン', en: 'Golden penguin', de: 'Goldpinguin', shop: 'los', use: 'hold', note: ['くじ限定。なでるとご利益があるとか。', 'Prize draw only. Stroke it for good luck, they say.', 'Nur an der Losbude. Streicheln soll Glück bringen.'] },
  { id: 'lok', ja: 'おもちゃの汽車', en: 'Toy train', de: 'Spielzeuglok', shop: 'los', use: 'hold', note: ['くじ限定。煙突からわたの煙。', 'Prize draw only. Cotton smoke from the chimney.', 'Nur an der Losbude. Mit Watterauch aus dem Schornstein.'] },
  { id: 'glocke', ja: '金のベル', en: 'Golden bell', de: 'Goldglocke', shop: 'los', use: 'hold', note: ['くじ限定。澄んだ音がする。', 'Prize draw only. It rings clear as ice.', 'Nur an der Losbude. Mit glockenklarem Ton.'] },

  // ---------- サンタのプレゼント限定 ----------
  { id: 'geschenk', ja: 'プレゼントの箱', en: 'Present', de: 'Geschenk', shop: 'santa', use: 'hold', note: ['サンタ限定。あけずに飾るのが通。', 'From Santa only. Connoisseurs leave it wrapped.', 'Nur vom Weihnachtsmann. Kenner lassen es zu.'] },
  { id: 'sack', ja: 'おもちゃの袋', en: 'Sack of toys', de: 'Geschenkesack', shop: 'santa', use: 'hold', note: ['サンタ限定。中でなにかが鳴っている。', 'From Santa only. Something is jingling inside.', 'Nur vom Weihnachtsmann. Darin klingelt etwas.'] },
  { id: 'weihn', ja: 'サンタクロース', en: 'Santa Claus', de: 'Weihnachtsmann', shop: 'santa', use: 'hold', note: ['サンタ限定。本人もお気に入り。', 'From Santa only. He rather likes it himself.', 'Nur vom Weihnachtsmann. Er findet sich gut getroffen.'] },
  { id: 'schlitten', ja: 'サンタのそり', en: "Santa's sleigh", de: 'Weihnachtsschlitten', shop: 'santa', use: 'hold', note: ['サンタ限定。夜空をすべる音がする。', 'From Santa only. You can almost hear it glide.', 'Nur vom Weihnachtsmann. Man hört ihn fast gleiten.'] },

  // ---------- ツリーが育った記念 ----------
  { id: 'spitze', ja: 'ツリーのてっぺんの星', en: 'Tree-top star', de: 'Baumspitze', shop: 'fest', use: 'hold', note: ['ツリーが育った記念。てっぺんに、もう1つ。', 'For helping the tree grow. A spare for the top.', 'Weil der Baum gewachsen ist. Eine Ersatzspitze.'] },
  { id: 'schnuppe', ja: '流れ星', en: 'Shooting star', de: 'Sternschnuppe', shop: 'fest', use: 'hold', note: ['ツリーが育った記念。願いごとは三回まで。', 'For helping the tree grow. Three wishes at most.', 'Weil der Baum gewachsen ist. Höchstens drei Wünsche.'] },
  { id: 'krone', ja: '光のかんむり', en: 'Crown of lights', de: 'Lichterkrone', shop: 'fest', use: 'hold', note: ['ツリーが育った記念。暗い冬に光を運ぶ。', 'For helping the tree grow. It brings light to the dark winter.', 'Weil der Baum gewachsen ist. Sie bringt Licht in den Winter.'] },

  // ---------- 鉄板焼きの店(お好み焼きやたこ焼きの、クリスマスマーケット版) ----------
  { id: 'kraut', ja: 'クラウトお好み焼き', en: 'Kraut okonomiyaki', de: 'Kraut-Okonomiyaki', shop: 'platte', price: 14, use: 'eat', note: ['キャベツのかわりにザワークラウト。マヨネーズは雪の結晶。', 'Made with sauerkraut and topped with a mayo snowflake.', 'Mit Sauerkraut und einer Schneeflocke aus Mayonnaise.'] },
  { id: 'knoedel', ja: 'ころころクネーデル', en: 'Takoyaki dumplings', de: 'Takoyaki-Knödel', shop: 'platte', price: 12, use: 'eat', note: ['たこ焼き器でくるくる焼いた団子。中はチーズ。', 'Dumplings turned in a takoyaki pan, with cheese inside.', 'Knödel aus der Takoyaki-Pfanne, innen mit Käse.'] },
  { id: 'spaetzle', ja: '焼きシュペッツレ', en: 'Fried spaetzle', de: 'Gebratene Spätzle', shop: 'platte', price: 13, use: 'eat', note: ['見た目は焼きそば。赤いのは紫キャベツ。', 'It could pass for yakisoba. The red bits are pickled cabbage.', 'Sieht aus wie Yakisoba. Das Rote ist Rotkohl.'] },
  { id: 'flamm', ja: 'フラムクーヘン', en: 'Flammkuchen', de: 'Flammkuchen', shop: 'platte', price: 15, use: 'eat', note: ['うすい生地に玉ねぎとベーコン。ぱりぱり。', 'Paper-thin and crisp, with onion and bacon.', 'Hauchdünn und knusprig, mit Zwiebeln und Speck.'] },
  { id: 'koch', ja: 'ちいさな料理長', en: 'Little chef', de: 'Kleiner Koch', shop: 'platte', price: 26, use: 'hold', note: ['へらさばきは、この道30年。', 'Thirty years with a spatula in hand.', 'Seit dreißig Jahren am Pfannenwender.'] },

  // ---------- りんごあめの店 ----------
  { id: 'liebes', ja: 'りんごあめ', en: 'Candy apple', de: 'Liebesapfel', shop: 'apfel', price: 10, use: 'eat', note: ['かたい。くちばしには、とてもかたい。', 'Hard. Very hard, if you have a beak.', 'Hart. Für einen Schnabel sogar sehr hart.'] },
  { id: 'traube', ja: 'ぶどうあめ', en: 'Candied grapes', de: 'Zuckertrauben', shop: 'apfel', price: 9, use: 'eat', note: ['ぱりっと割れて、中はみずみずしい。', 'They crack like ice, then burst with juice.', 'Außen knackt es, innen ist es saftig.'] },
  { id: 'watte', ja: 'わたあめ', en: 'Candyfloss', de: 'Zuckerwatte', shop: 'apfel', price: 8, use: 'eat', note: ['雪だるまではありません。', 'Not a snowman.', 'Kein Schneemann.'] },
  { id: 'eis', ja: '新雪のかき氷', en: 'Fresh-snow shaved ice', de: 'Schnee mit Sirup', shop: 'apfel', price: 7, use: 'eat', note: ['冬の夜に食べるのが、ペンギン流。', 'Eaten on a winter night, as penguins do.', 'In der Winternacht gegessen, wie es Pinguine mögen.'] },
  { id: 'lolli', ja: 'うずまきキャンディ', en: 'Swirly lollipop', de: 'Spirallutscher', shop: 'apfel', price: 12, use: 'hold', note: ['見ていると、目がまわる。', "Stare too long and you'll get dizzy.", 'Wer zu lange hinschaut, dem wird schwindlig.'] },

  // ---------- 焼き栗の店 ----------
  { id: 'maroni', ja: '焼き栗', en: 'Roast chestnuts', de: 'Heiße Maronen', shop: 'maroni', price: 8, use: 'eat', note: ['紙ぶくろごと、カイロのかわりに。', 'The bag keeps your flippers warm, too.', 'Die Tüte wärmt auch die Flossen.'] },
  { id: 'kartoffel', ja: 'じゃがバター', en: 'Buttered potato', de: 'Ofenkartoffel mit Butter', shop: 'maroni', price: 9, use: 'eat', note: ['湯気の向こうで、バターがとける。', 'Butter melting behind a cloud of steam.', 'Im Dampf schmilzt die Butter.'] },
  { id: 'mais', ja: '焼きとうもろこし', en: 'Grilled corn', de: 'Gegrillter Mais', shop: 'maroni', price: 10, use: 'eat', note: ['こげた香りにつられて、みんな来る。', 'One whiff and everyone comes running.', 'Der Duft lockt alle an.'] },
  { id: 'eichh', ja: '木のりす', en: 'Wooden squirrel', de: 'Holzeichhörnchen', shop: 'maroni', price: 24, use: 'hold', note: ['栗の数が合わないのは、この子のせい。', "If you're a chestnut short, ask him.", 'Fehlt eine Marone, war er es.'] },

  // ---------- 魚の炙り焼きの店 ----------
  { id: 'lachs', ja: '炎のサーモン', en: 'Flame-grilled salmon', de: 'Flammlachs', shop: 'fischb', price: 16, use: 'eat', note: ['板に留めて、たき火でじっくりあぶる。', 'Pinned to a plank and roasted by an open fire.', 'Auf dem Brett am offenen Feuer gegart.'] },
  { id: 'fischbr', ja: 'おさかなサンド', en: 'Fish roll', de: 'Fischbrötchen', shop: 'fischb', price: 11, use: 'eat', note: ['行列のほとんどがペンギン。', 'The queue is mostly penguins.', 'In der Schlange stehen fast nur Pinguine.'] },
  { id: 'tinten', ja: 'いかの姿焼き', en: 'Grilled squid', de: 'Gegrillter Tintenfisch', shop: 'fischb', price: 13, use: 'eat', note: ['あまからいタレを、二度ぬりで。', 'Brushed twice with a sweet and salty sauce.', 'Zweimal mit süß-salziger Soße bestrichen.'] },
  { id: 'boot', ja: '小さな漁船', en: 'Little fishing boat', de: 'Kleines Fischerboot', shop: 'fischb', price: 26, use: 'hold', note: ['今夜の魚は、この船で。', "Tonight's catch came in on this one.", 'Mit diesem Kahn kam der Fang von heute.'] },

  // ---------- ワッフルの店 ----------
  { id: 'waffel', ja: 'ハートのワッフル', en: 'Heart waffle', de: 'Herzwaffel', shop: 'waffel', price: 9, use: 'eat', note: ['5つのハートを、けんかせずに分ける。', 'Five hearts. Try to share them nicely.', 'Fünf Herzen zum Teilen, ganz ohne Streit.'] },
  { id: 'fischw', ja: 'おさかなワッフル', en: 'Fish waffle', de: 'Fischwaffel', shop: 'waffel', price: 10, use: 'eat', note: ['たい焼きのいとこ。しっぽまでジャム入り。', 'A cousin of taiyaki, with jam right down to the tail.', 'Mit Taiyaki verwandt und bis in den Schwanz voll Marmelade.'] },
  { id: 'crepe', ja: 'クレープ', en: 'Crêpe', de: 'Crêpe', shop: 'waffel', price: 11, use: 'eat', note: ['包み紙は、上から順にやぶるのがコツ。', 'The trick is to tear the paper from the top.', 'Der Trick: das Papier von oben abreißen.'] },
  { id: 'striezel', ja: 'くるくるパン', en: 'Chimney cake', de: 'Baumstriezel', shop: 'waffel', price: 13, use: 'eat', note: ['棒に巻いて、炭火の上でくるくる。', 'Wound round a roller and turned over the coals.', 'Um eine Walze gewickelt und über Glut gedreht.'] },
  { id: 'honig', ja: 'はちみつのつぼ', en: 'Honey pot', de: 'Honigtopf', shop: 'waffel', price: 18, use: 'hold', note: ['しろくまには見せないこと。', "Don't let the polar bear see it.", 'Bloß nicht dem Eisbären zeigen.'] },

  // ---------- あかりの店 ----------
  { id: 'bienen', ja: 'みつろうキャンドル', en: 'Beeswax candle', de: 'Bienenwachskerze', shop: 'kerze', price: 13, use: 'hold', note: ['灯すと、ほんのり甘い香り。', 'It smells faintly of honey when lit.', 'Duftet beim Brennen leicht nach Honig.'] },
  { id: 'papierl', ja: '紙ちょうちん', en: 'Paper lantern', de: 'Papierlaterne', shop: 'kerze', price: 16, use: 'hold', note: ['ドイツの子は11月の聖マルティンの日に、これを持って歩く。', "German children carry them on St Martin's Day in November.", 'Damit ziehen die Kinder am Martinstag durch die Straßen.'] },
  { id: 'eislicht', ja: '氷のキャンドル', en: 'Ice lantern', de: 'Eislicht', shop: 'kerze', price: 20, use: 'hold', note: ['氷の中で、火がゆれる。', 'A flame dancing inside the ice.', 'Im Eis tanzt eine Flamme.'] },
  { id: 'mond', ja: 'お月さまのランタン', en: 'Moon lantern', de: 'Mondlaterne', shop: 'kerze', price: 24, use: 'hold', note: ['くもりの夜の、かわりの月。', 'A spare moon for cloudy nights.', 'Ein Ersatzmond für bewölkte Nächte.'] },
  { id: 'adkranz', ja: 'アドベントクランツ', en: 'Advent wreath', de: 'Adventskranz', shop: 'kerze', price: 40, use: 'hold', note: ['日曜日ごとに1本ずつ、4本の灯り。', 'Four candles, one more lit each Sunday.', 'Vier Kerzen, jeden Sonntag eine mehr.'] },

  // ---------- お面の店 ----------
  { id: 'mschnee', ja: '雪だるまのお面', en: 'Snowman mask', de: 'Schneemannmaske', shop: 'maske', price: 22, use: 'head', note: ['室内ではとけません。', 'Does not melt indoors.', 'Schmilzt auch drinnen nicht.'] },
  { id: 'mrent', ja: 'トナカイのお面', en: 'Reindeer mask', de: 'Rentiermaske', shop: 'maske', price: 24, use: 'head', note: ['赤い鼻は、夜道の目じるし。', 'The red nose lights the way.', 'Die rote Nase weist den Weg.'] },
  { id: 'mweihn', ja: 'サンタのお面', en: 'Santa mask', de: 'Weihnachtsmannmaske', shop: 'maske', price: 26, use: 'head', note: ['本人が来たときは、そっとはずす。', 'Best taken off when the real one turns up.', 'Kommt der echte, lieber schnell absetzen.'] },
  { id: 'mfuchs', ja: 'きつねのお面', en: 'Fox mask', de: 'Fuchsmaske', shop: 'maske', price: 28, use: 'head', note: ['東の国の神社から来たらしい、白いきつね。', 'A white fox, said to come from a shrine in the far east.', 'Ein weißer Fuchs, angeblich von einem Schrein im fernen Osten.'] },
  { id: 'mkramp', ja: 'クランプスのお面', en: 'Krampus mask', de: 'Krampusmaske', shop: 'maske', price: 36, use: 'head', note: ['悪い子をさがす鬼。なまはげと気が合う。', "A demon who hunts for naughty children. He'd get on well with a namahage.", 'Er sucht die Unartigen. Mit dem japanischen Namahage versteht er sich gut.'] },

  // ---------- むかしのおもちゃの店 ----------
  { id: 'windrad', ja: 'かざぐるま', en: 'Pinwheel', de: 'Windrad', shop: 'spiel', price: 11, use: 'hold', note: ['走ると回る。止まると止まる。', 'Run and it spins. Stop and it stops.', 'Rennst du, dreht es sich. Stehst du, steht es.'] },
  { id: 'yoyo', ja: '水ヨーヨー', en: 'Water balloon yo-yo', de: 'Wasserball-Jo-Jo', shop: 'spiel', price: 12, use: 'hold', note: ['寒さでこおると、ただの雪玉になる。', "If it freezes, it's just a snowball.", 'Wenn es gefriert, ist es nur noch ein Schneeball.'] },
  { id: 'fangb', ja: 'けん玉', en: 'Kendama', de: 'Kendama', shop: 'spiel', price: 18, use: 'hold', note: ['ヨーロッパの玉受け遊びが、日本で育った姿。', 'A European cup-and-ball game that grew up in Japan.', 'Ein europäisches Fangspiel, das in Japan groß wurde.'] },
  { id: 'murmel', ja: 'ビー玉のびん', en: 'Jar of marbles', de: 'Murmelglas', shop: 'spiel', price: 20, use: 'hold', note: ['ひとつずつ、中に冬の空が入っている。', 'Each one holds a tiny winter sky.', 'In jeder steckt ein kleiner Winterhimmel.'] },
  { id: 'hampel', ja: 'ひもで踊る人形', en: 'Jumping jack', de: 'Hampelmann', shop: 'spiel', price: 22, use: 'hold', note: ['ひもを引くと、手足がぴょこん。', 'Pull the string and up go his arms and legs.', 'Zieh an der Schnur, und er hampelt los.'] },

  // ---------- 音の店 ----------
  { id: 'pfeife', ja: '小鳥の水笛', en: 'Bird whistle', de: 'Vogelpfeife', shop: 'klang', price: 14, use: 'hold', note: ['水を入れて吹くと、ぴよぴよ鳴く。', 'Fill it with water and it warbles.', 'Mit Wasser gefüllt, zwitschert sie.'] },
  { id: 'schellen', ja: 'そりの鈴', en: 'Sleigh bells', de: 'Schlittenschellen', shop: 'klang', price: 18, use: 'hold', note: ['しゃんしゃん鳴らすと、サンタとまちがわれる。', "Shake them and people think you're Santa.", 'Wer damit klingelt, wird für den Weihnachtsmann gehalten.'] },
  { id: 'windsp', ja: '冬の風鈴', en: 'Winter wind chime', de: 'Winterwindspiel', shop: 'klang', price: 24, use: 'hold', note: ['北風のための、すずしすぎる音色。', 'A cool chime made for the north wind.', 'Ein kühler Klang für den Nordwind.'] },
  { id: 'akko', ja: 'アコーディオン', en: 'Accordion', de: 'Akkordeon', shop: 'klang', price: 34, use: 'hold', note: ['広場のどこかで、いつも鳴っている。', 'Somewhere on the square, one is always playing.', 'Irgendwo auf dem Platz spielt immer eins.'] },
  { id: 'spieluhr', ja: 'オルゴール', en: 'Music box', de: 'Spieluhr', shop: 'klang', price: 46, use: 'hold', note: ['ふたを開けると「もみの木」。', 'Open the lid and it plays "O Christmas Tree".', 'Deckel auf, und es erklingt „O Tannenbaum“.'] },

  // ---------- 福の店 ----------
  { id: 'marien', ja: 'てんとう虫', en: 'Ladybird', de: 'Marienkäfer', shop: 'glueck', price: 14, use: 'hold', note: ['背中の点は、幸運の数。', 'One piece of luck for every dot.', 'Für jeden Punkt ein Stück Glück.'] },
  { id: 'pfennig', ja: '幸運のコイン', en: 'Lucky penny', de: 'Glückspfennig', shop: 'glueck', price: 16, use: 'hold', note: ['まんなかの穴は、ご縁を結ぶため。', 'The hole is there to tie good things together.', 'Durch das Loch fädelt man das Glück auf.'] },
  { id: 'daruma', ja: '願かけ雪だるま', en: 'Wishing snowman', de: 'Wunschschneemann', shop: 'glueck', price: 22, use: 'hold', note: ['願いがかなったら、もう片方の目を描く。', 'When your wish comes true, paint in the other eye.', 'Geht der Wunsch in Erfüllung, malst du das zweite Auge.'] },
  { id: 'schorn', ja: 'えんとつ屋さん', en: 'Chimney sweep', de: 'Schornsteinfeger', shop: 'glueck', price: 28, use: 'hold', note: ['ドイツでは、出会うと幸運がくる。', 'In Germany, meeting one brings you luck.', 'Wer ihm begegnet, hat Glück.'] },
  { id: 'winkp', ja: '招きペンギン', en: 'Beckoning penguin', de: 'Winkepinguin', shop: 'glueck', price: 32, use: 'hold', note: ['小判のかわりに、いわしを一匹。', 'It holds a sardine where the gold coin should be.', 'Statt der Goldmünze hält er eine Sardine.'] },

  // ---------- 金魚すくいの景品 ----------
  { id: 'goldf', ja: 'ガラスの金魚', en: 'Glass goldfish', de: 'Glasgoldfisch', shop: 'teich', use: 'hold', note: ['水がなくても、すずしい顔。', 'Perfectly happy out of the water.', 'Fühlt sich auch ohne Wasser wohl.'] },
  { id: 'beutel', ja: 'ふくろの金魚', en: 'Goldfish in a bag', de: 'Goldfisch im Beutel', shop: 'teich', use: 'hold', note: ['家に帰るまで、食べない約束。', 'You promised not to eat it on the way home.', 'Versprochen: Unterwegs wird nicht genascht.'] },
  { id: 'koi', ja: 'にしきごい', en: 'Koi carp', de: 'Koi', shop: 'teich', use: 'hold', note: ['池のぬしが、名刺がわりにくれた。', 'A calling card from the master of the pond.', 'Die Visitenkarte vom Herrn des Teichs.'] },

  // ---------- 雪だるま落としの景品 ----------
  { id: 'klotz', ja: '積み木', en: 'Building blocks', de: 'Bauklötze', shop: 'turm', use: 'hold', note: ['落とすより、積むほうがむずかしい。', 'Stacking is harder than knocking down.', 'Stapeln ist schwerer als Umwerfen.'] },
  { id: 'schneem', ja: 'ちびっこ雪だるま', en: 'Little snowman', de: 'Kleiner Schneemann', shop: 'turm', use: 'hold', note: ['落ちなかった、いちばん上の子。', 'The one on top who never fell.', 'Der von ganz oben, der nie gefallen ist.'] },
  { id: 'matrj', ja: '入れ子ペンギン', en: 'Nesting penguin', de: 'Matroschka-Pinguin', shop: 'turm', use: 'hold', note: ['あけてもあけてもペンギン。', 'Penguins all the way down.', 'Innen: noch ein Pinguin. Und noch einer.'] },

  // ---------- クッキーの型ぬきの景品 ----------
  { id: 'kekst', ja: 'ツリーのクッキー', en: 'Tree biscuit', de: 'Tannenkeks', shop: 'keks', use: 'hold', note: ['アイシングの灯りつき。', 'With lights made of icing.', 'Mit Lichtern aus Zuckerguss.'] },
  { id: 'ausst', ja: '星の抜き型', en: 'Star cutter', de: 'Ausstechform', shop: 'keks', use: 'hold', note: ['これがあれば、もう割らない。', "With this, you'll never crack one again.", 'Damit bricht dir keiner mehr.'] },
  { id: 'keksm', ja: 'ジンジャーブレッドマン', en: 'Gingerbread man', de: 'Lebkuchenmann', shop: 'keks', use: 'hold', note: ['つかまえられるものなら、つかまえてごらん。', "Run, run, as fast as you can. You can't catch him!", 'Fang mich doch, wenn du kannst!'] },

  // ---------- 缶たおしの景品 ----------
  { id: 'dosent', ja: '糸電話', en: 'Tin can phone', de: 'Dosentelefon', shop: 'dose', use: 'hold', note: ['たおした缶の、第二の人生。', 'A second life for knocked-down cans.', 'Das zweite Leben umgeworfener Dosen.'] },
  { id: 'blechp', ja: 'ブリキのペンギン', en: 'Tin penguin', de: 'Blechpinguin', shop: 'dose', use: 'hold', note: ['ねじを巻くと、よちよち歩く。', 'Wind it up and it waddles.', 'Aufgezogen watschelt er los.'] },
  { id: 'blechr', ja: 'ブリキのロボット', en: 'Tin robot', de: 'Blechroboter', shop: 'dose', use: 'hold', note: ['目が光る。心もあるらしい。', 'Its eyes light up. They say it has a heart, too.', 'Die Augen leuchten. Ein Herz soll er auch haben.'] },

  // ---------- ハンマーの景品 ----------
  { id: 'holzh', ja: 'お祭りの大づち', en: 'Fairground mallet', de: 'Festhammer', shop: 'lukas', use: 'hold', note: ['振りまわすときは、まわりを見て。', 'Look around before you swing it.', 'Vor dem Schwingen bitte umschauen.'] },
  { id: 'medaille', ja: '力じまんのメダル', en: 'Strongman medal', de: 'Kraftmedaille', shop: 'lukas', use: 'neck', note: ['市場いちばんの力もち。', 'For the strongest at the market.', 'Für den Stärksten auf dem Markt.'] },
  { id: 'pokal', ja: '金のカップ', en: 'Golden cup', de: 'Goldpokal', shop: 'lukas', use: 'hold', note: ['ホットワインを入れてはいけません。', 'Please do not fill with mulled wine.', 'Bitte nicht mit Glühwein füllen.'] },

  // ---------- いたずら小人たたきの景品 ----------
  { id: 'tuer', ja: '小人の扉', en: 'Gnome door', de: 'Wichteltür', shop: 'wichtel', use: 'hold', note: ['壁に立てておくと、夜だけ開く。', 'Lean it on a wall. It opens only at night.', 'An die Wand gelehnt, öffnet sie sich nur nachts.'] },
  { id: 'frech', ja: 'いたずら小人', en: 'Cheeky gnome', de: 'Frecher Wichtel', shop: 'wichtel', use: 'hold', note: ['反省している顔。たぶん。', 'He looks sorry. Probably.', 'Er guckt reumütig. Vermutlich.'] },
  { id: 'pilzh', ja: 'きのこの家', en: 'Mushroom house', de: 'Pilzhaus', shop: 'wichtel', use: 'hold', note: ['小人の別荘。雨もりはしない。', "A gnome's holiday home. No leaks.", 'Das Ferienhaus der Wichtel. Garantiert dicht.'] },

  // ---------- リボンひきと幸運の輪だけの大当たり ----------
  { id: 'kranich', ja: '金の折り鶴', en: 'Golden paper crane', de: 'Goldkranich', shop: 'faden', use: 'hold', note: ['リボンひきの大当たり。千羽めの一羽。', 'The top prize of the ribbon pull. Number one thousand.', 'Der Hauptgewinn beim Bänderziehen. Der tausendste.'] },
  { id: 'karus', ja: 'メリーゴーラウンド', en: 'Carousel', de: 'Karussell', shop: 'rad', use: 'hold', note: ['幸運の輪の大当たり。こちらもよく回る。', 'The top prize of the lucky wheel. It spins well, too.', 'Der Hauptgewinn am Glücksrad. Dreht sich auch ganz gut.'] },
  ...NEW_ITEMS, // v1.1 で増えた物(items4.js)
];
// __proto__: null … 'constructor' のような、どんな表にもはじめから入っている名前を、グッズと取りちがえないため
export const ITEM = { __proto__: null, ...Object.fromEntries(ITEMS.map((i) => [i.id, i])) };
export const TOTAL = ITEMS.length;
// どこに身につけるか: h=頭 g=めがね n=首 b=上着 p=ズボン f=くつ d=手
export const SLOT = { __proto__: null, head: 'h', eyes: 'g', neck: 'n', body: 'b', legs: 'p', feet: 'f', hold: 'd', eat: 'd', drink: 'd' };
export const wearable = (id) => SLOT[ITEM[id].use] !== 'd';
export const kept = (id) => ITEM[id].shop === 'ehre'; // たくさん集めた記念品は、売ったりわたしたりできない
export const edible = (id) => ['eat', 'drink'].includes(ITEM[id].use);
export const DECO = ITEMS.filter((i) => !edible(i.id));
const from = (shop) => ITEMS.filter((i) => i.shop === shop).map((i) => i.id);
export const LOTTERY_ITEMS = from('los');
export const SANTA_ITEMS = from('santa');
export const FEST_ITEMS = from('fest');

// 出店。kind: food=食べもの goods=雑貨 play=腕だめし luck=運だめし。keeper=店員のペンギンの種類、wear=店員の身なり
export const STALLS = [
  { id: 'glueh', kind: 'food', ja: 'ホットワイン', en: 'Mulled Wine', de: 'Glühwein', colors: ['#b3202c', '#fff4e2'], keeper: 1 },
  { id: 'schmalz', kind: 'food', ja: '揚げ菓子', en: 'Doughnuts', de: 'Schmalzkuchen', colors: ['#d1487a', '#fff4e2'], keeper: 4 },
  { id: 'wurst', kind: 'food', ja: '焼きソーセージ', en: 'Grilled Sausage', de: 'Bratwurst', colors: ['#c2571a', '#fff4e2'], keeper: 3 },
  { id: 'lebk', kind: 'food', ja: '焼き菓子', en: 'Gingerbread', de: 'Lebkuchen', colors: ['#8a5226', '#ffe9c9'], keeper: 2 },
  { id: 'platte', kind: 'food', ja: '鉄板焼き', en: 'Hot Plate', de: 'Eisenplatte', colors: ['#7d1f1a', '#ffd9a0'], keeper: 6 },
  { id: 'apfel', kind: 'food', ja: 'りんごあめ', en: 'Candy Apples', de: 'Liebesäpfel', colors: ['#d4213d', '#ffe3ea'], keeper: 8 },
  { id: 'maroni', kind: 'food', ja: '焼き栗', en: 'Roast Chestnuts', de: 'Heiße Maronen', colors: ['#5b3a22', '#f6d9a8'], keeper: 9 },
  { id: 'fischb', kind: 'food', ja: '魚の炙り焼き', en: 'Fish Grill', de: 'Flammlachs', colors: ['#14506b', '#e6f6ff'], keeper: 10 },
  { id: 'waffel', kind: 'food', ja: 'ワッフル', en: 'Waffles', de: 'Waffeln', colors: ['#b9772a', '#fff1d0'], keeper: 12 },
  { id: 'kaffee', kind: 'food', ja: 'コーヒー', en: 'Coffee House', de: 'Kaffeehaus', colors: ['#5a3a28', '#f3e2c4'], keeper: 7, wear: { b: 'weste', n: 'fliege' } },
  { id: 'gold', kind: 'food', ja: '黄金ジュース', en: 'Golden Juice', de: 'Goldsaft-Garten', colors: ['#d99a14', '#fffbe8'], keeper: 13, wear: { h: 'tirol', b: 'strick' } },
  { id: 'kueche', kind: 'food', ja: 'ドイツ食堂', en: 'German Kitchen', de: 'Wirtshaus', colors: ['#2f5a3a', '#ffe9c0'], keeper: 10, wear: { b: 'kochj' } },

  { id: 'glas', kind: 'goods', ja: '飾りもの', en: 'Ornaments', de: 'Christbaumschmuck', colors: ['#5b2a6e', '#f7e9ff'], keeper: 5 },
  { id: 'holz', kind: 'goods', ja: '木のおもちゃ', en: 'Wooden Toys', de: 'Holzkunst', colors: ['#7a2c1d', '#ffe3b8'], keeper: 11 },
  { id: 'woll', kind: 'goods', ja: '毛糸のお店', en: 'Woollens', de: 'Wollwaren', colors: ['#2c6f8f', '#fff4e2'], keeper: 7 },
  { id: 'kerze', kind: 'goods', ja: 'あかりの店', en: 'Candles & Lanterns', de: 'Kerzen & Laternen', colors: ['#8a4b10', '#ffeab0'], keeper: 14 },
  { id: 'maske', kind: 'goods', ja: 'お面', en: 'Masks', de: 'Masken', colors: ['#3b2a6b', '#ffe9c9'], keeper: 15, wear: { h: 'mfuchs' } },
  { id: 'spiel', kind: 'goods', ja: 'むかしのおもちゃ', en: 'Old-time Toys', de: 'Altes Spielzeug', colors: ['#1f6f6b', '#fff0c8'], keeper: 16 },
  { id: 'klang', kind: 'goods', ja: '音の店', en: 'Bells & Chimes', de: 'Klangwerkstatt', colors: ['#2f4a7c', '#f3f1ff'], keeper: 13 },
  { id: 'glueck', kind: 'goods', ja: '福の店', en: 'Lucky Charms', de: 'Glücksbringer', colors: ['#a3161f', '#ffe27a'], keeper: 0 },
  { id: 'musik', kind: 'goods', ja: '楽器の店', en: 'Music Shop', de: 'Musikladen', colors: ['#7a1f3a', '#ffe3a3'], keeper: 4, wear: { h: 'zylinder', n: 'fliege' } },
  { id: 'schnee', kind: 'goods', ja: '雪あそび', en: 'Snow Fun', de: 'Schneespaß', colors: ['#3f8fc9', '#ffffff'], keeper: 11, wear: { h: 'norwm', b: 'skijack' } },
  { id: 'andenk', kind: 'goods', ja: 'ドイツみやげ', en: 'German Souvenirs', de: 'Andenken', colors: ['#24272f', '#f2c12e'], keeper: 17, wear: { h: 'bollen', p: 'dirndl' } },
  { id: 'kleid', kind: 'goods', ja: '冬の服', en: 'Winter Clothes', de: 'Wintermode', colors: ['#9a2f4a', '#fff1e2'], keeper: 2, wear: { b: 'norweg' } },
  { id: 'hose', kind: 'goods', ja: 'ズボンとスカート', en: 'Trousers & Skirts', de: 'Hosen & Röcke', colors: ['#2f4a8a', '#ffe9c9'], keeper: 6, wear: { b: 'ringel', p: 'lederh' } },
  { id: 'schuh', kind: 'goods', ja: 'くつ', en: 'Shoes & Boots', de: 'Schuhe & Stiefel', colors: ['#6b4226', '#ffe9c0'], keeper: 9, wear: { b: 'zopf', n: 'karos' } },
  { id: 'hut', kind: 'goods', ja: 'ぼうし', en: 'Hats & Caps', de: 'Hüte & Mützen', colors: ['#3a6b46', '#fff4d8'], keeper: 14, wear: { h: 'pudel' } },
  { id: 'brille', kind: 'goods', ja: 'めがねと小物', en: 'Glasses & Trinkets', de: 'Brillen & Schmuck', colors: ['#5a3a8a', '#ffe6f2'], keeper: 3, wear: { g: 'sonnenb', n: 'lichtk' } },

  { id: 'schiess', kind: 'play', ja: '射的', en: 'Shooting Gallery', de: 'Schießbude', colors: ['#1d4f91', '#fff4e2'], keeper: 13 },
  { id: 'ring', kind: 'play', ja: '輪投げ', en: 'Ring Toss', de: 'Ringwurf', colors: ['#1c7a5a', '#fff4e2'], keeper: 17 },
  { id: 'teich', kind: 'play', ja: '金魚すくい', en: 'Goldfish Scoop', de: 'Goldfischteich', colors: ['#1c6fa8', '#ffe1d2'], keeper: 1 },
  { id: 'turm', kind: 'play', ja: '雪だるま落とし', en: 'Snowman Stack', de: 'Schneemann-Klopfen', colors: ['#4a7fb5', '#ffffff'], keeper: 5 },
  { id: 'keks', kind: 'play', ja: 'クッキーの型ぬき', en: 'Biscuit Carving', de: 'Plätzchen-Ritzen', colors: ['#a5622a', '#fff0d4'], keeper: 3 },
  { id: 'dose', kind: 'play', ja: '雪玉で缶たおし', en: 'Snowball Can Toss', de: 'Dosenwerfen', colors: ['#2a5f45', '#ffe2a3'], keeper: 9 },
  { id: 'lukas', kind: 'play', ja: '力だめしハンマー', en: 'High Striker', de: 'Hau den Lukas', colors: ['#b8232f', '#ffd34d'], keeper: 11, wear: { n: 'medaille' } },
  { id: 'wichtel', kind: 'play', ja: 'いたずら小人たたき', en: 'Whack-a-Gnome', de: 'Wichtel-Klopfen', colors: ['#5a7d2a', '#fff4d0'], keeper: 8 },

  { id: 'los', kind: 'luck', ja: '扉のくじ引き', en: 'Prize Doors', de: 'Losbude', colors: ['#c99a1b', '#8f1526'], keeper: 0 },
  { id: 'faden', kind: 'luck', ja: 'リボンひき', en: 'Ribbon Pull', de: 'Bänderziehen', colors: ['#c0397a', '#ffe9a8'], keeper: 12 },
  { id: 'rad', kind: 'luck', ja: '幸運の輪', en: 'Lucky Wheel', de: 'Glücksrad', colors: ['#6b2f8f', '#ffd34d'], keeper: 16 },
];
// 雪が降っているあいだだけ広場に来る、そりの店。出店のくじ(MARKET)には入らない
export const CART = { id: 'schneew', kind: 'goods', ja: '雪の日のそり屋', en: 'Snow-Day Sleigh', de: 'Schneeschlitten', colors: ['#3f8fc9', '#ffffff'], keeper: 5, wear: { h: 'eiskr', n: 'wolkens' } };
export const CART_GOODS = from(CART.id);
export const STALL = Object.fromEntries([...STALLS, CART].map((s) => [s.id, s]));

// 市場のならび: every 秒ごとに全部の店が入れかわる。pick は1回に出る数(合計10軒)、show は1軒にならぶ品物の数。
// ならぶ物は、その店が来るたびに変わる(market.js)
export const MARKET = { every: 600, pick: { play: 3, luck: 1, food: 3, goods: 3 }, show: 5 };

// 腕だめし。need: 景品1つに必要な数(もらうと0にもどる)。景品は、その店の物からランダムに1つ。
// 的の速さや当たりやすさは games.js と games2.js
export const GAMES = {
  schiess: { fee: 3, shots: 10, time: 32, coins: [1, 2, 3], gold: 5, boss: 5, need: 26 }, // 的の人形・星・ベル、金の星、ボス
  ring: { fee: 3, shots: 6, coins: [1, 2, 3], gold: 5, deer: 6, need: 14 }, // 手前・まんなか・奥、金の棒、動くトナカイ
  teich: { fee: 3, nets: 3, time: 40, coins: [1, 2, 4], boss: 6, need: 24 }, // 赤・黒・金の金魚、池のぬし
  turm: { fee: 3, time: 30, miss: 3, coins: [1, 2], gold: 3, clear: 2, need: 30 }, // ふつう・ど真ん中、金の段、全部落としたおまけ
  keks: { fee: 3, time: 50, cookies: 2, cracks: 3, need: 16 }, // もらえるコインは形ごと(games2.js の COOKIES)
  dose: { fee: 3, balls: 5, coins: 1, gold: 3, clear: 2, need: 30 },
  lukas: { fee: 3, swings: 3, coins: [0, 1, 2, 3, 5], need: 18 }, // 届いた高さごと。いちばん上が鐘
  wichtel: { fee: 3, time: 23, coins: [1, 1, 2], gold: 3, santa: 2, boss: 4, need: 40 }, // 赤・青・バケツ、金、たたいてはいけないサンタ、親分
};
export const prizesOf = (id) => from(id);
// 景品。まだ持っていない物が2倍出やすい
export function drawPrize(id, got, rnd = Math.random) {
  const list = prizesOf(id).flatMap((x) => (got.includes(x) ? [x] : [x, x]));
  return list[Math.floor(rnd() * list.length)];
}

// 運だめし
export const LUCK = {
  // 扉: まだ持っていない限定グッズが1つにつき itemRate の確率。pity 回はずれたら次は必ず当たる
  los: { fee: 5, itemRate: 0.045, pity: 8, coins: [[1, 26], [3, 26], [5, 19], [8, 12], [15, 5], [40, 1]] },
  // リボン: かならず雑貨が1つ。安い物ほど出やすい。top の確率で大当たり、prize の確率でどこかの店の景品
  faden: { fee: 9, count: 12, top: 0.05, prize: 0.12 },
  // 輪: 12こまの内わけ。again=もう1回
  rad: { fee: 5, coins: [2, 3, 5, 5, 8, 20], goods: 3, top: 1, again: 1, none: 1 },
};
// 持ちものを売るとき: 定価の part 分の1(切り上げ)。値札のない景品は、どれも prize
export const SELL = { part: 3, prize: 3 };
export const sellPrice = (it) => (it.price ? Math.ceil(it.price / SELL.part) : SELL.prize);

export const drawPrice = (price) => Math.ceil(price / 2); // にぎわいの店の半額

// 広場に落ちているコイン(自分にだけ見える)。0L になっても必ず復帰できる。
export const GROUND = { every: 28, max: 3 };

// ツリー: 飾れる場所の数、1人が飾れる数、メッセージの長さ。変えるときは database.rules.json の同じ数字も直す。
// total: みんなで合わせて飾れる数(spots より少なくする)。こちらは画面の側だけで見ている
// low〜high: 飾りが0個のときの高さと、いっぱい(full 個)のときの高さ(メートル)。ペンギンの背は1メートル。
// party: この高さから、1メートル育つたびにお祝い。fire は花火つきの高さ
// gifts: はじめてその高さをこえたときの記念品 [メートル, グッズ]
export const TREE = { spots: 400, each: 200, total: 200, text: 60, low: 3, high: 15, full: 200, party: 4, fire: [8, 10, 12, 15], gifts: [[5, 'spitze'], [6, 'schnuppe'], [7, 'krone']] };
export const treeHeight = (n) => TREE.low + (TREE.high - TREE.low) * Math.min(1, n / TREE.full) ** 0.6;

// おしゃべり: 1回の文字数(database.rules.json の say の数字も同じにする)、つぎに話せるまでの秒数
// おしゃべり。text=文字数 wait=つぎを送れるまでの秒数 log=記録を残す秒数 keep=残す数
export const CHAT = { text: 30, wait: 1, log: 180, keep: 40 };
export const DOZE = 30; // この秒数さわらないと、立ったまま寝る

// ツリーの雰囲気が変わる間隔(秒)、色がうつりかわるのにかける時間、出店の入れかえからずらす時間。中身は mood.js
export const MOOD = { every: 900, blend: 90, shift: 450 };

// 雪: every を変えるときは database.rules.json の snow の 2400000(ミリ秒)も直す
// every 秒ごとに1度、chance の確率で降る。fall 秒降りつづき、pile 秒かけて積もり、やんでから melt 秒かけてとける
export const WEATHER = { every: 2400, chance: 0.6, fall: 600, pile: 400, melt: 480 };

// みんなの雪だるま: 積もった雪を合わせて need 回のせると完成。変えるときは database.rules.json の snow の数字も直す
export const SNOWMAN = { need: 40 };
export const SNOWMAN_ITEMS = from('mann');
// グッズを count 種類集めた人への記念品。1人1回だけで、売ったりわたしたりはできない
export const HONOR = { count: 145, item: 'ehrens' };

// サンタのそり: every 秒ごとに店の屋根の上を1周し、プレゼントを gifts 個落とす。stay 秒で消える。
// プレゼントは1人ずつに別々に見えるので、取り合いにならない。1つ目は必ずグッズ、残りはコイン。
export const SANTA = { every: 240, stay: 110, gifts: 3, coins: [4, 10], fresh: 0.5 };

// にぎわいの店: every 秒ごとに入れかわる。お店と運だめしは半額、腕だめしはもらえるコインが2倍。
export const LUCKY = { every: 300 };

const everyday = (i) => i.price && i.shop !== CART.id; // 雪の日だけの物は、くじやサンタからは出ない
const some = (list, rnd) => list[Math.floor(rnd() * list.length)];
// 安い物ほど出やすい、お店の雑貨
function cheap(rnd) {
  const list = DECO.filter(everyday);
  let r = rnd() * list.reduce((s, i) => s + 1 / i.price, 0);
  return (list.find((i) => (r -= 1 / i.price) < 0) || list[0]).id;
}
const prizes = () => STALLS.filter((s) => s.kind === 'play').flatMap((s) => prizesOf(s.id));

// 扉のくじ。taken: いま当たりから外すグッズ
export function drawLottery(taken, dry, rnd = Math.random) {
  const g = LUCK.los;
  const left = LOTTERY_ITEMS.filter((id) => !taken.includes(id));
  if (left.length && (dry >= g.pity - 1 || rnd() < g.itemRate * left.length)) return { item: some(left, rnd) };
  let r = rnd() * g.coins.reduce((s, c) => s + c[1], 0);
  for (const [coins, w] of g.coins) if ((r -= w) < 0) return { coins };
  return { coins: 1 };
}
export function drawRibbon(rnd = Math.random) {
  const r = rnd();
  if (r < LUCK.faden.top) return some(from('faden'), rnd);
  return r < LUCK.faden.top + LUCK.faden.prize ? some(prizes(), rnd) : cheap(rnd);
}
// 輪のこま。毎回ならびも中身も変わる
export function drawWheel(rnd = Math.random) {
  const w = LUCK.rad;
  const goods = [];
  while (goods.length < w.goods) {
    const id = rnd() < 0.3 ? some(prizes(), rnd) : cheap(rnd);
    if (!goods.includes(id)) goods.push(id);
  }
  const list = [...w.coins.map((coins) => ({ coins })), ...goods.map((item) => ({ item })), { item: 'karus', top: true }, { again: true }, { coins: 0 }];
  return list.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}
// サンタのプレゼントの中身
export function drawGift(got, rnd = Math.random) {
  // サンタだけの物が、4回に1回くらい出る
  const goods = DECO.filter(everyday).map((i) => i.id);
  const pool = [...goods, ...Array(Math.round(goods.length * 0.075)).fill(SANTA_ITEMS).flat()];
  const fresh = pool.filter((id) => !got.includes(id));
  return some(fresh.length && rnd() < SANTA.fresh ? fresh : pool, rnd);
}
