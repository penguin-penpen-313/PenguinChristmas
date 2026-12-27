// v1.1 で増えた品物。data.js の ITEMS のうしろに続く。形は wares4.js、着る物は clothes.js。
// 店ごとに [id, 日本語, 英語, ドイツ語, 値段(0は売り物でない記念品), 使いかた, [説明 日本語, 英語, ドイツ語]]
const LIST = {
  // ---------- 前からある食べものの店 ----------
  glueh: [
    ['weissgl', '白いホットワイン', 'White mulled wine', 'Weißer Glühwein', 9, 'drink', ['白ぶどうと柑橘の、すっきりした湯気。', 'White grapes and citrus in a light, clean steam.', 'Weiße Trauben und Zitrus, leicht und klar.']],
    ['feuerz', '炎のパンチ', 'Fire punch', 'Feuerzangenbowle', 14, 'drink', ['火のついた砂糖が、ぽたりと溶け落ちる。', 'Flaming sugar melts and drips into the cup.', 'Brennender Zucker tropft langsam in die Tasse.']],
    ['apfelp', '熱いりんごジュース', 'Hot apple juice', 'Heißer Apfelsaft', 5, 'drink', ['こどもにも人気の、あたたかい一杯。', 'A warm cup the children love too.', 'Ein warmer Becher, auch bei Kindern beliebt.']],
  ],
  schmalz: [
    ['berliner', 'ジャム入りドーナツ', 'Jam doughnut', 'Berliner', 8, 'eat', ['どこから食べても、ジャムがあふれる。', 'Wherever you bite, the jam comes out.', 'Wo man auch hineinbeißt, kommt Marmelade.']],
    ['quark', 'ころころチーズドーナツ', 'Curd cheese balls', 'Quarkbällchen', 7, 'eat', ['外はさくっと、中はふんわり。', 'Crisp outside, fluffy inside.', 'Außen knusprig, innen luftig.']],
    ['schokok', 'チョコのマシュマロ', 'Chocolate marshmallow', 'Schokokuss', 7, 'eat', ['うすいチョコの下は、雪のようなふわふわ。', 'Snowy fluff under thin chocolate.', 'Schneeweicher Schaum unter dünner Schokolade.']],
  ],
  wurst: [
    ['curryw', 'カレーソーセージ', 'Currywurst', 'Currywurst', 11, 'eat', ['赤いソースと、小さな木のフォーク。', 'Red sauce and a tiny wooden fork.', 'Rote Soße und eine kleine Holzgabel.']],
    ['leberk', '焼きミートローフのパン', 'Meat loaf roll', 'Leberkässemmel', 10, 'eat', ['あつあつの一枚を、丸パンにはさんで。', 'A hot thick slice in a round roll.', 'Eine heiße dicke Scheibe im Brötchen.']],
    ['schwenk', 'あぶり豚のサンド', 'Swing-grill steak roll', 'Schwenkbraten', 14, 'eat', ['ゆれる網の上で、じっくり焼いた肉。', 'Slowly grilled on a swinging grate.', 'Langsam auf dem schwingenden Rost gegrillt.']],
  ],
  lebk: [
    ['kipferl', '三日月クッキー', 'Vanilla crescents', 'Vanillekipferl', 9, 'eat', ['バニラの粉雪をかぶった、ほろほろの月。', 'Crumbly moons under vanilla snow.', 'Mürbe Monde unter Vanilleschnee.']],
    ['baumk', '年輪のケーキ', 'Tree-ring cake', 'Baumkuchen', 15, 'eat', ['一枚ずつ焼きかさねた、木の年輪。', 'Baked ring by ring, like a tree.', 'Schicht für Schicht gebacken wie ein Baum.']],
    ['spekul', '風車のクッキー', 'Windmill biscuits', 'Spekulatius', 8, 'eat', ['木型で押した、スパイスのうす焼き。', 'Thin spiced biscuits pressed in wooden moulds.', 'Dünnes Gewürzgebäck aus Holzformen.']],
  ],
  platte: [
    ['roesti', 'かりかりポテト焼き', 'Crispy potato rösti', 'Rösti', 11, 'eat', ['細切りのじゃがいもを、きつね色に。', 'Shredded potato, fried golden.', 'Geraspelte Kartoffeln, goldbraun gebraten.']],
    ['raclette', 'とろとろチーズパン', 'Raclette bread', 'Raclettebrot', 13, 'eat', ['火であぶって、とけたところをざっと一すくい。', 'Toasted by the fire and scraped on while molten.', 'Am Feuer geschmolzen und aufs Brot geschabt.']],
    ['kaisers', 'ちぎりパンケーキ', 'Shredded pancake', 'Kaiserschmarrn', 12, 'eat', ['ふわふわにちぎって、粉砂糖とプラムソース。', 'Torn up fluffy, with sugar and plum sauce.', 'Luftig zerrissen, mit Puderzucker und Pflaumen.']],
  ],
  apfel: [
    ['schokoa', 'チョコりんご', 'Chocolate apple', 'Schokoapfel', 11, 'eat', ['ぱりっと割れるチョコの中に、すっぱいりんご。', 'Snappy chocolate around a tart apple.', 'Knackige Schokolade um einen sauren Apfel.']],
    ['marzipan', 'ころころマジパン', 'Marzipan potatoes', 'Marzipankartoffeln', 9, 'eat', ['じゃがいもそっくりの、小さなお菓子。', 'Little sweets that look just like potatoes.', 'Kleine Süßigkeiten, die wie Kartoffeln aussehen.']],
    ['popcorn', '甘いポップコーン', 'Sweet popcorn', 'Süßes Popcorn', 6, 'eat', ['はじける音も、おいしいうち。', 'The popping is half the fun.', 'Schon das Ploppen schmeckt gut.']],
  ],
  maroni: [
    ['walnuss', 'あめがけくるみ', 'Candied walnuts', 'Karamell-Walnüsse', 9, 'eat', ['銅のなべで、からから回して。', 'Stirred and rattled in a copper pan.', 'Im Kupferkessel geschwenkt.']],
    ['bratapf', '焼きりんご', 'Baked apple', 'Bratapfel', 11, 'eat', ['芯のかわりに、くるみとはちみつ。', 'Walnuts and honey where the core was.', 'Nüsse und Honig statt Kerngehäuse.']],
    ['kuerbis', 'かぼちゃのスープ', 'Pumpkin soup', 'Kürbissuppe', 10, 'eat', ['オレンジ色で、おなかの底からあたたかい。', 'Orange, and warm right down to your toes.', 'Leuchtend orange, wärmt bis in die Zehen.']],
  ],
  fischb: [
    ['backf', '白身魚のフライ', 'Fried fish', 'Backfisch', 13, 'eat', ['港の市場から来た、ペンギンの大好物。', 'Straight from the harbour: a penguin favourite.', 'Frisch vom Hafen: das Lieblingsessen der Pinguine.']],
    ['garnele', 'えびの串焼き', 'Prawn skewer', 'Garnelenspieß', 14, 'eat', ['レモンをきゅっとしぼって。', 'With a good squeeze of lemon.', 'Mit einem Spritzer Zitrone.']],
    ['muschel', 'ムール貝の白ワイン蒸し', 'Mussels in wine', 'Muscheln in Weißwein', 15, 'eat', ['なべいっぱいの、黒いつやつや。', 'A potful of shiny black shells.', 'Ein Topf voll glänzend schwarzer Schalen.']],
  ],
  waffel: [
    ['germk', 'バニラソースの蒸しパン', 'Steamed plum dumpling', 'Germknödel', 12, 'eat', ['ふかふかの中に、プラムジャム。', 'Soft as a pillow, with plum jam inside.', 'Weich wie ein Kissen, innen Pflaumenmus.']],
    ['milchr', 'さくらんぼのミルクがゆ', 'Rice pudding', 'Milchreis mit Kirschen', 8, 'eat', ['雪の野原に、赤い実をひとすくい。', 'A spoonful of cherries on a field of snow.', 'Ein Löffel Kirschen auf einem Schneefeld.']],
  ],

  // ---------- コーヒーの店 ----------
  kaffee: [
    ['kaffee', 'ドリップコーヒー', 'Filter coffee', 'Filterkaffee', 5, 'drink', ['ぽたぽた落ちるのを待つ時間も、ごちそう。', 'Waiting for the drip is part of the treat.', 'Schon das Warten aufs Tröpfeln ist ein Genuss.']],
    ['milchk', 'カフェオレ', 'Coffee with milk', 'Milchkaffee', 6, 'drink', ['両手で持つ、大きなカップ。', 'A big bowl of a cup for both flippers.', 'Eine große Schale für beide Flossen.']],
    ['cappu', 'ハートのカプチーノ', 'Heart cappuccino', 'Cappuccino', 7, 'drink', ['泡にうかんだハートは、飲みきるまで消えない。', 'The heart stays until the last sip.', 'Das Herz bleibt bis zum letzten Schluck.']],
    ['einsp', 'ウインナコーヒー', 'Viennese coffee', 'Einspänner', 8, 'drink', ['クリームの山の下に、熱いコーヒー。', 'Hot coffee hiding under a cream mountain.', 'Heißer Kaffee unter einem Berg Sahne.']],
    ['lebkl', 'ジンジャーブレッドラテ', 'Gingerbread latte', 'Lebkuchen-Latte', 8, 'drink', ['ふちに、小さなクッキー人形がこしかけている。', 'A tiny gingerbread man sits on the rim.', 'Am Rand sitzt ein kleiner Lebkuchenmann.']],
    ['ostfr', '氷砂糖の紅茶', 'East Frisian tea', 'Ostfriesentee', 6, 'drink', ['北の海べの町では、かきまぜずに飲む。', 'By the North Sea they never stir it.', 'An der Nordsee wird er nie umgerührt.']],
    ['schwarzw', '黒い森のさくらんぼケーキ', 'Black Forest gateau', 'Schwarzwälder Kirschtorte', 14, 'eat', ['チョコとクリームとさくらんぼの、三段の森。', 'A forest of chocolate, cream and cherries.', 'Ein Wald aus Schokolade, Sahne und Kirschen.']],
    ['strudel', 'りんごのパイ包み', 'Apple strudel', 'Apfelstrudel', 11, 'eat', ['新聞が読めるほど、うすくのばした生地。', 'The dough is rolled thin enough to read through.', 'Der Teig ist so dünn, dass man hindurchlesen kann.']],
    ['bienens', 'はちのひとさしケーキ', 'Bee sting cake', 'Bienenstich', 10, 'eat', ['はちみつアーモンドの、かりかりの屋根。', 'With a crunchy roof of honey almonds.', 'Mit einem knusprigen Dach aus Honigmandeln.']],
    ['kaesek', 'どっしりチーズケーキ', 'German cheesecake', 'Käsekuchen', 10, 'eat', ['おばあちゃんの数だけ、レシピがある。', 'There are as many recipes as grandmothers.', 'Es gibt so viele Rezepte wie Omas.']],
    ['kaffeem', '手まわしコーヒーミル', 'Coffee grinder', 'Kaffeemühle', 32, 'hold', ['ごりごり回すと、部屋じゅうがいい香り。', 'Turn the handle and the whole room smells good.', 'Einmal kurbeln, und das ganze Zimmer duftet.']],
  ],

  // ---------- 黄金ジュースの店 ----------
  gold: [
    ['goldsaft', '黄金ジュース', 'Golden juice', 'Goldsaft', 7, 'drink', ['しゅわしゅわの金色に、白い泡のぼうし。', 'Fizzy gold under a white foam cap.', 'Sprudelndes Gold mit weißer Schaumkrone.']],
    ['weizen', '小麦の黄金ジュース', 'Wheaty golden juice', 'Weizen-Goldsaft', 8, 'drink', ['背の高いグラスで、ふんわり甘い香り。', 'A tall glass with a soft, sweet smell.', 'Im hohen Glas, mit weichem, süßem Duft.']],
    ['dunkel', '黒い黄金ジュース', 'Dark golden juice', 'Dunkler Goldsaft', 8, 'drink', ['黒いのに黄金ジュース。香ばしい麦の味。', 'Dark, yet still golden juice. Toasty and rich.', 'Dunkel und doch Goldsaft. Malzig und röstig.']],
    ['schlank', '細長い黄金ジュース', 'Slim golden juice', 'Schlanker Goldsaft', 6, 'drink', ['大聖堂の町では、この細いグラスで次々と。', 'In the cathedral city they come one after another.', 'In der Domstadt kommt gleich das nächste.']],
    ['radler', 'レモンの黄金ジュース', 'Lemony golden juice', 'Zitronen-Goldsaft', 6, 'drink', ['自転車でひと走りしたあとの一杯。', 'Best after a long bicycle ride.', 'Am besten nach einer langen Radtour.']],
    ['festsaft', '聖夜の黄金ジュース', 'Christmas golden juice', 'Weihnachts-Goldsaft', 10, 'drink', ['この季節にだけ仕込む、こはく色の特別な一杯。', 'An amber special, brewed only for this season.', 'Bernsteinfarben und nur zu dieser Jahreszeit.']],
    ['masskr', '特大の黄金ジュース', 'Giant golden juice', 'Eine Maß Goldsaft', 13, 'drink', ['1リットルのジョッキ。持ち上げるだけで力持ち。', 'A one-litre mug. Lifting it takes muscle.', 'Ein ganzer Liter. Schon das Heben braucht Kraft.']],
    ['schorle', 'りんごの泡ジュース', 'Sparkling apple juice', 'Apfelschorle', 4, 'drink', ['こどもも乾杯できる、もうひとつの金色。', 'The other gold, so children can say cheers too.', 'Das andere Gold, damit auch Kinder anstoßen können.']],
    ['weissw', '白いソーセージ', 'White sausage', 'Weißwurst', 10, 'eat', ['お昼の鐘が鳴る前に食べるのが、しきたり。', 'By custom, eaten before the noon bell.', 'Nach altem Brauch vor dem Mittagsläuten gegessen.']],
    ['obatzda', 'オレンジ色のチーズ', 'Beer garden cheese', 'Obatzda', 9, 'eat', ['パプリカとまぜて、プレッツェルですくう。', 'Mixed with paprika and scooped with a pretzel.', 'Mit Paprika vermengt, dazu eine Breze.']],
    ['radi', 'くるくる大根', 'Spiral radish', 'Radi', 7, 'eat', ['らせんに切って、塩をぱらり。', 'Cut in a spiral with a pinch of salt.', 'Spiralig geschnitten, mit einer Prise Salz.']],
    ['fass', 'ちいさな木のたる', 'Little barrel', 'Kleines Holzfass', 30, 'hold', ['せんをぬく音で、宴がはじまる。', 'The party starts when it is tapped.', 'Mit dem Anstich beginnt das Fest.']],
  ],

  // ---------- ドイツの食堂 ----------
  kueche: [
    ['schnitz', 'お皿からはみだすカツレツ', 'Giant schnitzel', 'Riesenschnitzel', 14, 'eat', ['うすくたたいて、さくさくの衣で。', 'Pounded thin and fried crisp.', 'Dünn geklopft und knusprig gebacken.']],
    ['haxe', '皮ぱりぱりの豚すね', 'Roast pork knuckle', 'Schweinshaxe', 18, 'eat', ['ナイフを入れると、ぱりっといい音。', 'The crackling snaps under the knife.', 'Die Kruste kracht unterm Messer.']],
    ['roulade', '牛肉のくるくる煮', 'Beef roulade', 'Rinderroulade', 16, 'eat', ['中に、ピクルスとベーコンがかくれている。', 'Gherkin and bacon hide in the middle.', 'Innen verstecken sich Gurke und Speck.']],
    ['sauerbr', '甘ずっぱい牛の煮こみ', 'Sweet-sour pot roast', 'Sauerbraten', 17, 'eat', ['何日もかけて漬けこんだ、日曜日のごちそう。', 'A Sunday feast, marinated for days.', 'Ein Sonntagsessen, tagelang eingelegt.']],
    ['gulasch', 'パンの器の煮こみスープ', 'Goulash in a bread bowl', 'Gulasch im Brot', 13, 'eat', ['飲みおわったら、器も食べられる。', 'When the soup is gone, eat the bowl.', 'Zum Schluss isst man die Schüssel mit.']],
    ['linsen', 'レンズ豆のスープ', 'Lentil soup', 'Linseneintopf', 10, 'eat', ['新しい年に、小銭が増えるおまじない。', 'Said to bring small change in the new year.', 'Soll im neuen Jahr Kleingeld bringen.']],
    ['maultas', '肉をかくした四角いパスタ', 'Swabian pasta pockets', 'Maultaschen', 12, 'eat', ['修道士が、お肉をこっそり包んだとか。', 'Monks are said to have hidden the meat inside.', 'Mönche sollen darin das Fleisch versteckt haben.']],
    ['gruenk', '緑の野菜とソーセージ', 'Kale and sausage', 'Grünkohl mit Pinkel', 13, 'eat', ['霜がおりてからが、いちばん甘い。', 'Sweetest after the first frost.', 'Am besten nach dem ersten Frost.']],
    ['kasalat', 'ポテトサラダとソーセージ', 'Potato salad & sausages', 'Kartoffelsalat mit Würstchen', 11, 'eat', ['聖夜の食卓は、じつはこれが定番。', 'The real classic for Christmas Eve.', 'Der wahre Klassiker am Heiligabend.']],
    ['gans', '聖夜のローストがちょう', 'Christmas goose', 'Weihnachtsgans', 26, 'eat', ['赤キャベツとだんごをそえた、主役のひと皿。', 'The star of the table, with red cabbage and dumplings.', 'Der Star der Tafel, mit Rotkohl und Klößen.']],
  ],

  // ---------- 前からあるグッズの店 ----------
  woll: [
    ['karos', 'チェックのマフラー', 'Tartan scarf', 'Karoschal', 24, 'neck', ['赤と緑の、冬の定番。', 'A winter classic in red and green.', 'Ein Winterklassiker in Rot und Grün.']],
    ['blaus', '雪もようのマフラー', 'Snowflake scarf', 'Norwegerschal', 26, 'neck', ['青い空に、編みこみの雪。', 'Knitted snow on a blue sky.', 'Gestrickter Schnee auf blauem Himmel.']],
    ['ringels', '長い長いマフラー', 'Very long scarf', 'Ganz langer Schal', 30, 'neck', ['ふたりで巻いても、まだ余る。', 'Long enough for two, and then some.', 'Reicht für zwei, und es bleibt noch was übrig.']],
    ['loops', '白いスヌード', 'Chunky snood', 'Loopschal', 22, 'neck', ['ざっくり編みを、くるんと二重に。', 'Chunky knit, looped twice.', 'Grob gestrickt, zweimal geschlungen.']],
    ['fellkr', 'ふわふわのえりまき', 'Fluffy collar', 'Kuschelkragen', 34, 'neck', ['顔をうずめると、もう外に出たくなくなる。', 'Bury your face and you will never leave.', 'Einmal hineingekuschelt, will man nie mehr raus.']],
  ],
  kerze: [
    ['oellamp', '石油ランプ', 'Oil lamp', 'Öllampe', 30, 'hold', ['ねじを回すと、火がそっと背のびする。', 'Turn the knob and the flame stretches.', 'Ein Dreh, und die Flamme streckt sich.']],
    ['schneek', '雪だるまのろうそく', 'Snowman candle', 'Schneemannkerze', 15, 'hold', ['火をつけるのが、かわいそうになる。', 'Almost too sweet to light.', 'Fast zu schade zum Anzünden.']],
    ['leuchtt', 'ちいさな灯台', 'Little lighthouse', 'Kleiner Leuchtturm', 34, 'hold', ['北の海から来た、赤と白のしましま。', 'Red and white stripes from the North Sea.', 'Rot-weiß gestreift, von der Nordsee.']],
  ],
  maske: [
    ['mbaer', 'しろくまのお面', 'Polar bear mask', 'Eisbärenmaske', 26, 'head', ['ペンギンとしろくまは、ここでしか会えない。', 'Penguins and polar bears only ever meet here.', 'Pinguin und Eisbär treffen sich nur hier.']],
    ['meule', 'ふくろうのお面', 'Owl mask', 'Eulenmaske', 26, 'head', ['夜の市場が、よく見える気がする。', 'You feel you can see better at night.', 'Damit sieht man den Nachtmarkt gleich besser.']],
  ],
  spiel: [
    ['stecken', '棒のお馬', 'Hobby horse', 'Steckenpferd', 24, 'hold', ['またがれば、どこへでもひとっとび。', 'Climb on and gallop anywhere.', 'Aufsitzen und losgaloppieren.']],
    ['kaleido', '万華鏡', 'Kaleidoscope', 'Kaleidoskop', 20, 'hold', ['のぞくたびに、ちがう雪の花。', 'A different snow flower every time.', 'Jedes Mal eine andere Schneeblume.']],
    ['springt', 'びっくり箱', 'Jack-in-the-box', 'Springteufel', 28, 'hold', ['開けるよと言ってから、開けてね。', 'Please say so before you open it.', 'Bitte vorher Bescheid sagen.']],
  ],
  klang: [
    ['kuhgl', '牛のベル', 'Cowbell', 'Kuhglocke', 20, 'hold', ['山の牧場から、からんころん。', 'Clonk, clonk, from the mountain meadow.', 'Kling, klong von der Alm.']],
    ['rassel', '木のがらがら', 'Wooden rattle', 'Holzrassel', 12, 'hold', ['ふると、豆の雨の音。', 'Shake it for the sound of raining beans.', 'Klingt wie ein Regen aus Bohnen.']],
  ],
  glueck: [
    ['traumf', '夢をつかまえる網', 'Dreamcatcher', 'Traumfänger', 22, 'hold', ['いい夢だけが、羽をつたって降りてくる。', 'Only good dreams slide down the feathers.', 'Nur gute Träume gleiten die Federn hinab.']],
    ['glkeks', '占いクッキー', 'Fortune cookie', 'Glückskeks', 8, 'eat', ['「まもなく、あたたかい物に出会うでしょう」', '"Soon you will meet something warm."', '„Bald begegnet dir etwas Warmes.“']],
    ['schluess', '幸運のかぎ', 'Lucky key', 'Glücksschlüssel', 18, 'hold', ['どの扉のかぎかは、まだだれも知らない。', 'Nobody knows yet which door it opens.', 'Welche Tür er öffnet, weiß noch niemand.']],
  ],

  // ---------- 楽器の店 ----------
  musik: [
    ['triangel', 'トライアングル', 'Triangle', 'Triangel', 14, 'hold', ['ちーん。ひと打ちで、空気がすんでくる。', 'One ting, and the air turns clear.', 'Ein Pling, und die Luft wird klar.']],
    ['tamburin', 'タンバリン', 'Tambourine', 'Tamburin', 16, 'hold', ['ふっても、たたいても、おどっても。', 'Shake it, tap it or dance with it.', 'Zum Schütteln, Schlagen und Tanzen.']],
    ['mundh', 'ハーモニカ', 'Harmonica', 'Mundharmonika', 18, 'hold', ['ポケットに入る、いちばん小さな楽団。', 'The smallest band that fits in a pocket.', 'Die kleinste Kapelle für die Hosentasche.']],
    ['xylo', '木琴', 'Xylophone', 'Xylophon', 26, 'hold', ['木の板が、ころころ歌う。', 'Wooden bars that sing as they roll.', 'Holzplättchen, die perlend singen.']],
    ['trompete', 'トランペット', 'Trumpet', 'Trompete', 40, 'hold', ['教会の塔からも聞こえる、金色の音。', 'A golden sound, heard from the church tower.', 'Ein goldener Klang, bis vom Kirchturm.']],
    ['gitarre', 'アコースティックギター', 'Acoustic guitar', 'Gitarre', 42, 'hold', ['「きよしこの夜」は、ギターから生まれた。', 'Silent Night was first sung to a guitar.', 'Stille Nacht erklang zuerst zur Gitarre.']],
    ['geige', 'バイオリン', 'Violin', 'Geige', 44, 'hold', ['弓をひくと、雪が歌いだす。', 'Draw the bow and the snow begins to sing.', 'Ein Bogenstrich, und der Schnee singt.']],
    ['harfe', 'ちいさなハープ', 'Little harp', 'Kleine Harfe', 48, 'hold', ['天使の持ちものと、おなじ形。', 'Just like the one the angels carry.', 'Genau wie die der Engel.']],
    ['tuba', 'テューバ', 'Tuba', 'Tuba', 52, 'hold', ['楽団でいちばん大きな口。ぶおん、と床がゆれる。', 'The biggest mouth in the band. The floor hums.', 'Das größte Maul der Kapelle. Der Boden brummt.']],
    ['cello', 'チェロ', 'Cello', 'Cello', 54, 'hold', ['低くてあたたかい、暖炉のような声。', 'A low, warm voice like a fireplace.', 'Eine tiefe, warme Stimme wie ein Kamin.']],
  ],

  // ---------- 雪あそびの店 ----------
  schnee: [
    ['schneeb', '雪玉のかご', 'Basket of snowballs', 'Korb voll Schneebälle', 10, 'hold', ['にぎりたて。投げるのは、広いところで。', 'Freshly rolled. Throw them where there is room.', 'Frisch gerollt. Bitte nur im Freien werfen.']],
    ['eishase', '雪うさぎ', 'Snow bunny', 'Schneehase', 16, 'hold', ['葉っぱの耳と、赤い実の目。', 'Leaf ears and red berry eyes.', 'Mit Blattohren und roten Beerenaugen.']],
    ['schaufel', '赤い雪かき', 'Red snow shovel', 'Schneeschaufel', 18, 'hold', ['大雪の朝の、たのもしい相棒。', 'Your best friend after a snowy night.', 'Der beste Freund nach einer Schneenacht.']],
    ['waermfl', '毛糸の湯たんぽ', 'Woolly hot-water bottle', 'Wärmflasche', 20, 'hold', ['だっこすると、おなかがぽかぽか。', 'Hug it for a warm tummy.', 'Zum Umarmen, für einen warmen Bauch.']],
    ['hockey', 'ホッケーのつえ', 'Ice hockey stick', 'Eishockeyschläger', 24, 'hold', ['氷の上なら、ペンギンは強い。', 'On ice, penguins are hard to beat.', 'Auf dem Eis sind Pinguine kaum zu schlagen.']],
    ['eisstock', '氷すべりの石', 'Curling stone', 'Eisstock', 26, 'hold', ['すうっとすべって、ぴたり。', 'It glides and glides, then stops just right.', 'Er gleitet und gleitet und bleibt genau stehen.']],
    ['iglu', 'ちいさな氷の家', 'Little igloo', 'Kleiner Iglu', 28, 'hold', ['中は、びっくりするほどあたたかい。', 'Surprisingly warm inside.', 'Drinnen erstaunlich warm.']],
    ['robbe', 'あざらしの赤ちゃん', 'Baby seal', 'Robbenbaby', 30, 'hold', ['まんまるの黒い目で、じっと見てくる。', 'It gazes at you with big round eyes.', 'Schaut dich mit großen runden Augen an.']],
    ['yeti', 'ちび雪男', 'Little yeti', 'Kleiner Yeti', 34, 'hold', ['足あとは大きいのに、本人は小さい。', 'Huge footprints, tiny yeti.', 'Riesige Spuren, winziger Yeti.']],
    ['eispingu', '氷のペンギン', 'Ice penguin', 'Eispinguin', 38, 'hold', ['氷の彫刻師の、自信作。', "The ice carver's pride and joy.", 'Der ganze Stolz des Eisschnitzers.']],
  ],

  // ---------- ドイツみやげの店 ----------
  andenk: [
    ['karte', '雪げしきの絵はがき', 'Snowy postcard', 'Postkarte', 6, 'hold', ['「ここは寒いけれど、とても楽しいです」', '"It is cold here, but great fun."', '„Es ist kalt hier, aber wunderschön.“']],
    ['zinnsold', 'すずの兵隊', 'Tin soldier', 'Zinnsoldat', 22, 'hold', ['一本足でも、背すじはまっすぐ。', 'Standing tall, even on one leg.', 'Aufrecht, sogar auf einem Bein.']],
    ['teller', '木組みの町の絵皿', 'Painted plate', 'Bemalter Teller', 24, 'hold', ['三角屋根が、ずらりとならぶ。', 'A row of pointed gables.', 'Eine Reihe spitzer Giebel.']],
    ['dackel', 'どうながの犬', 'Dachshund', 'Dackel', 26, 'hold', ['前足がついても、うしろ足はまだ店の中。', 'The front arrives; the back is still in the shop.', 'Vorne schon da, hinten noch im Laden.']],
    ['berlbaer', '王冠のくま', 'Crowned bear', 'Berliner Bär', 28, 'hold', ['大きな町の、まちかどに立っているくま。', 'He stands on the corners of a big city.', 'Er steht an den Ecken einer großen Stadt.']],
    ['stadttor', '石の門の置きもの', 'City gate model', 'Brandenburger Tor', 30, 'hold', ['四頭の馬が、上で走っている。', 'Four horses gallop along the top.', 'Obendrauf galoppieren vier Pferde.']],
    ['kanne', '青い絵のティーポット', 'Blue-patterned teapot', 'Zwiebelmuster-Kanne', 36, 'hold', ['玉ねぎもようと呼ぶけれど、ほんとうは、ざくろ。', 'Called "onion pattern", though they are pomegranates.', 'Heißt Zwiebelmuster, zeigt aber Granatäpfel.']],
    ['hirsch', '鹿の角かざり', 'Stag plaque', 'Hirschgeweih', 40, 'hold', ['山小屋の壁の、いちばんいい場所に。', 'For the best spot on the cabin wall.', 'Für den besten Platz an der Hüttenwand.']],
    ['kutsche', '黄色い郵便馬車', 'Mail coach', 'Postkutsche', 42, 'hold', ['ラッパを鳴らして、手紙を運んだ。', 'It carried letters to the sound of a horn.', 'Mit Hornklang brachte sie die Briefe.']],
    ['schloss', 'おとぎの白い城', 'Fairy-tale castle', 'Märchenschloss', 48, 'hold', ['山の上の、王さまの夢。', "A king's dream on a mountain.", 'Der Traum eines Königs auf dem Berg.']],
    ['kuckuck', 'はと時計', 'Cuckoo clock', 'Kuckucksuhr', 56, 'hold', ['黒い森から来た鳥が、時間を知らせる。', 'A bird from the Black Forest tells the time.', 'Ein Vogel aus dem Schwarzwald ruft die Zeit.']],
  ],

  // ---------- 服の店 ----------
  kleid: [
    ['weste', '赤いベスト', 'Red waistcoat', 'Rote Weste', 22, 'body', ['金のくさりが、ちょっとおしゃれ。', 'With a dapper little gold chain.', 'Mit einer feinen goldenen Kette.']],
    ['ringel', 'しましまニット', 'Stripy jumper', 'Ringelpulli', 24, 'body', ['港の船乗りの、普段着。', 'What sailors wear on their day off.', 'Was Matrosen an Land tragen.']],
    ['kochj', '料理人の上着', "Chef's jacket", 'Kochjacke', 28, 'body', ['着るだけで、おいしい物が作れそう。', 'You feel you could cook anything in it.', 'Darin kocht man gleich viel besser.']],
    ['zopf', '白いなわ編みセーター', 'Cable-knit jumper', 'Zopfpullover', 30, 'body', ['冬の漁師町で生まれた編みかた。', 'A stitch born in winter fishing villages.', 'Ein Muster aus winterlichen Fischerdörfern.']],
    ['elfjack', '小人の服', 'Gnome tunic', 'Wichtelkittel', 32, 'body', ['すそに金の鈴。いたずらには向かない。', 'Gold bells on the hem: bad for mischief.', 'Goldglöckchen am Saum: schlecht für Streiche.']],
    ['norweg', '雪もようのセーター', 'Snowflake jumper', 'Norwegerpullover', 34, 'body', ['赤い毛糸に、大きな雪の結晶。', 'Big snowflakes on red wool.', 'Große Schneeflocken auf roter Wolle.']],
    ['rentpulli', 'トナカイのセーター', 'Reindeer jumper', 'Rentierpullover', 36, 'body', ['おなかの赤い鼻は、毛糸のぽんぽん。', 'The red nose on the tummy is a pompom.', 'Die rote Nase am Bauch ist ein Bommel.']],
    ['baumpulli', 'ツリーのセーター', 'Christmas tree jumper', 'Weihnachtsbaum-Pulli', 38, 'body', ['豆電球つき。だれよりも目立ちたい夜に。', 'With lights on, for nights you want to stand out.', 'Mit Lämpchen, für Abende im Mittelpunkt.']],
    ['strick', 'アルプスの上着', 'Alpine cardigan', 'Trachtenjanker', 40, 'body', ['灰色の毛糸に緑のふち、銀のボタン。', 'Grey wool, green trim, silver buttons.', 'Graue Wolle, grüner Rand, Silberknöpfe.']],
    ['fluegel', '天使の羽', 'Angel wings', 'Engelsflügel', 42, 'body', ['飛べないけれど、気持ちは空の上。', 'You cannot fly, but you feel as if you could.', 'Fliegen kann man nicht, aber es fühlt sich so an.']],
    ['skijack', 'スキーの上着', 'Ski jacket', 'Skijacke', 44, 'body', ['吹雪の中でも、すぐ見つけてもらえる色。', 'Colours that show up in any blizzard.', 'Farben, die man in jedem Schneesturm sieht.']],
    ['daunen', 'もこもこダウン', 'Puffer jacket', 'Daunenjacke', 46, 'body', ['着ぶくれも、ペンギンなら似合う。', 'Penguins look good all puffed up.', 'Aufgeplustert sehen Pinguine besonders gut aus.']],
    ['duffle', '木ボタンのコート', 'Duffle coat', 'Dufflecoat', 48, 'body', ['手ぶくろのままでも、とめられるボタン。', 'Toggles you can fasten with mittens on.', 'Knebel, die man mit Handschuhen schließt.']],
    ['loden', '森の緑のコート', 'Loden coat', 'Lodenmantel', 52, 'body', ['雪も雨もはじく、山の人のコート。', 'The mountain coat that shrugs off snow.', 'Der Bergmantel, an dem Schnee abperlt.']],
    ['mantel', 'サンタの上着', 'Santa coat', 'Weihnachtsmannmantel', 55, 'body', ['おなかのベルトは、ごちそうの前にゆるめて。', 'Loosen the belt before dinner.', 'Vor dem Festessen den Gürtel lockern.']],
  ],
  hose: [
    ['ringelh', 'しましまレギンス', 'Stripy leggings', 'Ringelstrumpfhose', 18, 'legs', ['小人たちのあいだで大流行。', 'All the rage among the gnomes.', 'Bei den Wichteln gerade in Mode.']],
    ['strickh', '毛糸のズボン', 'Knitted trousers', 'Strickhose', 20, 'legs', ['おばあちゃんのお手製。ひざまでぽかぽか。', 'Knitted by grandma, warm to the knees.', 'Von Oma gestrickt, warm bis zu den Knien.']],
    ['jeans', '青いジーンズ', 'Blue jeans', 'Jeans', 24, 'legs', ['すそを折ると、足がちょうど見える長さ。', 'Roll them up so your feet peek out.', 'Umgekrempelt, damit die Füße herausschauen.']],
    ['karoh', 'チェックのズボン', 'Tartan trousers', 'Karohose', 26, 'legs', ['パーティーにも、暖炉の前にも。', 'For parties and for the fireside.', 'Fürs Fest und für den Platz am Kamin.']],
    ['rock', '雪もようのスカート', 'Snowflake skirt', 'Winterrock', 26, 'legs', ['くるりと回ると、雪がまう。', 'Twirl and the snow whirls with you.', 'Beim Drehen wirbelt der Schnee mit.']],
    ['santah', 'サンタのズボン', 'Santa trousers', 'Weihnachtsmannhose', 28, 'legs', ['えんとつを通っても、なぜか汚れない。', 'Never gets sooty, even in chimneys.', 'Wird selbst im Schornstein nicht schmutzig.']],
    ['skih', 'スキーのズボン', 'Ski trousers', 'Skihose', 30, 'legs', ['しりもちをついても、つめたくない。', 'Fall on your bottom and stay dry.', 'Auch nach dem Hinfallen noch trocken.']],
    ['lederh', '革の半ズボン', 'Lederhosen', 'Lederhose', 44, 'legs', ['肩ひもつき。親から子へ、孫へ。', 'With braces, handed down for generations.', 'Mit Hosenträgern, über Generationen vererbt.']],
    ['dirndl', 'アルプスのドレス', 'Dirndl', 'Dirndl', 50, 'legs', ['前かけのリボンを、きゅっと結んで。', 'Tie the apron bow nice and tight.', 'Die Schürzenschleife schön festbinden.']],
  ],
  schuh: [
    ['filzp', 'フェルトの室内ばき', 'Felt slippers', 'Filzpantoffeln', 18, 'feet', ['床の上を、すべるように歩ける。', 'You glide across the floor.', 'Damit gleitet man übers Parkett.']],
    ['gummist', '黄色い長ぐつ', 'Yellow wellies', 'Gummistiefel', 20, 'feet', ['雪どけの水たまりは、まかせて。', 'Ready for every slushy puddle.', 'Bereit für jede Matschpfütze.']],
    ['puschen', 'くまのスリッパ', 'Bear slippers', 'Bärenpuschen', 24, 'feet', ['両足に一頭ずつ。', 'One bear on each foot.', 'An jedem Fuß ein Bär.']],
    ['elfsch', '小人のとんがり靴', 'Gnome shoes', 'Wichtelschuhe', 26, 'feet', ['つま先の鈴が、ちりんと鳴る。', 'The bells on the toes go ting.', 'Die Glöckchen an den Spitzen klingeln.']],
    ['santast', 'サンタのブーツ', 'Santa boots', 'Weihnachtsmannstiefel', 28, 'feet', ['屋根の上でも、足音がしない。', 'Silent even on the roof.', 'Selbst auf dem Dach ganz leise.']],
    ['haferl', '革のひもぐつ', 'Leather brogues', 'Haferlschuhe', 28, 'feet', ['山道にも、おどりにも。', 'For mountain paths and for dancing.', 'Für Bergpfade und zum Tanzen.']],
    ['stiefel', '冬の革ブーツ', 'Winter boots', 'Winterstiefel', 30, 'feet', ['中は羊の毛で、もこもこ。', 'Lined with woolly fleece.', 'Innen mit Wolle gefüttert.']],
    ['schneesch', 'かんじき', 'Snowshoes', 'Schneeschuhe', 34, 'feet', ['深い雪でも、しずまない。', 'You stay on top of the deepest snow.', 'Damit sinkt man nicht ein.']],
    ['schlitts', 'スケートぐつ', 'Ice skates', 'Schlittschuhe', 36, 'feet', ['石だたみでは、そろりそろりと。', 'Careful on the cobblestones.', 'Auf Kopfsteinpflaster bitte vorsichtig.']],
    ['ski', '木のスキー', 'Wooden skis', 'Holzski', 40, 'feet', ['のぼり坂のことは、考えない。', 'Do not think about the way back up.', 'An den Aufstieg denkt man besser nicht.']],
  ],
  hut: [
    ['pudel', 'ぽんぽんニット帽', 'Bobble hat', 'Pudelmütze', 20, 'head', ['てっぺんのぽんぽんは、つい触りたくなる。', 'Nobody can resist the bobble.', 'Den Bommel will jeder anfassen.']],
    ['basken', 'ベレー帽', 'Beret', 'Baskenmütze', 20, 'head', ['かぶると、絵がうまくなった気がする。', 'Suddenly you feel you can paint.', 'Plötzlich glaubt man, malen zu können.']],
    ['geweih', 'トナカイの角', 'Reindeer antlers', 'Rentiergeweih', 24, 'head', ['リボンと鈴のついた、カチューシャ。', 'A headband with a bow and bells.', 'Ein Haarreif mit Schleife und Glöckchen.']],
    ['elfhut', '小人のとんがり帽', 'Gnome hat', 'Wichtelmütze', 24, 'head', ['とがった耳も、ついてくる。', 'Pointy ears included.', 'Spitze Ohren inklusive.']],
    ['norwm', '耳まであったか帽', 'Ear-flap hat', 'Norwegermütze', 26, 'head', ['三つ編みのひもが、ゆらゆら。', 'With swinging plaited strings.', 'Mit baumelnden Zopfbändern.']],
    ['tirol', 'アルプスの羽根帽子', 'Alpine hat', 'Tirolerhut', 34, 'head', ['羽根が立派なほど、山にくわしい。', 'The finer the feather, the better the climber.', 'Je größer die Feder, desto bergkundiger.']],
    ['zylinder', 'シルクハット', 'Top hat', 'Zylinder', 36, 'head', ['雪だるまに貸したら、返ってこないかも。', 'Lend it to a snowman and it may not come back.', 'Einem Schneemann geliehen, ist er weg.']],
    ['lucia', 'ろうそくの花かんむり', 'Candle crown', 'Lichterkrone', 36, 'head', ['冬の夜明けを、歌でむかえる冠。', 'Worn to sing in the winter dawn.', 'Damit singt man die Wintersonne herbei.']],
    ['pelzm', 'もこもこの帽子', 'Furry hat', 'Kuschelmütze', 38, 'head', ['耳あてを下ろせば、北極でも平気。', 'Flaps down, ready for the North Pole.', 'Mit Ohrenklappen, fertig für den Nordpol.']],
    ['nikolaus', '聖ニコラウスの冠帽', "St Nicholas' mitre", 'Nikolausmütze', 40, 'head', ['12月6日、くつに贈りものを入れる人の帽子。', 'He fills your shoes on the 6th of December.', 'Am 6. Dezember füllt er die Schuhe.']],
    ['bollen', '赤い玉の帽子', 'Bollenhut', 'Bollenhut', 46, 'head', ['黒い森の晴れ着。毛糸の玉が、どっさり。', 'Black Forest finery, piled with wool balls.', 'Schwarzwälder Festtracht voller Wollkugeln.']],
  ],
  brille: [
    ['fliege', '赤い蝶ネクタイ', 'Red bow tie', 'Rote Fliege', 14, 'neck', ['もともと燕尾服のペンギンに、ぴったり。', 'Perfect: penguins already wear tails.', 'Perfekt: Pinguine tragen ja schon Frack.']],
    ['rundb', 'まるめがね', 'Round glasses', 'Runde Brille', 18, 'eyes', ['むずかしい本も、読める気がする。', 'Difficult books look easier.', 'Schwierige Bücher wirken gleich leichter.']],
    ['glockb', '鈴の首かざり', 'Jingle-bell collar', 'Glöckchenband', 18, 'neck', ['どこにいるか、すぐわかる。', 'Everyone knows where you are.', 'Damit weiß jeder, wo du bist.']],
    ['herzb', 'ハートのめがね', 'Heart glasses', 'Herzbrille', 20, 'eyes', ['なんでも、少し好きに見える。', 'Everything looks a little lovelier.', 'Damit sieht alles liebenswerter aus.']],
    ['sternb', '星のめがね', 'Star glasses', 'Sternbrille', 20, 'eyes', ['夜空のスターも、市場のスターも。', 'For stars in the sky and on the square.', 'Für Stars am Himmel und auf dem Markt.']],
    ['sonnenb', 'サングラス', 'Sunglasses', 'Sonnenbrille', 22, 'eyes', ['夜だけど、イルミネーションがまぶしいから。', 'It is night, but those lights are bright.', 'Es ist Nacht, aber die Lichter blenden.']],
    ['baumb', 'ツリーのめがね', 'Christmas tree glasses', 'Tannenbaumbrille', 22, 'eyes', ['目の上に、ツリーが2本。', 'Two trees right above your eyes.', 'Zwei Bäumchen über den Augen.']],
    ['flockb', '雪の結晶めがね', 'Snowflake glasses', 'Schneeflockenbrille', 22, 'eyes', ['まばたきすると、雪がふりそう。', 'Blink and it might snow.', 'Ein Blinzeln, und es könnte schneien.']],
    ['lichtk', '豆電球の首かざり', 'Fairy-light necklace', 'Lichterkette', 24, 'neck', ['じぶんが、ツリーになる。', 'Now you are the Christmas tree.', 'Jetzt bist du der Weihnachtsbaum.']],
    ['monokel', '片めがね', 'Monocle', 'Monokel', 26, 'eyes', ['「ほほう」と言いたくなる。', 'Makes you want to say "Indeed!"', 'Damit sagt man ganz von selbst „Aha!“']],
    ['goldb', 'サンタの金ぶちめがね', "Santa's gold glasses", 'Goldrandbrille', 28, 'eyes', ['いい子のリストを読むときに。', 'For reading the list of good children.', 'Zum Lesen der Liste der braven Kinder.']],
    ['skibr', 'スキーゴーグル', 'Ski goggles', 'Skibrille', 30, 'eyes', ['吹雪の中も、夕焼け色に見える。', 'Turns every blizzard sunset-orange.', 'Taucht jeden Schneesturm in Abendrot.']],
  ],
  // ---------- 雪の日のそり屋(雪が降っているあいだだけ) ----------
  schneew: [
    ['flockmi', '粉雪のラテ', 'Snowflake latte', 'Flockenmilch', 9, 'drink', ['ミルクの泡に、空の雪をひとつまみ。', 'Milk foam with a pinch of snow from the sky.', 'Milchschaum mit einer Prise Schnee vom Himmel.']],
    ['schneetr', '雪だるまケーキ', 'Snowman cake', 'Schneemann-Törtchen', 12, 'eat', ['とける前に、いただきます。', 'Eat it before it melts.', 'Schnell essen, bevor es schmilzt.']],
    ['eislat', '氷のランタン', 'Ice lantern', 'Eislaterne', 30, 'hold', ['くりぬいた氷の中で、火がゆれている。', 'A little flame dancing inside the ice.', 'Im ausgehöhlten Eis tanzt eine kleine Flamme.']],
    ['eiskr', '雪の結晶のティアラ', 'Snow crystal tiara', 'Eiskristall-Diadem', 36, 'head', ['ふたつと同じ形のない、冬の宝石。', 'Winter jewels, no two alike.', 'Winterjuwelen, keins wie das andere.']],
    ['wolkens', '粉雪のマフラー', 'Powder-snow scarf', 'Pulverschneeschal', 28, 'neck', ['さわるとふわふわ。なぜか、あたたかい。', 'Soft as powder, and somehow warm.', 'Weich wie Pulverschnee und trotzdem warm.']],
  ],
  // ---------- みんなで雪だるまを完成させた記念 ----------
  mann: [
    ['mannk', 'みんなの雪だるま', 'Our snowman', 'Unser Schneemann', 0, 'hold', ['こちらは、春になってもとけません。', 'This one stays, even in spring.', 'Der hier bleibt, sogar im Frühling.']],
    ['eimerh', '雪だるまのバケツ帽', "Snowman's bucket hat", 'Schneemann-Eimer', 0, 'head', ['お礼に、雪だるまがかしてくれた。', 'Lent to you by a grateful snowman.', 'Vom Schneemann geliehen, zum Dank.']],
  ],
  // ---------- 145種類集めた記念(data.js の HONOR) ----------
  ehre: [
    ['ehrens', '市場の金の鍵', 'Golden key to the market', 'Goldener Marktschlüssel', 0, 'hold', ['145種類を集めた、名誉市民のしるし。', 'The mark of an honorary citizen: 145 kinds collected.', 'Das Zeichen der Ehrenbürger: 145 Schätze gesammelt.']],
  ],
};
export const NEW_ITEMS = Object.entries(LIST).flatMap(([shop, list]) => list.map(([id, ja, en, de, price, use, note]) => ({ id, ja, en, de, shop, ...(price && { price }), use, note })));
