// 腕だめしで「いまねらっている指」を1本だけえらぶ。
// iPad などでは、画面をささえる手や、もう1本の指が画面にふれたままになりやすい。
// 全部の指をそのまま渡すと、ねらいがそちらへ引っぱられてしまう。
//   ・じっとしている指があっても、新しくふれた指に持ちかえる
//   ・ねらっている最中(少し前まで動いていた)に手がふれても、持ちかえない
//   ・持ちかえたあとで、前の指のほうが大きく動いたら、そちらが本物
const STILL = 450; // これだけ(ミリ秒)動かなければ、置いてあるだけの指とみなす
const JITTER = 12; // ふれているだけでも動いてしまう幅(ピクセル)
const REAL = 26; // ほかの指がこれより大きく動いたら、そちらに持ちかえる

export class Hand {
  constructor() {
    this.fingers = new Map(); // id → { x, y:さいごに落ちついた場所, at:さいごに動いた時刻 }
    this.id = null;
  }
  #idle(now) {
    const f = this.fingers.get(this.id);
    return !f || now - f.at > STILL;
  }
  // 戻り値: 'start'=この指でねらう 'swap'=前の指をやめてこの指に null=使わない
  down(e, now = performance.now()) {
    if (e.isPrimary) {
      // ほかに指はない。離した合図が届かなかった指が残っていたら、忘れる
      this.fingers.clear();
      this.id = null;
    }
    const free = this.id === null;
    const take = free || this.#idle(now);
    this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, at: now });
    if (!take) return null;
    this.id = e.pointerId;
    return free ? 'start' : 'swap';
  }
  // 'move'=ねらいを動かす 'swap'=この指に持ちかえる null=使わない
  move(e, now = performance.now()) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return null;
    const d = Math.hypot(e.clientX - f.x, e.clientY - f.y);
    const mine = e.pointerId === this.id;
    if (mine && d > JITTER) Object.assign(f, { x: e.clientX, y: e.clientY, at: now });
    if (mine) return 'move';
    if (this.id === null || d < REAL || !this.#idle(now)) return null;
    Object.assign(f, { x: e.clientX, y: e.clientY, at: now });
    this.id = e.pointerId;
    return 'swap';
  }
  // この指でねらっていたなら true
  up(e) {
    this.fingers.delete(e.pointerId);
    if (e.pointerId !== this.id) return false;
    this.id = null;
    return true;
  }
}
