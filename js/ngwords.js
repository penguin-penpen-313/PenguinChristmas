// 名前とカードに使えない言葉。ここに足すだけで増やせる(ひらがな・カタカナ・全角半角・大文字小文字の違いは自動でそろえる)。
// 日本語: 空白や記号をはさんでも見つける
const NG = [
  '死ね', '氏ね', 'タヒね', '殺す', '殺され', 'ころすぞ', 'ぶっころ', 'くたばれ', '消え失せろ',
  'きちがい', '基地外', 'ガイジ', '池沼', 'かたわ', 'ゴミクズ',
  'セックス', 'せっくす', 'ちんこ', 'ちんぽ', 'ちんちん', 'まんこ', 'おまんこ', 'レイプ', '強姦', '売春', '援交', 'フェラ', 'オナニー',
];
// ひとことだけで書かれたときに限って止める言葉(「わしね」「シネマ」などを巻きこまないため)
const ALONE = ['しね', 'しねよ', 'ころす', 'きえろ', 'ぶす', 'でぶ'];
// 上の言葉をふくんでいても問題ない言葉
const SAFE = ['ぱちんこ', 'しゃんぱんちんちん', 'かたわら', 'しゅれっきんぐふぇら', 'ふぇらーり', 'すかんちんこーる'];
// 英語・ドイツ語: 単語の頭から見る。「I wish it」の中の shit のように、語をまたいだ偶然の一致は止めない
const WORDS = [
  'fuck', 'motherfuck', 'shit', 'bullshit', 'bitch', 'cunt', 'nigger', 'nigga', 'faggot', 'asshole', 'porn', 'whore', 'slut', 'rapist', 'kill yourself',
  'arschloch', 'fick', 'fotze', 'hure', 'nutte', 'wichser', 'schlampe', 'missgeburt', 'schwuchtel', 'hitler', 'sieg heil', 'bring dich um',
];
const SAFE_WORDS = /shiitake|shitake/g;

const plain = (s) => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const squash = (s) => s.replace(/[\s\p{P}\p{S}ー]/gu, '');
const words = NG.map((w) => squash(plain(w)));
const latin = new RegExp(`(^|[^\\p{Script=Latin}])(${WORDS.map((w) => w.replaceAll(' ', '\\s+')).join('|')})`, 'u');
// 「f u c k」「f.u.c.k」のように1文字ずつ離した書き方をくっつける
const joined = (s) => s.replace(/(^|[^\p{Script=Latin}])(\p{Script=Latin}(?:[\s\p{P}\p{S}]+\p{Script=Latin}(?!\p{Script=Latin})){2,})/gu, (_, a, b) => a + squash(b));

export function hasNg(text) {
  const p = plain(text);
  const w = p.replace(SAFE_WORDS, ' ');
  if (latin.test(w) || latin.test(joined(w))) return true;
  let t = squash(p);
  if (ALONE.includes(t)) return true;
  for (const s of SAFE) t = t.replaceAll(squash(plain(s)), '・');
  return words.some((x) => t.includes(x));
}
