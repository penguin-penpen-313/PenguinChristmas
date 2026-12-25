// 名前とカードに使えない言葉。ここに足すだけで増やせる(ひらがな・カタカナ・全角半角・大文字小文字の違いは自動でそろえる)。
const NG = [
  '死ね', '氏ね', 'タヒね', '殺す', '殺され', 'ころすぞ', 'ぶっころ', 'くたばれ', '消え失せろ',
  'きちがい', '基地外', 'ガイジ', '池沼', 'かたわ', 'ゴミクズ',
  'セックス', 'せっくす', 'ちんこ', 'ちんぽ', 'ちんちん', 'まんこ', 'おまんこ', 'レイプ', '強姦', '売春', '援交', 'フェラ', 'オナニー',
  'fuck', 'shit', 'bitch', 'cunt', 'nigger', 'faggot', 'asshole', 'porn',
];
// ひとことだけで書かれたときに限って止める言葉(「わしね」「シネマ」などを巻きこまないため)
const ALONE = ['しね', 'しねよ', 'ころす', 'きえろ', 'ぶす', 'でぶ'];
// 上の言葉をふくんでいても問題ない言葉
const SAFE = ['ぱちんこ', 'しゃんぱんちんちん', 'かたわら', 'shiitake', 'しゅれっきんぐふぇら', 'ふぇらーり', 'すかんちんこーる'];

const plain = (s) => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const squash = (s) => s.replace(/[\s\p{P}\p{S}ー]/gu, '');
const words = NG.map((w) => squash(plain(w)));

export function hasNg(text) {
  let t = squash(plain(text));
  if (ALONE.includes(t)) return true;
  for (const s of SAFE) t = t.replaceAll(squash(plain(s)), '・');
  return words.some((w) => t.includes(w));
}
