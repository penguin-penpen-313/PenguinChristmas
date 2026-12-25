import { ITEM, ITEMS } from './data.js';
import { closeSheet, h, setBody, sheet, toast } from './ui.js';

// 1対1の交換。コインは使わず、必ずグッズ1つどうし。
// 流れ: さそう(ask) → 応じる(open) → お互いに1つ出す → 両方が「この組み合わせでOK」→ done。
// done になるまで手もちは動かない。途中で通信が切れても、次に入室したときに続きを受け取れる(resume)。
//
// app = { net(), state(), save(), canGive(id), swap(give, get, otherUid), icons, busy() }
export class Trader {
  constructor(app) {
    this.app = app;
    this.now = null;
  }
  get active() {
    return !!this.now;
  }

  async ask(other) {
    if (this.now) return;
    const net = this.app.net();
    const now = (this.now = { side: 'a', name: other.name, uid: other.uid });
    this.#open(now, `${other.name}と交換`, h('p', {}, `${other.name}の返事を待っています…`), h('button', { class: 'btn sub', onclick: closeSheet }, 'やめる'));
    try {
      now.id = await net.openTrade(other);
    } catch (e) {
      console.warn(e);
      return this.#finish('さそえませんでした。通信を確かめて、もう一度どうぞ。');
    }
    if (this.now !== now) return this.#cancelRemote(now);
    now.timer = setTimeout(() => this.now === now && !now.opened && this.#finish(`${other.name}からの返事がありませんでした。`, true), 30_000);
    this.#watch(now);
  }

  // だれかの ask が自分あてに届いた
  invited(p) {
    const id = p.ask.t;
    const net = this.app.net();
    if (this.now || this.app.busy()) {
      net.setTrade(id, { st: 'busy' }).catch(() => {});
      return;
    }
    const now = (this.now = { id, side: 'b', name: p.name, uid: p.uid });
    this.#open(now, '交換のおさそい', h('p', {}, `${p.name}が、グッズを1つずつ交換したいそうです。`),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => net.joinTrade(id).catch(() => this.#finish('交換を始められませんでした。')) }, '応じる'), h('button', { class: 'btn sub', onclick: closeSheet }, 'ことわる')));
    this.#watch(now);
  }

  #open(now, title, ...body) {
    now.box = sheet({ title, sub: 'Tauschen', onclose: () => this.now === now && this.#finish(null, true) }, ...body);
  }
  #watch(now) {
    now.off = this.app.net().watchTrade(now.id, (d) => this.now === now && this.#changed(now, d));
  }
  #cancelRemote(now) {
    const net = this.app.net();
    net.setTrade(now.id, { st: 'no' }).then(() => net.dropTrade(now.id)).catch(() => {});
  }
  // 片づけ。tell=true なら相手にも取りやめを伝える
  #finish(message, tell) {
    const now = this.now;
    if (!now) return;
    this.now = null;
    clearTimeout(now.timer);
    now.off?.();
    if (tell && now.id) this.#cancelRemote(now);
    if (now.side === 'a') this.app.net().push({ ask: null });
    const s = this.app.state();
    if (s?.trade?.id === now.id) {
      s.trade = null;
      this.app.save();
    }
    closeSheet();
    if (message) toast({ title: message });
  }

  #changed(now, d) {
    if (!d || d.st === 'no') return this.#finish(now.opened ? `${now.name}が交換をやめました。` : now.side === 'a' ? `${now.name}にことわられました。` : `${now.name}がおさそいを取り消しました。`);
    if (d.st === 'busy') {
      this.app.net().dropTrade(now.id);
      return this.#finish(`${now.name}はいま手がはなせないようです。`);
    }
    now.data = d;
    const [mine, theirs] = now.side === 'a' ? [d.pa || {}, d.pb || {}] : [d.pb || {}, d.pa || {}];
    if (d.st === 'done') {
      const { id, uid } = now;
      clearTimeout(now.timer);
      now.off?.();
      this.now = null;
      closeSheet();
      if (now.side === 'a') this.app.net().push({ ask: null });
      this.#settle(id, now.side, mine.o, theirs.o, uid);
      return;
    }
    if (d.st !== 'open') return;
    now.opened = true;
    const pair = d.pa?.o && d.pb?.o ? `${d.pa.o}|${d.pb.o}` : null;
    if (pair && d.pa.ok === pair && d.pb.ok === pair) {
      // 成立の記録はさそった側が書く。向こうが書けないときのために、少し待ってこちらも書く
      setTimeout(() => this.now === now && this.app.net().setTrade(now.id, { st: 'done' }).catch(() => {}), now.side === 'a' ? 0 : 1500);
    }
    this.#draw(now, mine, theirs, pair);
  }

  #draw(now, mine, theirs, pair) {
    const { icons, canGive } = this.app;
    const me = now.side === 'a' ? 'pa' : 'pb';
    const net = this.app.net();
    const fail = () => toast({ title: '送れませんでした。もう一度押してください。' });
    const slot = (label, id) => h('div', { class: `offer ${id ? '' : 'none'}` }, h('small', {}, label), ITEM[id] ? h('img', { src: icons[id], alt: '' }) : h('span', { class: 'blank' }, '?'), h('b', {}, ITEM[id]?.ja || 'えらんでいます'));
    const list = ITEMS.filter((i) => canGive(i.id) > 0);
    const ready = pair && mine.ok === pair;
    setBody(now.box,
      h('div', { class: 'offers' }, slot('わたす', mine.o), h('span', { class: 'swap', 'aria-hidden': 'true' }, '⇄'), slot('もらう', theirs.o)),
      h('p', { class: 'center', role: 'status' }, !pair ? 'お互いに1つずつ選びます。' : ready ? `${now.name}の確認を待っています…` : theirs.ok === pair ? `${now.name}はOKしました。` : 'よければ下のボタンを押してください。'),
      h('button', { class: 'btn', disabled: !pair || ready, onclick: () => {
        // 途中で切れても受け取れるように、OKした時点で控えを残す
        this.app.state().trade = { id: now.id, side: now.side };
        this.app.save();
        net.setTrade(now.id, { [`${me}/ok`]: pair }).catch(fail);
      } }, 'この2つを交換する'),
      list.length
        ? h('div', { class: 'book' }, list.map((x) => h('button', { class: `cell ${x.id === mine.o ? 'sel' : ''}`, 'aria-label': `${x.ja}を出す`, onclick: () => x.id !== mine.o && net.setTrade(now.id, { [`${me}/o`]: x.id }).catch(fail) }, h('img', { src: icons[x.id], alt: '' }), canGive(x.id) > 1 && h('i', {}, `×${canGive(x.id)}`))))
        : h('p', {}, '出せるグッズがありません。お店で買った物や、景品で当てた物を出せます。'),
      h('p', { class: 'hint' }, '交換でもらったグッズは、次の交換には出せません。わたしても、グッズ帳の記録は残ります。'));
  }

  #settle(id, side, give, get, uid) {
    const s = this.app.state();
    const net = this.app.net();
    if (s.trade?.id !== id) return; // 受け取りずみ
    s.trade = null;
    if (ITEM[give] && ITEM[get]) this.app.swap(give, get, uid);
    this.app.save();
    const me = side === 'a' ? 'pa' : 'pb';
    net.setTrade(id, { [`${me}/got`]: true })
      .then(() => net.getTrade(id))
      .then((d) => d?.pa?.got && d?.pb?.got && net.dropTrade(id))
      .catch(() => {});
  }

  // OKしたあとに切断された交換の続き。入室したときに呼ぶ
  async resume() {
    const s = this.app.state();
    if (!s?.trade) return;
    const { id, side } = s.trade;
    try {
      const d = await this.app.net().getTrade(id);
      if (this.now || s.trade?.id !== id) return;
      const [mine, theirs] = side === 'a' ? [d?.pa, d?.pb] : [d?.pb, d?.pa];
      if (d?.st === 'done' && !mine?.got) this.#settle(id, side, mine.o, theirs.o, null);
      else {
        s.trade = null;
        this.app.save();
      }
    } catch (e) {
      console.warn('交換の続きを確かめられませんでした', e);
    }
  }
  stop() {
    if (this.now) this.#finish(null, true);
  }
}
