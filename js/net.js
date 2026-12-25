import { ROOM, firebaseConfig } from './config.js';
import { MAX_PLAYERS } from './data.js';

// 通信はこのファイルに閉じ込めてある。
//   Realtime Database … 入室・位置・しぐさ・交換・みんなの合計・BAN(通信量で数えるので、こまめな更新に向く)
//   Firestore         … オーナメントカード(ずっと残すもの)
// 位置は毎フレーム送らず、歩いた道すじを0.45秒ぶんずつまとめて送り、受け手がその道すじを再生する。

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const BEAT = 60_000; // 生存報告の間隔
const GONE = 150_000; // これだけ音沙汰がなければ退出したとみなす(ルール側は120秒)
export const MAX_CARDS = 3;
export const STEP = 0.15; // 道すじの1点あたりの秒数
export const SEND = 0.45; // 道すじを送る間隔(秒)

export async function connect() {
  const emu = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('emu');
  if (!firebaseConfig && !emu) return new SoloNet();
  const cfg = emu ? { projectId: 'demo-penguin', apiKey: 'demo', databaseURL: 'http://127.0.0.1:9000?ns=demo-penguin-default-rtdb' } : firebaseConfig;
  if (!cfg.databaseURL) throw new Error('js/config.js に databaseURL がありません(Realtime Database の URL)');
  const [app, auth, rt, fs] = await Promise.all(['app', 'auth', 'database', 'firestore'].map((m) => import(`${SDK}firebase-${m}.js`)));
  const a = app.initializeApp(cfg);
  const au = auth.getAuth(a);
  const db = rt.getDatabase(a);
  const store = fs.getFirestore(a);
  if (emu) {
    auth.connectAuthEmulator(au, 'http://127.0.0.1:9099', { disableWarnings: true });
    rt.connectDatabaseEmulator(db, '127.0.0.1', 9000);
    fs.connectFirestoreEmulator(store, '127.0.0.1', 8080);
  }
  const cred = await auth.signInAnonymously(au);
  return new FireNet({ rt, fs, db, store, uid: cred.user.uid });
}

class Base {
  onEnter = () => {};
  onChange = () => {};
  onExit = () => {};
  onOrnaments = () => {};
  onGoods = () => {};
  onOnline = () => {};
  onAdmin = () => {};
  onLost = () => {};
  others = new Map();
  cards = [];
  admin = false;
}

// Firebase 未設定のとき。ひとりで全部遊べて、オーナメントはこの端末に残る。
class SoloNet extends Base {
  mode = 'solo';
  uid = 'me';
  #key = 'penguin-market-ornaments';
  #goods = +localStorage.getItem('penguin-market-goods') || 0;
  start() {
    this.cards = JSON.parse(localStorage.getItem(this.#key) || '[]');
    this.onOrnaments(this.cards);
    this.onGoods(this.#goods);
  }
  async join() {}
  push() {}
  walk() {}
  flag() {}
  async leave() {}
  addGoods() {
    localStorage.setItem('penguin-market-goods', ++this.#goods);
    this.onGoods(this.#goods);
  }
  async addOrnament(card) {
    this.cards = [{ ...card, id: `me_${Date.now()}`, uid: 'me', at: Date.now() }, ...this.cards];
    this.#save();
  }
  async removeOrnament(id) {
    this.cards = this.cards.filter((c) => c.id !== id);
    this.#save();
  }
  #save() {
    localStorage.setItem(this.#key, JSON.stringify(this.cards));
    this.onOrnaments(this.cards);
  }
}

const denied = (e) => /permission.?denied/i.test(`${e?.code} ${e?.message}`);

class FireNet extends Base {
  mode = 'online';
  constructor({ rt, fs, db, store, uid }) {
    super();
    Object.assign(this, { rt, fs, db, store, uid });
    this.sid = Math.random().toString(36).slice(2, 10);
    this.ornaments = fs.collection(store, 'rooms', ROOM, 'ornaments');
    this.pending = null;
    this.lastWrite = 0;
    this.seq = 0;
    this.offset = 0;
    this.online = false;
    this.rejoins = [];
  }
  #ref(path) {
    return this.rt.ref(this.db, path);
  }
  #room(path) {
    return this.#ref(`rooms/${ROOM}/${path}`);
  }
  #now() {
    return Date.now() + this.offset;
  }

  // 入室前からつながっているもの(ツリーの明るさ・カード・自分の権限)
  start() {
    const { rt, fs, uid } = this;
    rt.onValue(this.#ref('.info/serverTimeOffset'), (s) => (this.offset = s.val() || 0));
    rt.onValue(this.#ref('.info/connected'), (s) => {
      this.online = s.val() === true;
      this.onOnline(this.online);
    });
    rt.onValue(this.#room('goods'), (s) => this.onGoods(s.val() || 0));
    rt.onValue(this.#ref(`admins/${uid}`), (s) => {
      this.admin = s.val() === true;
      this.onAdmin(this.admin);
    });
    this.checked = new Promise((ok) => {
      rt.onValue(this.#ref(`bans/${uid}`), (s) => {
        this.banned = s.exists();
        ok();
        if (this.banned && this.slot) {
          this.#detach();
          this.onLost(new Error('banned'));
        }
      }, ok);
    });
    fs.onSnapshot(fs.query(this.ornaments, fs.orderBy('at', 'desc'), fs.limit(120)), (snap) => {
      this.cards = snap.docs.map((d) => {
        const c = d.data({ serverTimestamps: 'estimate' });
        return { ...c, id: d.id, at: c.at?.toMillis() ?? Date.now() };
      });
      this.onOrnaments(this.cards);
    }, (e) => console.warn('カードを読めませんでした', e));
  }

  // 席は s00〜s19 の20個。空席を取れなければ満員。
  async join(me) {
    await this.checked;
    if (this.banned) throw Object.assign(new Error('banned'), { banned: true });
    this.me = me;
    const taken = (await this.rt.get(this.#room('players'))).val() || {};
    const rank = (id) => {
      const d = taken[id];
      if (!d) return 1;
      if (d.uid === this.uid) return 0;
      return this.#now() - d.seen > GONE ? 2 : 9;
    };
    const slots = Array.from({ length: MAX_PLAYERS }, (_, i) => `s${String(i).padStart(2, '0')}`)
      .map((id) => [rank(id), Math.random(), id])
      .filter((s) => s[0] < 9)
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let last = null;
    for (const [, , id] of slots) {
      try {
        if (!(await this.#claim(id))) continue; // 同時に取り合って負けた
      } catch (e) {
        if (!denied(e)) throw e;
        last = e;
        continue;
      }
      this.ref = this.#room(`players/${id}`);
      // 回線が切れたりタブが閉じたりしたら、サーバーが席を片づけてくれる
      await this.rt.onDisconnect(this.ref).remove();
      this.slot = id;
      this.lastWrite = performance.now();
      this.#listen();
      return;
    }
    if (last) throw last;
    throw Object.assign(new Error('full'), { full: true });
  }
  async #claim(id) {
    const { name, sp, cnt, eq, x, z } = this.me;
    const body = { uid: this.uid, sid: this.sid, name, sp, cnt, eq: eq || {}, x, z, seq: this.seq, seen: this.rt.serverTimestamp() };
    const r = await this.rt.runTransaction(this.#room(`players/${id}`), (cur) => {
      if (cur && cur.uid !== this.uid && this.#now() - cur.seen <= GONE) return undefined;
      return body;
    }, { applyLocally: false });
    return r.committed;
  }

  #listen() {
    const { rt } = this;
    this.#unlisten();
    const players = this.#room('players');
    // BANのときは、理由(bansの知らせ)が少し遅れて届くので待ってから伝える
    const lost = (e) => {
      clearTimeout(this.losing);
      this.losing = setTimeout(() => {
        if (!this.slot || this.banned) return;
        this.#detach();
        this.onLost(e);
      }, 1500);
    };
    this.off = [
      rt.onChildAdded(players, (s) => this.#incoming(s.key, s.val()), lost),
      rt.onChildChanged(players, (s) => this.#incoming(s.key, s.val()), lost),
      rt.onChildRemoved(players, (s) => this.#incoming(s.key, null), lost),
    ];
    this.timer = setInterval(() => this.#sweep(), 5000);
  }
  #unlisten() {
    this.off?.forEach((f) => f());
    this.off = null;
    clearInterval(this.timer);
  }
  #detach() {
    this.slot = null;
    this.#unlisten();
    for (const id of [...this.others.keys()]) this.#drop(id);
  }
  #incoming(id, d) {
    if (id === this.slot) {
      if (!d || d.sid !== this.sid) this.#evicted(d?.uid === this.uid);
      return;
    }
    const old = this.others.get(id);
    if (!d) {
      if (old) this.#drop(id);
      return;
    }
    const known = old && old.sid === d.sid;
    const age = known ? 0 : Math.max(0, this.#now() - d.seen);
    if (old && !known) this.#drop(id);
    if (age > GONE) return;
    const now = { ...d, name: String(d.name).slice(0, 10), key: `${id}-${d.sid}`, slot: id, heard: performance.now() - age };
    this.others.set(id, now);
    if (known) this.onChange(now, old);
    else this.onEnter(now);
  }
  #drop(id) {
    const p = this.others.get(id);
    this.others.delete(id);
    this.onExit(p);
  }
  #sweep() {
    const now = performance.now();
    if (!this.online) return;
    for (const [id, p] of this.others) if (now - p.heard > GONE) this.#drop(id);
    if (now - this.lastWrite > BEAT) this.push({});
  }
  // 画面を長く離れて席が片づけられたら取り直す。別タブに席を移したときは止まる。
  async #evicted(byMe) {
    if (!this.slot) return;
    this.#detach();
    if (byMe) return this.onLost(new Error('moved'));
    if (this.banned) return;
    // 取り直してもすぐ追い出されるなら、くり返さずにあきらめる
    const now = performance.now();
    this.rejoins = [...this.rejoins.filter((t) => now - t < 30_000), now];
    if (this.rejoins.length > 3) return this.onLost(new Error('evicted'));
    try {
      await this.join(this.me);
    } catch (e) {
      this.onLost(e);
    }
  }

  // グッズ数・身につけた物・しぐさなどを送る。続けて呼ぶと1回にまとまる。
  push(patch) {
    if (!this.me) return;
    Object.assign(this.me, patch);
    this.pending = { ...this.pending, ...patch };
    this.#schedule();
  }
  // points = [x,z, x,z, ...] を STEP 秒きざみで
  walk(points) {
    const n = points.length;
    if (!n) return;
    this.me.x = points[n - 2];
    this.me.z = points[n - 1];
    const path = [...(this.pending?.path || []), ...points].slice(-80);
    this.pending = { ...this.pending, x: this.me.x, z: this.me.z, path };
    this.#schedule();
  }
  #schedule(wait = 120 - (performance.now() - this.lastWrite)) {
    if (this.sending) return;
    this.sending = setTimeout(() => this.#flush(), Math.max(0, wait));
  }
  async #flush() {
    this.sending = null;
    if (!this.slot || !this.pending) return;
    if (!this.online) return this.#schedule(1000);
    const out = { ...this.pending, seen: this.rt.serverTimestamp() };
    if (out.path) {
      out.path = out.path.join(',');
      out.seq = ++this.seq;
    }
    this.pending = null;
    this.lastWrite = performance.now();
    try {
      await this.rt.update(this.ref, out);
    } catch (e) {
      if (denied(e)) this.#evicted(false);
      else console.warn('送信に失敗しました', e);
    }
  }
  async leave() {
    const { ref } = this;
    this.slot = null;
    this.pending = null;
    this.#unlisten();
    this.others.clear();
    if (!ref) return;
    await this.rt.onDisconnect(ref).cancel().catch(() => {});
    await this.rt.remove(ref).catch(() => {});
  }

  addGoods() {
    this.rt.set(this.#room('goods'), this.rt.increment(1)).catch((e) => console.warn('合計を送れませんでした', e));
  }

  // ---------- 交換 ----------
  async openTrade(to) {
    const ref = this.rt.push(this.#room('trades'));
    await this.rt.set(ref, { a: this.uid, b: to.uid, an: this.me.name, bn: to.name, at: this.rt.serverTimestamp(), st: 'ask' });
    this.rt.onDisconnect(this.rt.child(ref, 'st')).set('no');
    this.push({ ask: { to: to.uid, t: ref.key } });
    return ref.key;
  }
  joinTrade(id) {
    this.rt.onDisconnect(this.#room(`trades/${id}/st`)).set('no');
    return this.setTrade(id, { st: 'open' });
  }
  watchTrade(id, cb) {
    return this.rt.onValue(this.#room(`trades/${id}`), (s) => cb(s.val()), () => cb(null));
  }
  async getTrade(id) {
    return (await this.rt.get(this.#room(`trades/${id}`))).val();
  }
  setTrade(id, patch) {
    return this.rt.update(this.#room(`trades/${id}`), patch);
  }
  dropTrade(id) {
    this.rt.onDisconnect(this.#room(`trades/${id}/st`)).cancel().catch(() => {});
    return this.rt.remove(this.#room(`trades/${id}`)).catch(() => {});
  }

  // ---------- オーナメント ----------
  async addOrnament({ name, text, type, color }) {
    const used = new Set(this.cards.map((c) => c.id));
    const id = Array.from({ length: MAX_CARDS }, (_, i) => `${this.uid}_${i}`).find((i) => !used.has(i));
    if (!id) throw new Error('limit');
    await this.fs.setDoc(this.fs.doc(this.ornaments, id), { uid: this.uid, name, text, type, color, at: this.fs.serverTimestamp() });
  }
  async removeOrnament(id) {
    await this.fs.deleteDoc(this.fs.doc(this.ornaments, id));
  }

  // ---------- 見守り ----------
  flag(name) {
    const { rt } = this;
    rt.set(this.#ref(`flags/${this.uid}`), { name: name.slice(0, 10), n: rt.increment(1), at: rt.serverTimestamp() }).catch(() => {});
  }
  async adminData() {
    const [flags, bans] = await Promise.all(['flags', 'bans'].map(async (p) => (await this.rt.get(this.#ref(p))).val() || {}));
    return { flags, bans };
  }
  // 席とカードを片づけ、両方のデータベースに記録する
  async ban(uid, name) {
    const { rt, fs, store } = this;
    await rt.set(this.#ref(`bans/${uid}`), { name, at: rt.serverTimestamp() });
    const seat = [...this.others.values()].find((p) => p.uid === uid);
    if (seat) await rt.remove(this.#room(`players/${seat.slot}`));
    await fs.setDoc(fs.doc(store, 'bans', uid), { name, at: fs.serverTimestamp() });
    await Promise.all(this.cards.filter((c) => c.uid === uid).map((c) => this.removeOrnament(c.id)));
  }
  async unban(uid) {
    await this.rt.remove(this.#ref(`bans/${uid}`));
    await this.fs.deleteDoc(this.fs.doc(this.store, 'bans', uid));
  }
}
