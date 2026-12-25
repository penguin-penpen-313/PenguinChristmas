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
export const dayOf = (ms) => new Date(ms).toLocaleDateString(lang, { month: 'long', day: 'numeric' });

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
  namePlaceholder: ['10文字まで', 'Up to 10 characters', 'Bis zu 10 Zeichen'],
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
  helloText: [(n) => `${n}種類のグッズを全部あつめよう。まずは射的か輪投げでコイン(L)をかせぐのがおすすめ。`, (n) => `Collect all ${n} goods. Start by earning coins (L) at the shooting gallery or the ring toss.`, (n) => `Sammle alle ${n} Schätze. Am besten verdienst du dir zuerst Münzen (L) an der Schießbude oder beim Ringwurf.`],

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
  leaveText: ['グッズとコインはこの端末に残り、次は同じペンギンで続きから遊べます。', 'Your goods and coins stay on this device. Next time you can carry on with the same penguin.', 'Deine Schätze und Münzen bleiben auf diesem Gerät. Beim nächsten Mal geht es mit demselben Pinguin weiter.'],
  stay: ['まだ遊ぶ', 'Keep playing', 'Weiterspielen'],
  close: ['とじる', 'Close', 'Schließen'],

  // 乾杯・協力目標
  cheersAsk: ['となりで飲みものを手に取りました', 'Someone next to you picked up a drink', 'Neben dir hat jemand ein Getränk genommen'],
  cheersWith: [(d) => `${d}で乾杯できます`, (d) => `Raise yours: ${d}`, (d) => `Stoß mit an: ${d}`],
  cheers: ['乾杯', 'Cheers', 'Anstoßen'],
  teamBoard: [(n, k) => `みんなで集めたグッズ ${n}・つぎの灯りまで ${k}`, (n, k) => `Collected together: ${n} · ${k} to the next lights`, (n, k) => `Gemeinsam gesammelt: ${n} · noch ${k} bis zu den nächsten Lichtern`],
  teamBoardAll: [(n) => `みんなで集めたグッズ ${n}・ツリーの灯りがすべてともりました`, (n) => `Collected together: ${n} · every light on the tree is lit`, (n) => `Gemeinsam gesammelt: ${n} · alle Lichter am Baum leuchten`],
  teamHit: [(n) => `みんなで${n}個たっせい!`, (n) => `${n} goods collected together!`, (n) => `Gemeinsam ${n} Schätze gesammelt!`],
  teamMore: ['ツリーの灯りがふえました。', 'More lights are shining on the tree.', 'Am Baum leuchten jetzt mehr Lichter.'],
  teamAll: ['ツリーの灯りがすべてともりました。', 'Every light on the tree is lit.', 'Alle Lichter am Baum leuchten.'],
  goalTitle: [(n) => `みんなで集めたグッズ ${n}`, (n) => `Collected together: ${n}`, (n) => `Gemeinsam gesammelt: ${n}`],
  goalNext: [(k) => `あと${k}個で、つぎの灯りがともる。カードがふえるほど、ツリー全体も明るくなる。`, (k) => `${k} more to light the next lights. Every card makes the whole tree brighter.`, (k) => `Noch ${k} bis zu den nächsten Lichtern. Mit jeder Karte strahlt der ganze Baum heller.`],
  goalDone: ['灯りはすべてともりました。カードがふえるほど、ツリー全体も明るくなる。', 'Every light is lit. Every card makes the whole tree brighter.', 'Alle Lichter leuchten. Mit jeder Karte strahlt der ganze Baum heller.'],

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
  noneBuy: ['いまは手もとにありません。また買えます。', "You don't have one right now. You can buy another.", 'Gerade hast du keins davon. Du kannst es wieder kaufen.'],
  notYet: [(n) => `まだ持っていない: ${n}`, (n) => `Not collected yet: ${n}`, (n) => `Noch nicht gesammelt: ${n}`],

  // お店
  boardName: ['掲示板', 'Notice board', 'Anschlagtafel'],
  look: ['見る', 'Look', 'Ansehen'],
  tree: ['ツリー', 'Christmas tree', 'Weihnachtsbaum'],
  lookTree: ['見る・飾る', 'Look & decorate', 'Zum Baum'],
  play: ['遊ぶ', 'Play', 'Spielen'],
  shop: ['お店を見る', 'See the shop', 'Zum Stand'],
  youHave: [(c) => `手もちは ${c}L です。`, (c) => `You have ${c}L.`, (c) => `Du hast ${c}L.`],
  gotNote: [(n) => `獲得ずみ。${n}`, (n) => `Collected. ${n}`, (n) => `Gesammelt. ${n}`],
  owned: ['もっている', 'Owned', 'Hast du'],
  short: [(p, k) => `${p}L(あと${k})`, (p, k) => `${p}L (${k} short)`, (p, k) => `${p}L (${k} fehlen)`],
  buy: [(p) => `${p}Lで買う`, (p) => `Buy for ${p}L`, (p) => `Für ${p}L`],
  howShoot: [(s) => `コルク銃で、動く的を${s}秒でねらいます。小さくて速い的ほど高得点です。`, (s) => `Hit the moving targets with a cork gun. You have ${s} seconds. Small, fast targets are worth more.`, (s) => `Triff mit dem Korkengewehr die wandernden Ziele. Du hast ${s} Sekunden. Kleine, schnelle Ziele bringen mehr.`],
  howRing: [(n) => `輪を${n}本投げます。奥の棒ほど高得点で、まんなか奥の金の棒がいちばん。`, (n) => `Throw ${n} rings. Pegs at the back are worth more, and the golden one in the middle is worth the most.`, (n) => `Wirf ${n} Ringe. Hintere Stäbe bringen mehr, der goldene in der Mitte am meisten.`],
  meterDone: [(p) => `${p}は獲得ずみ。だれかと交換すると、また狙えます`, (p) => `You have the prize: ${p}. Trade it away to win it again`, (p) => `Gewinn schon geholt: ${p}. Nach einem Tausch kannst du ihn wieder gewinnen`],
  meterHits: [(n, p, k) => `通算${n}回で${p}(いま ${k})`, (n, p, k) => `${n} hits in total: ${p} (now ${k})`, (n, p, k) => `${n} Treffer insgesamt: ${p} (jetzt ${k})`],
  meterRings: [(n, p, k) => `通算${n}本で${p}(いま ${k})`, (n, p, k) => `${n} rings in total: ${p} (now ${k})`, (n, p, k) => `${n} Ringe insgesamt: ${p} (jetzt ${k})`],
  targets: [['人形', '星', 'ベル'], ['Gingerbread', 'Star', 'Bell'], ['Lebkuchen', 'Stern', 'Glocke']],
  pegs: [['手前', 'まんなか', '奥', '金の棒'], ['Front', 'Middle', 'Back', 'Golden'], ['Vorne', 'Mitte', 'Hinten', 'Gold']],
  hits: [(n) => `${n}回 当たりました`, (n) => s1(n, 'hit', 'hits'), (n) => `${n} Treffer`],
  ringsIn: [(n) => `${n}本 入りました`, (n) => `${s1(n, 'ring', 'rings')} landed`, (n) => `${s1(n, 'Ring', 'Ringe')} getroffen`],
  playFor: [(f) => `${f}Lで遊ぶ`, (f) => `Play for ${f}L`, (f) => `Für ${f}L spielen`],
  again: [(f) => `${f}Lでもう1回`, (f) => `Again for ${f}L`, (f) => `Nochmal für ${f}L`],
  done: ['おわる', 'Done', 'Fertig'],
  poor: [(c) => `手もちは ${c}L。広場に落ちている光るコインを拾いましょう。`, (c) => `You have ${c}L. Pick up the shining coins around the square.`, (c) => `Du hast ${c}L. Sammle die leuchtenden Münzen auf dem Platz.`],

  // ミニゲーム
  shootTouch: ['的をねらってタップ。コルクは少し遅れて届きます。', 'Tap a target to shoot. The cork takes a moment to arrive.', 'Tippe auf ein Ziel. Der Korken braucht einen Moment.'],
  shootPc: ['マウスでねらってクリック。キーボードは WASD か矢印でねらい、スペースで撃ちます。', 'Aim with the mouse and click. Or aim with WASD / arrow keys and shoot with Space.', 'Mit der Maus zielen und klicken. Oder mit WASD / Pfeiltasten zielen und mit der Leertaste schießen.'],
  ringTouch: ['指で光の輪を動かし、棒に重なった瞬間に離します。奥ほど手がふるえます。', "Drag to move the glowing ring and let go when it's over a peg. Your aim is shakier at the back.", 'Zieh den leuchtenden Ring und lass los, wenn er über einem Stab liegt.'],
  ringPc: ['マウスで光の輪を動かし、棒に重なった瞬間にクリック。キーボードは WASD か矢印で動かし、スペースで投げます。', "Move the glowing ring with the mouse and click when it's over a peg. Or use WASD / arrow keys and throw with Space.", 'Beweg den leuchtenden Ring mit der Maus und klick, wenn er über einem Stab liegt. Oder WASD / Pfeiltasten und Leertaste zum Werfen.'],
  shootStatus: [(n, s) => `コルク ${n}・のこり ${s}秒`, (n, s) => `Corks ${n} · ${s}s left`, (n, s) => `Korken ${n} · noch ${s}s`],
  ringStatus: [(n) => `輪 ${n}本`, (n) => `Rings ${n}`, (n) => `Ringe ${n}`],

  // くじ引き
  lotPoor: [(c) => `手もちは ${c}L。光るコインを拾うか、射的と輪投げでかせぎましょう。`, (c) => `You have ${c}L. Pick up shining coins, or earn some at the shooting gallery and ring toss.`, (c) => `Du hast ${c}L. Sammle leuchtende Münzen oder verdien dir welche an Schießbude und Ringwurf.`],
  lotFee: [(f, c) => `1回 ${f}L・手もちは ${c}L`, (f, c) => `${f}L per door · you have ${c}L`, (f, c) => `${f}L pro Türchen · du hast ${c}L`],
  door: [(n) => `${n}日の扉`, (n) => `Door ${n}`, (n) => `Türchen ${n}`],
  lotWin: ['当たり! 限定グッズです。', "You won! It's a limited item.", 'Gewonnen! Ein Sammlerstück.'],
  lotCoins: [(n, c) => `${n}L のコインが入っていました。手もちは ${c}L です。`, (n, c) => `There was ${n}L inside. You have ${c}L.`, (n, c) => `${n}L waren drin. Du hast ${c}L.`],
  oneMore: ['もう1回', 'Again', 'Nochmal'],
  lotHow: [(n) => `好きな扉を1枚ひらきます。中身はコインか、限定グッズ(のこり${n}種類)。`, (n) => `Open any door. Inside are coins or a limited item (${n} left to find).`, (n) => `Öffne ein Türchen. Drin sind Münzen oder ein Sammlerstück (noch ${n} zu finden).`],
  lotAll: ['限定グッズは全部そろいました。中身はコインです。', 'You have every limited item. The doors hold coins.', 'Du hast alle Sammlerstücke. In den Türchen sind Münzen.'],

  // 掲示板・ツリー・カード
  back: ['もどる', 'Back', 'Zurück'],
  boardTitle: ['いま市場にいるペンギン', 'Penguins at the market', 'Pinguine auf dem Markt'],
  boardSub: [(n) => `あつめたグッズ(ぜんぶで${n}種類)`, (n) => `Goods collected (out of ${n})`, (n) => `Gesammelte Schätze (von ${n})`],
  treeTip: ['オーナメントをタップするか、矢印でカードをめくる', 'Tap an ornament, or use the arrows to read the cards', 'Tippe auf einen Anhänger oder blättere mit den Pfeilen'],
  treeEmpty: ['まだ飾りがありません。最初の1枚をどうぞ。', 'No cards yet. Hang the first one!', 'Noch keine Karten. Häng die erste auf!'],
  prev: ['前のカード', 'Previous card', 'Vorige Karte'],
  next: ['次のカード', 'Next card', 'Nächste Karte'],
  cardsAll: [(n) => `カード ${n}枚`, (n) => s1(n, 'card', 'cards'), (n) => s1(n, 'Karte', 'Karten')],
  hang: ['カードを飾る', 'Hang a card', 'Karte aufhängen'],
  from: [(n, d) => `${n} より・${d}`, (n, d) => `From ${n} · ${d}`, (n, d) => `Von ${n} · ${d}`],
  remove: ['はずす', 'Take down', 'Abnehmen'],
  removeFail: ['はずせませんでした', "Couldn't take it down", 'Das Abnehmen hat nicht geklappt'],
  retry: ['通信を確かめて、もう一度押してください。', 'Check your connection and try again.', 'Prüf deine Verbindung und versuch es noch einmal.'],
  ngWait: [(m) => `カードはあと${m}分書けません。`, (m) => `You can write cards again in ${m} min.`, (m) => `Du kannst in ${m} Min. wieder Karten schreiben.`],
  ngStop: ['使えない言葉が3回続いたので、10分間カードを書けません。', "That's three blocked messages, so you can't write cards for 10 minutes.", 'Das waren drei gesperrte Nachrichten. Du kannst 10 Minuten lang keine Karten schreiben.'],
  ngWord: ['使えない言葉が入っています。書きなおしてください。', "Your message has a word that isn't allowed. Please change it.", 'Deine Nachricht enthält ein gesperrtes Wort. Bitte ändere sie.'],
  cardMax: [(n) => `カードは${n}枚まで`, (n) => `Up to ${n} cards`, (n) => `Höchstens ${n} Karten`],
  cardMaxText: ['ツリーで自分のカードをタップして1枚はずすと、また飾れます。', 'Tap one of your own cards on the tree and take it down to hang a new one.', 'Tippe am Baum auf eine deiner Karten und nimm sie ab, dann ist wieder Platz.'],
  ok: ['わかった', 'Got it', 'Alles klar'],
  charsLeft: [(n) => `あと${n}文字`, (n) => `${n} characters left`, (n) => `Noch ${n} Zeichen`],
  cardPlaceholder: ['メリークリスマス!', 'Merry Christmas!', 'Frohe Weihnachten!'],
  hanging: ['飾っています…', 'Hanging it up…', 'Wird aufgehängt …'],
  hangDo: ['ツリーに飾る', 'Hang it on the tree', 'An den Baum hängen'],
  hangFail: ['飾れませんでした', "Couldn't hang the card", 'Das Aufhängen hat nicht geklappt'],
  cardTitle: ['オーナメントカード', 'Ornament card', 'Weihnachtsgruß'],
  cardFrom: [(n) => `${n}からのメッセージ`, (n) => `A message from ${n}`, (n) => `Eine Nachricht von ${n}`],
  shape: ['形', 'Shape', 'Form'],
  shapes: [['まる', '星', 'ハート', 'ベル'], ['Ball', 'Star', 'Heart', 'Bell'], ['Kugel', 'Stern', 'Herz', 'Glocke']],
  color: ['色', 'Colour', 'Farbe'],
  cardInfo: [(m, n) => `入室した全員が読めます。1人${m}枚まで(いま${n}枚)。`, (m, n) => `Everyone at the market can read it. Up to ${m} cards each (you have ${n}).`, (m, n) => `Alle auf dem Markt können sie lesen. Höchstens ${m} Karten pro Person (du hast ${n}).`],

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
  tradeNone: ['出せるグッズがありません。お店で買った物や、景品で当てた物を出せます。', 'You have nothing to offer. You can trade things you bought or won.', 'Du hast nichts zum Tauschen. Anbieten kannst du Gekauftes und Gewonnenes.'],
  tradeRule: ['交換でもらったグッズは、次の交換には出せません。わたしても、グッズ帳の記録は残ります。', "Items you got in a trade can't be traded on. Anything you give away stays in your album.", 'Eingetauschtes kannst du nicht weitertauschen. Was du weggibst, bleibt in deinem Album vermerkt.'],

  // 主催者
  adReg: ['主催者の登録', 'Register as host', 'Als Veranstalter eintragen'],
  adId: ['あなたのID', 'Your ID', 'Deine ID'],
  adCopied: ['コピーしました', 'Copied', 'Kopiert'],
  adCopy: ['IDをコピー', 'Copy ID', 'ID kopieren'],
  adWhere: ['Firebase コンソールで、次の2か所に登録してください。', 'Add it in these two places in the Firebase console.', 'Trag sie in der Firebase-Konsole an diesen zwei Stellen ein.'],
  adRt: ['Realtime Database の「データ」: admins の下に、キー=このID、値=true', 'Realtime Database, Data tab: under admins, key = this ID, value = true', 'Realtime Database, Tab „Daten“: unter admins, Schlüssel = diese ID, Wert = true'],
  adFs: ['Firestore の「データ」: コレクション admins に、ドキュメントID=このID(中身は何でもよい)', 'Firestore, Data tab: in the collection admins, a document with this ID (any content)', 'Firestore, Tab „Daten“: in der Sammlung admins ein Dokument mit dieser ID (Inhalt beliebig)'],
  adIdNote: ['IDはこのブラウザ専用です。閲覧データを消すと変わります。', 'The ID belongs to this browser. Clearing its site data changes it.', 'Die ID gilt nur für diesen Browser. Wenn du die Websitedaten löschst, ändert sie sich.'],
  adLoading: ['読みこんでいます…', 'Loading…', 'Wird geladen …'],
  adFail: ['できませんでした', "That didn't work", 'Das hat nicht geklappt'],
  adFailText: ['Realtime Database と Firestore の両方に、管理者として登録されているか確かめてください。', "Check that you're registered under admins in both Realtime Database and Firestore.", 'Prüf, ob du in Realtime Database und Firestore unter admins eingetragen bist.'],
  adBanAsk: [(n) => `「${n}」をBANします。すぐに退出になり、飾ったカードもはずれます。あとから解除できますが、カードは戻りません。`, (n) => `Ban "${n}"? They leave right away and their cards come down. You can undo the ban later, but the cards won't come back.`, (n) => `„${n}“ sperren? Die Person verlässt sofort den Markt und ihre Karten werden abgenommen. Die Sperre lässt sich aufheben, die Karten kommen aber nicht zurück.`],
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
  adCardTip: ['カードを1枚だけ消すときは、ツリーでそのカードをタップして「はずす」を押します。', 'To remove a single card, tap it on the tree and press "Take down".', 'Um nur eine Karte zu entfernen, tippe sie am Baum an und drück „Abnehmen“.'],
};
