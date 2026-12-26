// 画面の文章。どのキーも [日本語, 英語, ドイツ語] の順。数や名前が入る文は関数にしてある。
// グッズ・お店・ペンギンの名前は data.js と penguin.js に ja / en / de で書いてある。
const KEY = 'penguin-market-lang';
export const LANGS = [['ja', '日本語'], ['en', 'English'], ['de', 'Deutsch']];
const at = (l) => LANGS.findIndex((x) => x[0] === l);

function detect() {
  try {
    const s = localStorage.getItem(KEY);
    if (at(s) >= 0) return s;
  } catch {}
  for (const l of globalThis.navigator?.languages || []) if (at(l.slice(0, 2)) >= 0) return l.slice(0, 2);
  return globalThis.document ? 'en' : 'ja';
}
export let lang = detect();
export function setLang(l) {
  lang = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {}
  applyLang();
}
export function applyLang() {
  document.documentElement.lang = lang;
  document.title = t('docTitle');
}
export function t(key, ...args) {
  const v = TEXT[key][at(lang)];
  return typeof v === 'function' ? v(...args) : v;
}
export const nameOf = (x) => x[lang];
// 名前にそえるドイツ語。ドイツ語で遊んでいるときは同じになるので付けない
export const subOf = (x) => (lang === 'de' ? '' : x.de);
export const noteOf = (it) => it.note[at(lang)];

const s1 = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const TEXT = {
  docTitle: ['ペンギンのクリスマスマーケット', 'Penguin Christmas Market', 'Pinguin-Weihnachtsmarkt'],
  logo: [['ペンギンの', 'クリスマス', 'マーケット'], ['Penguin', ' ', 'Christmas', ' ', 'Market'], ['Pinguin-', 'Weihnachts\u00admarkt']],
  logoSub: ['Pinguin-Weihnachtsmarkt', 'Pinguin-Weihnachtsmarkt', 'Frohe Weihnachten!'],
  language: ['言語', 'Language', 'Sprache'],

  // はじめの画面
  resume: ['つづきから遊ぶ', 'Continue', 'Weiterspielen'],
  welcomeBack: [(n) => `おかえり、${n}`, (n) => `Welcome back, ${n}`, (n) => `Willkommen zurück, ${n}`],
  progress: [(sp, n, all, c) => `${sp}・グッズ ${n}/${all}・${c}L`, (sp, n, all, c) => `${sp} · Goods ${n}/${all} · ${c}L`, (sp, n, all, c) => `${sp} · Schätze ${n}/${all} · ${c}L`],
  restart: ['はじめから', 'Start over', 'Neu anfangen'],
  restartAsk: ['はじめからにしますか?', 'Start over?', 'Neu anfangen?'],
  restartText: [(n, k, c) => `${n}のグッズ ${k}個と ${c}L は消えて、もどせません。`, (n, k, c) => `${n} will lose ${s1(k, 'item', 'items')} and ${c}L. This can't be undone.`, (n, k, c) => `${n} verliert ${s1(k, 'Schatz', 'Schätze')} und ${c}L. Das lässt sich nicht rückgängig machen.`],
  restartDo: ['消してはじめから', 'Erase and start over', 'Löschen und neu anfangen'],
  cancel: ['やめる', 'Cancel', 'Abbrechen'],
  namePlaceholder: ['20文字まで', 'Up to 20 characters', 'Bis zu 20 Zeichen'],
  nameGo: ['ペンギンに会いにいく', 'Meet your penguin', 'Zu deinem Pinguin'],
  nameNg: ['その名前は使えません。別の名前にしてください。', "You can't use that name. Please choose another.", 'Dieser Name geht leider nicht. Bitte wähle einen anderen.'],
  nameAsk: ['ユーザー名をおしえてください', "What's your name?", 'Wie heißt du?'],
  reroll: ['ランダムで選びなおす', 'Pick another at random', 'Zufällig neu wählen'],
  enter: ['クリスマスマーケットに参加する', 'Enter the Christmas market', 'Auf den Weihnachtsmarkt'],
  designLocked: ['入室したあとは、デザインを変えられません。', "You can't change your penguin after entering.", 'Danach kannst du deinen Pinguin nicht mehr ändern.'],
  entering: ['入室しています…', 'Entering…', 'Du gehst hinein …'],
  full: [(n) => `いまは満員です(${n}羽)。少し待ってからもう一度どうぞ。`, (n) => `The market is full (${n} penguins). Please try again in a little while.`, (n) => `Der Markt ist voll (${n} Pinguine). Versuch es gleich noch einmal.`],
  noServer: ['サーバーにつながりませんでした。通信を確かめて、もう一度押してください。', "Couldn't reach the server. Check your connection and try again.", 'Der Server ist nicht erreichbar. Prüf deine Verbindung und versuch es noch einmal.'],
  banned: ['この市場への入室は止められています。心あたりがなければ主催者に連絡してください。', "You've been blocked from this market. If you think that's a mistake, please contact the host.", 'Du bist für diesen Markt gesperrt. Falls das ein Irrtum ist, melde dich beim Veranstalter.'],
  moved: ['別の画面で参加したため、ここは退出しました', 'You joined from another window, so this one has left', 'Du bist in einem anderen Fenster dabei, hier wurdest du abgemeldet'],
  lost: ['接続が切れました', 'Connection lost', 'Verbindung unterbrochen'],
  lostText: ['「つづきから遊ぶ」でもどれます。', 'Press "Continue" to come back.', 'Mit „Weiterspielen“ kommst du zurück.'],
  hello: ['ようこそ、クリスマスマーケットへ!', 'Welcome to the Christmas market!', 'Willkommen auf dem Weihnachtsmarkt!'],
  helloText: [(m) => `まんなかのツリーを、雑貨とメッセージで好きなように飾ろう。飾りがふえるほど、木は大きく育ちます。出店は${m}分ごとに入れかわります。`, (m) => `Decorate the big tree any way you like, with goods and messages. The more it wears, the taller it grows. The stalls change every ${m} minutes.`, (m) => `Schmück den großen Baum, wie du magst, mit Schätzen und Nachrichten. Je mehr dranhängt, desto größer wird er. Alle ${m} Minuten wechseln die Stände.`],
  startGift: [(n) => `入場のおみやげ: ${n}`, (n) => `A welcome gift: ${n}`, (n) => `Zur Begrüßung: ${n}`],

  // 遊んでいるあいだの表示
  money: ['所持金', 'Coins', 'Münzen'],
  sound: ['音を切りかえる', 'Sound on/off', 'Ton an/aus'],
  emoteOpen: ['エモートをひらく', 'Emotes', 'Gesten'],
  emotes: [['手をふる', 'おじぎ', '拍手', 'おどる'], ['Wave', 'Bow', 'Clap', 'Dance'], ['Winken', 'Verbeugen', 'Klatschen', 'Tanzen']],
  adminMenu: ['主催者メニュー', 'Host menu', 'Veranstalter-Menü'],
  openBag: ['グッズ帳をひらく', 'Open the album', 'Sammelalbum öffnen'],
  leave: ['退出する', 'Leave', 'Verlassen'],
  keys: ['WASD で歩く・ドラッグで見まわす', 'WASD to walk · drag to look around', 'WASD zum Laufen · ziehen zum Umsehen'],
  reconnecting: ['つなぎなおしています…', 'Reconnecting…', 'Verbindung wird wiederhergestellt …'],
  solo: ['おためしモード(ひとり)', 'Trial mode (solo)', 'Probemodus (allein)'],
  room: [(n, m) => `いま ${n}/${m}羽`, (n, m) => `${n}/${m} penguins here`, (n, m) => `${n}/${m} Pinguine hier`],
  leaveAsk: ['市場を出ますか?', 'Leave the market?', 'Den Markt verlassen?'],
  leaveText: ['グッズとコインはこの端末に残ります。ツリーの飾りは光になって消え、次に来るときは手もとに戻っています。', 'Your goods and coins stay on this device. Your ornaments vanish from the tree in a shimmer of light and will be back in your bag next time.', 'Deine Schätze und Münzen bleiben auf diesem Gerät. Dein Baumschmuck löst sich in Licht auf und ist beim nächsten Mal wieder in deiner Tasche.'],
  stay: ['まだ遊ぶ', 'Keep playing', 'Weiterspielen'],
  close: ['とじる', 'Close', 'Schließen'],

  // 乾杯
  cheersAsk: ['となりで飲みものを手に取りました', 'Someone next to you picked up a drink', 'Neben dir hat jemand ein Getränk genommen'],
  cheersWith: [(d) => `${d}で乾杯できます`, (d) => `Raise yours: ${d}`, (d) => `Stoß mit an: ${d}`],
  cheers: ['乾杯', 'Cheers', 'Anstoßen'],

  // 出店の入れかわり
  market: ['出店', 'Stalls', 'Stände'],
  marketTitle: ['いまの出店', 'Stalls right now', 'Die Stände gerade'],
  marketNext: ['つぎの入れかえまで', 'Next change in', 'Nächster Wechsel in'],
  marketInfo: ['店の種類も品ぞろえも、毎回ランダム。店をえらぶと、光が道案内をします。', 'Both the stalls and their wares are random each time. Pick one and a trail of light will lead you there.', 'Stände und Waren wechseln jedes Mal zufällig. Wähl einen Stand, dann zeigt dir ein Licht den Weg.'],
  marketNew: ['出店が入れかわります!', 'The stalls are changing!', 'Die Stände wechseln!'],
  marketNewText: [(l) => `あたらしく ${l.join('、')} がやってきます。`, (l) => `Coming up: ${l.join(', ')}.`, (l) => `Neu dabei: ${l.join(', ')}.`],
  stallGone: [(s) => `「${s}」は店じまいしました`, (s) => `${s} has packed up`, (s) => `„${s}“ hat zugemacht`],
  stallGoneText: ['また別の時間に出てきます。', 'It will be back another time.', 'Der Stand kommt ein andermal wieder.'],
  stockUntil: ['この品ぞろえは、あと', 'These wares are here for another', 'Diese Auswahl gibt es noch'],
  kinds: [{ food: '食べもの', goods: '雑貨', play: '腕だめし', luck: '運だめし' }, { food: 'Food', goods: 'Goods', play: 'Game', luck: 'Luck' }, { food: 'Essen', goods: 'Waren', play: 'Spiel', luck: 'Glück' }],

  // ツリーの成長と雰囲気
  treeSize: [(m, n) => `ツリー ${m}m・飾り ${n}個`, (m, n) => `Tree ${m} m · ${s1(n, 'ornament', 'ornaments')}`, (m, n) => `Baum ${m} m · ${n}-mal geschmückt`],
  grew: [(m) => `ツリーが${m}mをこえました!`, (m) => `The tree is over ${m} m tall!`, (m) => `Der Baum ist über ${m} m hoch!`],
  grewText: ['みんなの飾りで、また大きくなりました。', "It has grown again, thanks to everyone's ornaments.", 'Dank eurem Schmuck ist er wieder gewachsen.'],
  grewBig: ['お祝いの花火をどうぞ。', 'Enjoy the fireworks!', 'Zur Feier gibt es ein Feuerwerk!'],
  moodNow: ['いまの雰囲気', 'Mood', 'Stimmung'],
  moodTo: [(m) => `ツリーが「${m}」に染まっていきます`, (m) => `The tree is turning to: ${m}`, (m) => `Der Baum wechselt zu: ${m}`],

  // サンタとにぎわいの店
  santaCome: ['サンタのそりだ!', "It's Santa's sleigh!", 'Da ist der Weihnachtsmann!'],
  santaText: ['広場に落ちたプレゼントを拾いにいこう。', 'Go and pick up the presents he drops on the square.', 'Sammle die Geschenke ein, die er auf den Platz fallen lässt.'],
  santaCoins: [(n) => `プレゼントの中に ${n}L!`, (n) => `There was ${n}L in the present!`, (n) => `Im Geschenk waren ${n}L!`],
  santaAt: ['サンタのプレゼントに入っていることがある', "Sometimes inside Santa's presents", 'Manchmal in den Geschenken vom Weihnachtsmann'],
  festAt: [(m) => `ツリーが${m}mをこえているときに飾りつけた記念`, (m) => `A keepsake for decorating a tree over ${m} m tall`, (m) => `Ein Andenken, wenn du einen über ${m} m hohen Baum schmückst`],
  openNow: ['いま出ています!', 'Here right now!', 'Jetzt gerade da!'],
  luckyNow: [(s, k) => `いまのにぎわい: ${s}(${k})`, (s, k) => `Busy now: ${s} (${k})`, (s, k) => `Gerade beliebt: ${s} (${k})`],
  luckyHalf: ['半額', 'half price', 'halber Preis'],
  luckyTwice: ['コイン2倍', 'double coins', 'doppelte Münzen'],
  luckyHalfNow: ['にぎわい中につき、いまだけ半額!', 'Half price while the crowd is here!', 'Gerade beliebt: alles zum halben Preis!'],
  luckyTwiceNow: ['にぎわい中につき、もらえるコインが2倍!', 'Double coins while the crowd is here!', 'Gerade beliebt: doppelte Münzen!'],

  // グッズ
  gotIt: [(n) => `${n}を手に入れた!`, (n) => `You got it: ${n}!`, (n) => `Bekommen: ${n}!`],
  firstTime: [(n, all) => `はじめて! グッズ ${n}/${all}`, (n, all) => `New! Goods ${n}/${all}`, (n, all) => `Neu! Schätze ${n}/${all}`],
  eat: ['食べる', 'Eat', 'Essen'],
  drink: ['飲む', 'Drink', 'Trinken'],
  hold: ['手に持つ', 'Hold', 'In die Hand'],
  unhold: ['しまう', 'Put away', 'Einpacken'],
  wear: ['かぶる', 'Put on', 'Aufsetzen'],
  wearNeck: ['首につける', 'Put on', 'Umhängen'],
  takeOff: ['はずす', 'Take off', 'Ablegen'],
  completeText: [(n) => `${n}は、市場のグッズをすべて集めました。掲示板の名前に金の星がつきます。`, (n) => `${n} has collected everything at the market. A gold star now shines by your name on the board.`, (n) => `${n} hat alle Schätze des Marktes gesammelt. Auf der Tafel bekommst du einen goldenen Stern.`],
  fireworks: ['花火を見る', 'Watch the fireworks', 'Feuerwerk ansehen'],
  album: ['グッズ帳', 'Album', 'Sammelalbum'],
  soldAt: [(s, p) => `「${s}」の店で ${p}L`, (s, p) => `Sold at ${s} for ${p}L`, (s, p) => `Bei „${s}“ für ${p}L`],
  prizeAt: [(s) => `「${s}」の店の景品`, (s) => `Prize at ${s}`, (s) => `Gewinn bei „${s}“`],
  noneNow: ['いまは手もとにありません。', "You don't have one right now.", 'Gerade hast du keins davon.'],
  notYet: [(n) => `まだ持っていない: ${n}`, (n) => `Not collected yet: ${n}`, (n) => `Noch nicht gesammelt: ${n}`],
  goodsDeco: ['雑貨(ツリーに飾れる)', 'Goods for the tree', 'Schmuck für den Baum'],
  goodsFood: ['食べもの・飲みもの', 'Food and drink', 'Essen und Trinken'],
  inHand: [(n) => `手もとに${n}個`, (n) => `You have ${n}`, (n) => `Du hast ${n}`],
  onTree: [(n) => `ツリーに${n}個 飾っています`, (n) => `${n} on the tree`, (n) => `${n} am Baum`],

  // お店
  boardName: ['掲示板', 'Notice board', 'Anschlagtafel'],
  look: ['見る', 'Look', 'Ansehen'],
  tree: ['ツリー', 'Christmas tree', 'Weihnachtsbaum'],
  lookTree: ['見る・飾る', 'Look & decorate', 'Zum Baum'],
  play: ['遊ぶ', 'Play', 'Spielen'],
  shop: ['お店を見る', 'See the shop', 'Zum Stand'],
  youHave: [(c) => `手もちは ${c}L です。`, (c) => `You have ${c}L.`, (c) => `Du hast ${c}L.`],
  short: [(p, k) => `${p}L(あと${k})`, (p, k) => `${p}L (${k} short)`, (p, k) => `${p}L (${k} fehlen)`],
  buy: [(p) => `${p}Lで買う`, (p) => `Buy for ${p}L`, (p) => `Für ${p}L`],
  // 腕だめし。how=遊び方 rows=コインの表の見出し
  games: [
    {
      schiess: { how: (g) => `コルク銃で、動く的を${g.time}秒でねらいます。ならびも動きも毎回ちがい、途中で大物も出てきます。`, rows: ['人形', '星', 'ベル', '金の星', '大物'] },
      ring: { how: (g) => `輪を${g.shots}本投げます。棒の場所は毎回ちがいます。金の棒と、ときどき歩いてくるトナカイの角が高得点。`, rows: ['手前', 'まんなか', '奥', '金の棒', 'トナカイ'] },
      teich: { how: (g) => `ウエハースのポイ${g.nets}枚で、金魚をすくいます。水の中で動かすほどふやけるので、そっと。池のぬしは3回すくうと、とれます。`, rows: ['赤', '黒', '金', '池のぬし'] },
      turm: { how: (g) => `針が緑に入った瞬間にたたいて、下の段から落とします。${g.miss}回はずすとくずれます。氷の段は2回、金の段は高得点。`, rows: ['緑', 'ど真ん中', '金の段', '全部落とす'] },
      keks: { how: (g) => `生地の線をゆっくりなぞって、形をきれいにぬきます。はみ出したり急いだりすると、ひびが入ります。${g.cracks}回で割れます。`, rows: ['月・ハート', 'ベル・魚', 'ツリー・星', 'ペンギン', 'ひび1つ'] },
      dose: { how: (g) => `雪玉${g.balls}個で、積まれた缶をたおします。下の缶をねらうと、上もくずれます。黒い缶は2回あてるとたおれます。`, rows: ['缶', '金の缶', '全部たおす'] },
      lukas: { how: (g) => `針がまんなかに来た瞬間にハンマーを打ちおろします。${g.swings}回打てて、最後の1回はコインが2倍。`, rows: ['低い', 'まあまあ', '高い', '鐘が鳴る'] },
      wichtel: { how: (g) => `煙突から出てくる、いたずら小人を${g.time}秒でたたきます。サンタさんはたたかないで。最後に親分が出てきます。`, rows: ['赤', '青', 'バケツ', '金', '親分', 'サンタ'] },
    },
    {
      schiess: { how: (g) => `Hit the moving targets with a cork gun. You have ${g.time} seconds. The line-up changes every time, and something big shows up along the way.`, rows: ['Gingerbread', 'Star', 'Bell', 'Gold star', 'Big one'] },
      ring: { how: (g) => `Throw ${g.shots} rings. The pegs move around every time. The golden peg and the antlers of a passing reindeer are worth the most.`, rows: ['Front', 'Middle', 'Back', 'Golden', 'Reindeer'] },
      teich: { how: (g) => `Scoop goldfish with ${g.nets} wafer nets. They go soggy the more you move them under water, so be gentle. The old one of the pond takes three scoops.`, rows: ['Red', 'Black', 'Gold', 'Old one'] },
      turm: { how: (g) => `Strike when the needle is in the green to knock out the bottom layer. Miss ${g.miss} times and it all falls. Ice takes two hits, gold is worth more.`, rows: ['Green', 'Dead centre', 'Gold layer', 'All gone'] },
      keks: { how: (g) => `Trace the line slowly to carve the shape out of the dough. Slipping or rushing makes a crack, and ${g.cracks} cracks break it.`, rows: ['Moon, heart', 'Bell, fish', 'Tree, star', 'Penguin', 'Per crack'] },
      dose: { how: (g) => `Knock down the cans with ${g.balls} snowballs. Hit the lower ones and the rest will tumble. Dark cans take two hits.`, rows: ['Can', 'Gold can', 'All down'] },
      lukas: { how: (g) => `Bring the hammer down when the needle is in the middle. You get ${g.swings} swings, and the last one pays double.`, rows: ['Low', 'Fair', 'High', 'Bell'] },
      wichtel: { how: (g) => `Bop the naughty gnomes as they pop out of the chimneys. You have ${g.time} seconds. Don't hit Santa! Their boss comes at the end.`, rows: ['Red', 'Blue', 'Bucket', 'Gold', 'Boss', 'Santa'] },
    },
    {
      schiess: { how: (g) => `Triff mit dem Korkengewehr die wandernden Ziele. Du hast ${g.time} Sekunden. Die Reihen sind jedes Mal anders, und zwischendurch kommt ein dicker Brocken.`, rows: ['Lebkuchen', 'Stern', 'Glocke', 'Goldstern', 'Brocken'] },
      ring: { how: (g) => `Wirf ${g.shots} Ringe. Die Stäbe stehen jedes Mal anders. Am meisten bringen der goldene Stab und das Geweih eines Rentiers, das manchmal vorbeikommt.`, rows: ['Vorne', 'Mitte', 'Hinten', 'Gold', 'Rentier'] },
      teich: { how: (g) => `Fisch Goldfische mit ${g.nets} Waffelkeschern. Je mehr du sie im Wasser bewegst, desto schneller weichen sie auf, also sachte. Den Alten vom Teich musst du dreimal erwischen.`, rows: ['Rot', 'Schwarz', 'Gold', 'Der Alte'] },
      turm: { how: (g) => `Schlag zu, wenn die Nadel im Grünen ist, und klopf die unterste Schicht heraus. Nach ${g.miss} Fehlern fällt alles um. Eis braucht zwei Schläge, Gold bringt mehr.`, rows: ['Grün', 'Genau mittig', 'Goldschicht', 'Alles weg'] },
      keks: { how: (g) => `Fahr die Linie langsam nach und ritz die Form aus dem Teig. Wer abrutscht oder hetzt, macht einen Riss. Nach ${g.cracks} Rissen zerbricht sie.`, rows: ['Mond, Herz', 'Glocke, Fisch', 'Baum, Stern', 'Pinguin', 'Pro Riss'] },
      dose: { how: (g) => `Wirf mit ${g.balls} Schneebällen die Dosen um. Triffst du unten, purzelt auch der Rest. Dunkle Dosen brauchen zwei Treffer.`, rows: ['Dose', 'Golddose', 'Alle weg'] },
      lukas: { how: (g) => `Schlag zu, wenn die Nadel in der Mitte ist. Du hast ${g.swings} Schläge, der letzte zählt doppelt.`, rows: ['Niedrig', 'Ganz gut', 'Hoch', 'Glocke'] },
      wichtel: { how: (g) => `Klopf den frechen Wichteln auf die Mütze, wenn sie aus den Schornsteinen gucken. Du hast ${g.time} Sekunden. Nicht den Weihnachtsmann treffen! Am Ende kommt der Oberwichtel.`, rows: ['Rot', 'Blau', 'Eimer', 'Gold', 'Oberwichtel', 'Nikolaus'] },
    },
  ],
  points: [(n) => `景品まで ${n}点 すすみました`, (n) => `${s1(n, 'point', 'points')} towards a prize`, (n) => `${s1(n, 'Punkt', 'Punkte')} für einen Gewinn`],
  prizeIn: [(k) => `あと${k}点で、景品を1つ。なにが出るかはランダム`, (k) => `${s1(k, 'more point', 'more points')} for a random prize`, (k) => `Noch ${s1(k, 'Punkt', 'Punkte')} bis zu einem zufälligen Gewinn`],
  playFor: [(f) => `${f}Lで遊ぶ`, (f) => `Play for ${f}L`, (f) => `Für ${f}L spielen`],
  again: [(f) => `${f}Lでもう1回`, (f) => `Again for ${f}L`, (f) => `Nochmal für ${f}L`],
  done: ['おわる', 'Done', 'Fertig'],
  poor: [(c) => `手もちは ${c}L。広場に落ちている光るコインを拾いましょう。`, (c) => `You have ${c}L. Pick up the shining coins around the square.`, (c) => `Du hast ${c}L. Sammle die leuchtenden Münzen auf dem Platz.`],

  // ミニゲーム
  shootTouch: ['的をねらってタップ。コルクは少し遅れて届きます。', 'Tap a target to shoot. The cork takes a moment to arrive.', 'Tippe auf ein Ziel. Der Korken braucht einen Moment.'],
  shootPc: ['マウスでねらってクリック。キーボードは WASD か矢印でねらい、スペースで撃ちます。', 'Aim with the mouse and click. Or aim with WASD / arrow keys and shoot with Space.', 'Mit der Maus zielen und klicken. Oder mit WASD / Pfeiltasten zielen und mit der Leertaste schießen.'],
  shootStatus: [(n, s) => `コルク ${n}・のこり ${s}秒`, (n, s) => `Corks ${n} · ${s}s left`, (n, s) => `Korken ${n} · noch ${s}s`],
  bossCome: ['大物だ!', 'A big one!', 'Ein dicker Brocken!'],
  moreCorks: [(n) => `コルク +${n}`, (n) => `+${n} corks`, (n) => `+${n} Korken`],
  ringTouch: ['指で光の輪を動かし、棒に重なった瞬間に離します。奥ほど手がふるえます。', "Drag to move the glowing ring and let go when it's over a peg. Your aim is shakier at the back.", 'Zieh den leuchtenden Ring und lass los, wenn er über einem Stab liegt.'],
  ringPc: ['マウスで光の輪を動かし、棒に重なった瞬間にクリック。キーボードは WASD か矢印で動かし、スペースで投げます。', "Move the glowing ring with the mouse and click when it's over a peg. Or use WASD / arrow keys and throw with Space.", 'Beweg den leuchtenden Ring mit der Maus und klick, wenn er über einem Stab liegt. Oder WASD / Pfeiltasten und Leertaste zum Werfen.'],
  ringStatus: [(n) => `輪 ${n}本`, (n) => `Rings ${n}`, (n) => `Ringe ${n}`],
  scoopTouch: ['押さえるとポイが水に入ります。魚の下へそっと動かして、離すとすくえます。', 'Hold to dip the net. Slide it gently under a fish and let go to scoop.', 'Halten taucht den Kescher ein. Schieb ihn sachte unter einen Fisch und lass los.'],
  scoopPc: ['クリックしたまま動かして、離すとすくえます。キーボードは WASD か矢印で動かし、スペースで入れて、もう一度ですくいます。', 'Hold the mouse button to dip, let go to scoop. Or move with WASD / arrow keys, Space to dip and Space again to scoop.', 'Maustaste halten zum Eintauchen, loslassen zum Fischen. Oder WASD / Pfeiltasten, Leertaste taucht ein und fischt.'],
  scoopStatus: [(n, s) => `ポイ ${n}枚・のこり ${s}秒`, (n, s) => `Nets ${n} · ${s}s left`, (n, s) => `Kescher ${n} · noch ${s}s`],
  scoopBoss: ['池のぬしが来た!', 'The old one of the pond!', 'Der Alte vom Teich!'],
  scoopRip: ['やぶれた!', 'It tore!', 'Gerissen!'],
  stackTouch: ['針が緑に入った瞬間にタップ。まんなかの金色ならコインがふえます。', 'Tap when the needle is in the green. The golden centre pays more.', 'Tippe, wenn die Nadel im Grünen ist. Die goldene Mitte bringt mehr.'],
  stackPc: ['針が緑に入った瞬間にクリックかスペース。まんなかの金色ならコインがふえます。', 'Click or press Space when the needle is in the green. The golden centre pays more.', 'Klick oder Leertaste, wenn die Nadel im Grünen ist. Die goldene Mitte bringt mehr.'],
  stackStatus: [(n, s) => `失敗あと ${n}回・のこり ${s}秒`, (n, s) => `Misses left ${n} · ${s}s`, (n, s) => `Fehler frei ${n} · noch ${s}s`],
  stackWobble: ['ぐらっ!', 'Wobble!', 'Wackel!'],
  stackFall: ['くずれた!', 'It fell!', 'Umgefallen!'],
  stackIce: ['もう1回!', 'Once more!', 'Nochmal!'],
  stackClear: [(n) => `全部落とした! +${n}L`, (n) => `All gone! +${n}L`, (n) => `Alles weg! +${n}L`],
  cookieTouch: ['線の上に針を置いて、指でゆっくりなぞります。針は指の少し上に出ます。', 'Put the needle on the line and trace it slowly. The needle sits just above your finger.', 'Setz die Nadel auf die Linie und fahr sie langsam nach. Sie sitzt etwas über deinem Finger.'],
  cookiePc: ['クリックしたまま線をゆっくりなぞります。キーボードはスペースで針をおろし、WASD か矢印で動かします。', 'Hold the mouse button and trace the line slowly. Or lower the needle with Space and move it with WASD / arrow keys.', 'Maustaste halten und die Linie langsam nachfahren. Oder Nadel mit der Leertaste senken und mit WASD / Pfeiltasten bewegen.'],
  cookieStatus: [(p, s) => `${p}%・のこり ${s}秒`, (p, s) => `${p}% · ${s}s left`, (p, s) => `${p}% · noch ${s}s`],
  cookieCrack: [(n) => (n > 0 ? `ひび! あと${n}回` : 'ひび!'), (n) => (n > 0 ? `Crack! ${n} left` : 'Crack!'), (n) => (n > 0 ? `Riss! Noch ${n}` : 'Riss!')],
  cookieBroken: ['割れちゃった。味見をどうぞ', 'It broke. Have a taste!', 'Zerbrochen. Probier mal!'],
  cookiePerfect: ['かんぺき!', 'Perfect!', 'Perfekt!'],
  cookieGood: ['きれいにぬけた!', 'Nicely done!', 'Gut gemacht!'],
  cansTouch: ['ねらってタップ。下の缶ほど、上もまとめてくずれます。', 'Tap to throw. Hit low and the ones above come down too.', 'Tippen zum Werfen. Triff unten, dann fällt oben alles mit.'],
  cansPc: ['マウスでねらってクリック。キーボードは WASD か矢印でねらい、スペースで投げます。', 'Aim with the mouse and click. Or aim with WASD / arrow keys and throw with Space.', 'Mit der Maus zielen und klicken. Oder mit WASD / Pfeiltasten zielen und mit der Leertaste werfen.'],
  cansStatus: [(n) => `雪玉 ${n}個`, (n) => `Snowballs ${n}`, (n) => `Schneebälle ${n}`],
  cansClear: [(n) => `全部たおした! +${n}L 雪玉 +1`, (n) => `All down! +${n}L, +1 ball`, (n) => `Alle weg! +${n}L, +1 Ball`],
  cansHeavy: ['おもい!', 'Heavy!', 'Schwer!'],
  hammerTouch: ['針がまんなかの金色に来た瞬間にタップ。', 'Tap when the needle is on the golden centre.', 'Tippe, wenn die Nadel auf der goldenen Mitte ist.'],
  hammerPc: ['針がまんなかの金色に来た瞬間に、クリックかスペース。', 'Click or press Space when the needle is on the golden centre.', 'Klick oder Leertaste, wenn die Nadel auf der goldenen Mitte ist.'],
  hammerStatus: [(n) => `のこり ${n}回`, (n) => s1(n, 'swing left', 'swings left'), (n) => `Noch ${s1(n, 'Schlag', 'Schläge')}`],
  hammerHeavy: ['重いハンマー! コイン2倍', 'Heavy hammer! Double coins', 'Schwerer Hammer! Doppelt'],
  hammerWeak: ['ぽすん', 'Pfft', 'Plopp'],
  hammerBell: ['カーン!', 'DING!', 'DING!'],
  gnomeTouch: ['出てきた小人をタップ。サンタさんはたたかないで。', "Tap the gnomes as they pop up. Don't hit Santa!", 'Tippe auf die Wichtel. Nicht auf den Weihnachtsmann!'],
  gnomePc: ['出てきた小人をクリック。キーボードは WASD か矢印でえらび、スペースでたたきます。サンタさんはたたかないで。', "Click the gnomes. Or choose a chimney with WASD / arrow keys and bop with Space. Don't hit Santa!", 'Klick auf die Wichtel. Oder Schornstein mit WASD / Pfeiltasten wählen und mit der Leertaste klopfen. Nicht den Weihnachtsmann!'],
  gnomeStatus: [(s) => `のこり ${s}秒`, (s) => `${s}s left`, (s) => `Noch ${s}s`],
  gnomeSanta: [(n) => `サンタさん! -${n}L`, (n) => `Santa! -${n}L`, (n) => `Autsch! -${n}L`],
  gnomeBucket: ['カーン! もう1回', 'Clang! Again!', 'Klong! Nochmal!'],
  gnomeBoss: ['親分だ! 連打!', "It's the boss! Keep hitting!", 'Der Oberwichtel! Klopf, klopf!'],

  // 運だめし(扉・リボン・輪)
  luckPoor: [(c) => `手もちは ${c}L。光るコインを拾うか、腕だめしの店でかせぎましょう。`, (c) => `You have ${c}L. Pick up shining coins, or earn some at the games.`, (c) => `Du hast ${c}L. Sammle leuchtende Münzen oder verdien dir welche bei den Spielen.`],
  lotFee: [(f, c) => `1回 ${f}L・手もちは ${c}L`, (f, c) => `${f}L per door · you have ${c}L`, (f, c) => `${f}L pro Türchen · du hast ${c}L`],
  ribbon: [(n) => `${n}本目のリボン`, (n) => `Ribbon ${n}`, (n) => `Band ${n}`],
  ribbonHow: ['リボンを1本ひくと、つながっている品がかならず1つもらえます。どれにつながっているかは、ひいてのお楽しみ。', "Pull a ribbon and whatever is on the other end is yours. You always get something, but you won't know what.", 'Zieh an einem Band und du bekommst, was am anderen Ende hängt. Es ist immer etwas dran, aber was, siehst du erst dann.'],
  ribbonFee: [(f, c) => `1本 ${f}L・手もちは ${c}L`, (f, c) => `${f}L per ribbon · you have ${c}L`, (f, c) => `${f}L pro Band · du hast ${c}L`],
  wheelHow: ['輪をまわして、上のしるしに止まった物をもらえます。こまのならびは毎回変わります。', 'Spin the wheel and win whatever stops at the marker. The slices change every time.', 'Dreh das Rad und du bekommst, was oben an der Markierung stehen bleibt. Die Felder sind jedes Mal anders.'],
  wheelGo: [(f) => `${f}Lでまわす`, (f) => `Spin for ${f}L`, (f) => `Für ${f}L drehen`],
  wheelFree: ['ただでまわす', 'Free spin', 'Gratis drehen'],
  wheelAgain: ['もう1回、ただでまわせます!', 'You get a free spin!', 'Noch einmal gratis!'],
  wheelNone: ['雪がひとひら。つぎこそは!', 'Just a snowflake. Better luck next time!', 'Nur eine Schneeflocke. Nächstes Mal!'],
  door: [(n) => `${n}日の扉`, (n) => `Door ${n}`, (n) => `Türchen ${n}`],
  lotWin: ['当たり! 限定グッズです。', "You won! It's a limited item.", 'Gewonnen! Ein Sammlerstück.'],
  lotCoins: [(n, c) => `${n}L のコインが入っていました。手もちは ${c}L です。`, (n, c) => `There was ${n}L inside. You have ${c}L.`, (n, c) => `${n}L waren drin. Du hast ${c}L.`],
  oneMore: [(f) => `もう1回(${f}L)`, (f) => `Again (${f}L)`, (f) => `Nochmal (${f}L)`],
  lotHow: [(n) => `好きな扉を1枚ひらきます。中身はコインか、限定グッズ(のこり${n}種類)。`, (n) => `Open any door. Inside are coins or a limited item (${n} left to find).`, (n) => `Öffne ein Türchen. Drin sind Münzen oder ein Sammlerstück (noch ${n} zu finden).`],
  lotAll: ['限定グッズは全部そろいました。中身はコインです。', 'You have every limited item. The doors hold coins.', 'Du hast alle Sammlerstücke. In den Türchen sind Münzen.'],

  // 掲示板・ツリーの飾り
  back: ['もどる', 'Back', 'Zurück'],
  boardTitle: ['いま市場にいるペンギン', 'Penguins at the market', 'Pinguine auf dem Markt'],
  boardSub: [(n) => `あつめたグッズ(ぜんぶで${n}種類)`, (n) => `Goods collected (out of ${n})`, (n) => `Gesammelte Schätze (von ${n})`],
  treeTip: ['飾りをタップするか、矢印でメッセージをめくる', 'Tap an ornament, or use the arrows to read messages', 'Tippe auf ein Schmuckstück oder blättere mit den Pfeilen'],
  treeEmpty: ['まだ飾りがありません。最初の1つをどうぞ。', 'Nothing here yet. Hang the first ornament!', 'Noch ist der Baum leer. Häng das erste Stück auf!'],
  prev: ['前の飾り', 'Previous ornament', 'Voriges Schmuckstück'],
  next: ['次の飾り', 'Next ornament', 'Nächstes Schmuckstück'],
  cardsAll: [(n, m) => (m ? `メッセージ ${m}` : `飾り ${n}`), (n, m) => (m ? s1(m, 'message', 'messages') : s1(n, 'ornament', 'ornaments')), (n, m) => (m ? s1(m, 'Nachricht', 'Nachrichten') : `${n} am Baum`)],
  hang: ['飾る', 'Decorate', 'Schmücken'],
  gaze: ['ながめる', 'Just watch', 'Betrachten'],
  hangTitle: ['なにを飾る?', 'What will you hang?', 'Was hängst du auf?'],
  hangText: ['メッセージ(書かなくてもよい)', 'Message (optional)', 'Nachricht (wenn du magst)'],
  hangHolder: ['メリークリスマス!', 'Merry Christmas!', 'Frohe Weihnachten!'],
  hangColor: ['灯りの色', 'Light colour', 'Lichtfarbe'],
  hangInfo: [(m, n) => `1人${m}個まで(いま${n}個)。メッセージは全員が読めます。退出すると、飾りは手もとに戻ります。`, (m, n) => `Up to ${m} each (you have ${n}). Everyone can read messages. Your ornaments return to you when you leave.`, (m, n) => `Höchstens ${m} pro Person (du hast ${n}). Alle können Nachrichten lesen. Wenn du gehst, bekommst du alles zurück.`],
  toPlace: ['場所をえらぶ', 'Choose a place', 'Platz aussuchen'],
  placeTouch: ['指でなぞって動かすと、光の輪のところに飾れます。', 'Drag to move around. It will hang where the ring is.', 'Zieh mit dem Finger. Der Ring zeigt den Platz.'],
  placePc: ['ドラッグか矢印キーで動かすと、光の輪のところに飾れます。', 'Drag or use the arrow keys. It will hang where the ring is.', 'Zieh oder nimm die Pfeiltasten. Der Ring zeigt den Platz.'],
  placeHere: ['ここに飾る', 'Hang it here', 'Hier aufhängen'],
  hungMax: [(n) => `飾れるのは1人${n}個まで`, (n) => `Up to ${n} ornaments each`, (n) => `Höchstens ${n} pro Person`],
  hungMaxText: ['自分の飾りをタップして「はずす」と、手もとに戻って、また飾れます。', 'Tap one of your own and take it down. It returns to your bag, ready to hang again.', 'Tippe auf eins deiner Stücke und nimm es ab. Es kommt zurück in deine Tasche.'],
  hungNone: ['手もとに雑貨がありません', 'Nothing to hang yet', 'Du hast noch keinen Schmuck'],
  hungNoneText: ['お店で買うか、腕だめしや運だめしの景品、サンタのプレゼントを手に入れると飾れます。', "Buy some at the stalls, win prizes, or pick up Santa's presents.", 'Kauf welchen an den Ständen, gewinn ihn oder sammle Geschenke vom Weihnachtsmann.'],
  move: ['動かす', 'Move', 'Verschieben'],
  from: [(n) => `${n} より`, (n) => `From ${n}`, (n) => `Von ${n}`],
  hungBy: [(n) => `${n}の飾り`, (n) => `Hung by ${n}`, (n) => `Von ${n}`],
  remove: ['はずす', 'Take down', 'Abnehmen'],
  removeFail: ['はずせませんでした', "Couldn't take it down", 'Das Abnehmen hat nicht geklappt'],
  retry: ['通信を確かめて、もう一度押してください。', 'Check your connection and try again.', 'Prüf deine Verbindung und versuch es noch einmal.'],
  ngWait: [(m) => `メッセージはあと${m}分書けません。`, (m) => `You can write messages again in ${m} min.`, (m) => `Du kannst in ${m} Min. wieder Nachrichten schreiben.`],
  ngStop: ['使えない言葉が3回続いたので、10分間メッセージを書けません。', "That's three blocked messages, so you can't write for 10 minutes.", 'Das waren drei gesperrte Nachrichten. Du kannst 10 Minuten lang nichts schreiben.'],
  ngWord: ['使えない言葉が入っています。書きなおしてください。', "Your message has a word that isn't allowed. Please change it.", 'Deine Nachricht enthält ein gesperrtes Wort. Bitte ändere sie.'],
  ok: ['わかった', 'Got it', 'Alles klar'],
  charsLeft: [(n) => `あと${n}文字`, (n) => `${n} characters left`, (n) => `Noch ${n} Zeichen`],
  hangFail: ['飾れませんでした', "Couldn't hang it", 'Das Aufhängen hat nicht geklappt'],

  // 交換
  trade: ['交換する', 'Trade', 'Tauschen'],
  tradeWith: [(n) => `${n}と交換`, (n) => `Trade with ${n}`, (n) => `Tausch mit ${n}`],
  tradeWait: [(n) => `${n}の返事を待っています…`, (n) => `Waiting for ${n} to answer…`, (n) => `Warte auf Antwort von ${n} …`],
  tradeAskFail: ['さそえませんでした。通信を確かめて、もう一度どうぞ。', "Couldn't send the invitation. Check your connection and try again.", 'Die Einladung kam nicht an. Prüf deine Verbindung und versuch es noch einmal.'],
  tradeNoAnswer: [(n) => `${n}からの返事がありませんでした。`, (n) => `${n} didn't answer.`, (n) => `${n} hat nicht geantwortet.`],
  tradeInvite: ['交換のおさそい', 'An invitation to trade', 'Einladung zum Tauschen'],
  tradeInviteText: [(n) => `${n}が、グッズを1つずつ交換したいそうです。`, (n) => `${n} would like to trade, one item each.`, (n) => `${n} möchte mit dir tauschen, eins gegen eins.`],
  tradeOpenFail: ['交換を始められませんでした。', "Couldn't start the trade.", 'Der Tausch konnte nicht beginnen.'],
  accept: ['応じる', 'Accept', 'Annehmen'],
  decline: ['ことわる', 'Decline', 'Ablehnen'],
  tradeQuit: [(n) => `${n}が交換をやめました。`, (n) => `${n} stopped the trade.`, (n) => `${n} hat den Tausch abgebrochen.`],
  tradeDeclined: [(n) => `${n}にことわられました。`, (n) => `${n} declined.`, (n) => `${n} hat abgelehnt.`],
  tradeWithdrawn: [(n) => `${n}がおさそいを取り消しました。`, (n) => `${n} withdrew the invitation.`, (n) => `${n} hat die Einladung zurückgezogen.`],
  tradeBusy: [(n) => `${n}はいま手がはなせないようです。`, (n) => `${n} is busy right now.`, (n) => `${n} ist gerade beschäftigt.`],
  sendFail: ['送れませんでした。もう一度押してください。', "That didn't go through. Please try again.", 'Das hat nicht geklappt. Bitte versuch es noch einmal.'],
  choosing: ['えらんでいます', 'Choosing…', 'Wählt noch …'],
  give: ['わたす', 'You give', 'Du gibst'],
  get: ['もらう', 'You get', 'Du bekommst'],
  tradePick: ['お互いに1つずつ選びます。', 'Each of you picks one item.', 'Jeder sucht ein Stück aus.'],
  tradeConfirming: [(n) => `${n}の確認を待っています…`, (n) => `Waiting for ${n} to confirm…`, (n) => `Warte auf die Zusage von ${n} …`],
  tradeOther: [(n) => `${n}はOKしました。`, (n) => `${n} said OK.`, (n) => `${n} ist einverstanden.`],
  tradeReady: ['よければ下のボタンを押してください。', "If you're happy with it, press the button below.", 'Wenn es für dich passt, drück unten auf den Knopf.'],
  tradeDo: ['この2つを交換する', 'Trade these two', 'Diese beiden tauschen'],
  offer: [(n) => `${n}を出す`, (n) => `Offer: ${n}`, (n) => `Anbieten: ${n}`],
  tradeNone: ['出せるグッズがありません。お店で買った物や、景品で当てた物を出せます。ツリーに飾っている物は、はずすと出せます。', 'You have nothing to offer. You can trade things you bought or won. Take ornaments down from the tree to trade them.', 'Du hast nichts zum Tauschen. Anbieten kannst du Gekauftes und Gewonnenes. Baumschmuck musst du vorher abnehmen.'],
  tradeRule: ['交換でもらったグッズは、次の交換には出せません。わたしても、グッズ帳の記録は残ります。', "Items you got in a trade can't be traded on. Anything you give away stays in your album.", 'Eingetauschtes kannst du nicht weitertauschen. Was du weggibst, bleibt in deinem Album vermerkt.'],

  // 主催者
  adReg: ['主催者の登録', 'Register as host', 'Als Veranstalter eintragen'],
  adId: ['あなたのID', 'Your ID', 'Deine ID'],
  adCopied: ['コピーしました', 'Copied', 'Kopiert'],
  adCopy: ['IDをコピー', 'Copy ID', 'ID kopieren'],
  adWhere: ['Firebase コンソールの Realtime Database で、次のように登録してください。', 'Add it in Realtime Database in the Firebase console, like this.', 'Trag sie in der Firebase-Konsole in der Realtime Database so ein.'],
  adRt: ['「データ」タブの admins の下に、キー=このID、値=true', 'Data tab: under admins, key = this ID, value = true', 'Tab „Daten“: unter admins, Schlüssel = diese ID, Wert = true'],
  adIdNote: ['IDはこのブラウザ専用です。閲覧データを消すと変わります。', 'The ID belongs to this browser. Clearing its site data changes it.', 'Die ID gilt nur für diesen Browser. Wenn du die Websitedaten löschst, ändert sie sich.'],
  adLoading: ['読みこんでいます…', 'Loading…', 'Wird geladen …'],
  adFail: ['できませんでした', "That didn't work", 'Das hat nicht geklappt'],
  adFailText: ['Realtime Database に、管理者として登録されているか確かめてください。', "Check that you're registered under admins in Realtime Database.", 'Prüf, ob du in der Realtime Database unter admins eingetragen bist.'],
  adBanAsk: [(n) => `「${n}」をBANします。すぐに退出になり、ツリーの飾りも消えます。あとから解除できます。`, (n) => `Ban "${n}"? They leave right away and their ornaments vanish. You can undo the ban later.`, (n) => `„${n}“ sperren? Die Person verlässt sofort den Markt und ihr Baumschmuck verschwindet. Die Sperre lässt sich wieder aufheben.`],
  adBanned: ['BANしました', 'Banned', 'Gesperrt'],
  adBanDo: ['BANする', 'Ban', 'Sperren'],
  adLoadFail: ['読みこめませんでした。通信を確かめてください。', "Couldn't load. Check your connection.", 'Laden fehlgeschlagen. Prüf deine Verbindung.'],
  adNg: [(n) => `NGワード ${n}回`, (n) => `Blocked words: ${n}`, (n) => `Gesperrte Wörter: ${n}`],
  adNoNg: ['NGワードなし', 'No blocked words', 'Keine gesperrten Wörter'],
  adHere: ['いま市場にいる人', 'At the market now', 'Gerade auf dem Markt'],
  adNobody: ['ほかの人はいません。', 'Nobody else is here.', 'Sonst ist niemand da.'],
  adStopped: ['NGワードで止められた人', 'Stopped by blocked words', 'Durch gesperrte Wörter aufgefallen'],
  adLeft: ['退出ずみ', 'left', 'gegangen'],
  adBans: ['BANした人', 'Banned', 'Gesperrt'],
  adUnbanned: ['解除しました', 'Ban lifted', 'Sperre aufgehoben'],
  adUnban: ['解除', 'Lift ban', 'Aufheben'],
  adNone: ['いません。', 'Nobody.', 'Niemand.'],
  adCardTip: ['飾りを1つだけ消すときは、ツリーでその飾りをタップして「はずす」を押します。', 'To remove a single ornament, tap it on the tree and press "Take down".', 'Um nur ein Schmuckstück zu entfernen, tippe es am Baum an und drück „Abnehmen“.'],
};
