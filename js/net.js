import { ROOM, firebaseConfig } from './config.js';
import { MAX_NAME, MAX_PLAYERS, SNOWMAN, TOTAL, TREE, cleanName } from './data.js';

// 通信はこのファイルに閉じ込めてある。
// すべて Realtime Database を使う: 入室・位置・しぐさ・おしゃべり・ツリーの飾り・交換・みんなの雪だるま・BAN。
// 出店・ツリーの雰囲気・サンタは、サーバーの時計(now)から各自の画面で計算するので通信しない。
// ツリーの飾りは「席」の下に入れてある。退室や切断で席が消えると、飾りもいっしょに消える。
// 位置は毎フレーム送らず、歩いた道すじを0.45秒ぶんずつまとめて送り、受け手がその道すじを再生する。

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const BEAT = 60_000; // 生存報告の間隔
const GONE = 150_000; // これだけ音沙汰がなければ退出したとみなす(ルール側は120秒)
export const STEP = 0.15; // 道すじの1点あたりの秒数
export const SEND = 0.45; // 道すじを送る間隔(秒)

export async function connect() {
  const emu = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('emu');
  if (!firebaseConfig && !emu) return new SoloNet();
  const cfg = emu ? { projectId: 'demo-penguin', apiKey: 'demo', databaseURL: 'http://127.0.0.1:9000?ns=demo-penguin-default-rtdb' } : firebaseConfig;
  if (!cfg.databaseURL) throw new Error('js/config.js に databaseURL がありません(Realtime Database の URL)');
  const [app, auth, rt] = await Promise.all(['app', 'auth', 'database'].map((m) => import(`${SDK}firebase-${m}.js`)));
  const a = app.initializeApp(cfg);
  const au = auth.getAuth(a);
  const db = rt.getDatabase(a);
  if (emu) {
    auth.connectAuthEmulator(au, 'http://127.0.0.1:9099', { disableWarnings: true });
    rt.connectDatabaseEmulator(db, '127.0.0.1', 9000);
  }
  const cred = await auth.signInAnonymously(au);
  return new FireNet({ rt, db, uid: cred.user.uid });
}

class Base {
  onEnter = () => {};
  onChange = () => {};
  onExit = () => {};
  onTree = () => {}; // 自分の飾りが変わった
  onOnline = () => {};
  onSnow = () => {}; // みんなの雪だるまが育った
  onAdmin = () => {};
  onLost = () => {};
  others = new Map();
  me = null;
  admin = false;
  snow = { id: -1, n: 0 }; // みんなの雪だるま。id=何回目の雪か(weather.js) n=のせた雪の数
  offset = 0; // サーバーの時計とのずれ
  now() {
    return Date.now() + this.offset;
  }
  // 自分がいま飾っているもの { o0: { i:グッズ, p:場所, t:メッセージ, c:灯りの色, at }, … }
  get tree() {
    return this.me?.tree || {};
  }
  setSnow(s) {
    this.snow = s || { id: -1, n: 0 };
    this.onSnow();
  }
  // 雪を1つのせる(この端末の中だけで数えるとき)
  #heap(id) {
    if (this.snow.id === id && this.snow.n >= SNOWMAN.need) return;
    this.setSnow({ id, n: (this.snow.id === id ? this.snow.n : 0) + 1 });
  }
  async addSnow(id) {
    this.#heap(id);
  }
  freeKey() {
    return Array.from({ length: TREE.each }, (_, i) => `o${i}`).find((k) => !this.tree[k]);
  }
}

// Firebase 未設定のとき。ひとりで全部遊べる。飾りは、みんなで遊ぶときと同じく退室すると手もとに戻る。
class SoloNet extends Base {
  mode = 'solo';
  uid = 'me';
  start() {}
  async join(me) {
    this.me = { ...me, tree: {} };
  }
  push() {}
  walk() {}
  flush() {}
  async say() {}
  flag() {}
  async leave() {
    this.me = null;
  }
  #set(tree) {
    this.me.tree = tree;
    this.onTree();
  }
  async hang({ item, spot, text, color }) {
    const k = this.freeKey();
    if (!k) throw new Error('limit');
    this.#set({ ...this.tree, [k]: { i: item, p: spot, c: color, at: this.now(), ...(text && { t: text }) } });
    return k;
  }
  async move(k, spot) {
    this.#set({ ...this.tree, [k]: { ...this.tree[k], p: spot } });
  }
  async unhang(k) {
    const { [k]: _, ...rest } = this.tree;
    this.#set(rest);
  }
}

// ほかの人から届いた席の中身を、画面に出しても困らない形にする。ルールで防げない分(改造されたゲームから届く物)への備え
const inside = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
const tidy = (d) => ({
  ...d,
  name: cleanName(String(d.name)) || '?',
  cnt: Math.floor(inside(d.cnt, 0, TOTAL)),
  x: inside(d.x, -20, 20),
  z: inside(d.z, -20, 20),
  ask: d.ask && /^[-\w]{1,30}$/.test(d.ask.t) ? d.ask : null,
});

const denied = (e) => /permission.?denied/i.test(`${e?.code} ${e?.message}`);

class FireNet extends Base {
  mode = 'online';
  constructor({ rt, db, uid }) {
    super();
    Object.assign(this, { rt, db, uid });
    this.sid = Math.random().toString(36).slice(2, 10);
    this.pending = null;
    this.lastWrite = 0;
    this.seq = 0;
    this.online = false;
    this.rejoins = [];
  }
  #ref(path) {
    return this.rt.ref(this.db, path);
  }
  #room(path) {
    return this.#ref(`rooms/${ROOM}/${path}`);
  }

  // 入室前からつながっているもの(サーバーの時計・自分の権限)
  start() {
    const { rt, uid } = this;
    rt.onValue(this.#ref('.info/serverTimeOffset'), (s) => (this.offset = s.val() || 0));
    rt.onValue(this.#ref('.info/connected'), (s) => {
      this.online = s.val() === true;
      this.onOnline(this.online);
    });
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
  }

  // 席は s00〜s19 の20個。空席を取れなければ満員。
  async join(me) {
    await this.checked;
    if (this.banned) throw Object.assign(new Error('banned'), { banned: true });
    this.me = { tree: {}, ...me };
    const taken = (await this.rt.get(this.#room('players'))).val() || {};
    const rank = (id) => {
      const d = taken[id];
      if (!d) return 1;
      if (d.uid === this.uid) return 0;
      return this.now() - d.seen > GONE ? 2 : 9;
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
      if (this.pending) this.#schedule(); // 入りなおしているあいだに変わった分
      return;
    }
    if (last) throw last;
    throw Object.assign(new Error('full'), { full: true });
  }
  async #claim(id) {
    const { name, sp, cnt, eq, x, z, tree, act } = this.me;
    const body = { uid: this.uid, sid: this.sid, name, sp, cnt, eq: eq || {}, tree, x, z, seq: this.seq, seen: this.rt.serverTimestamp(), ...(act?.k === 'sleep' && { act }) }; // 寝ているあいだに席を取り直しても、寝たまま
    const r = await this.rt.runTransaction(this.#room(`players/${id}`), (cur) => {
      if (cur && cur.uid !== this.uid && this.now() - cur.seen <= GONE) return undefined;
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
      // ルールが古くて読めないときは、自分の画面の中だけで雪だるまを作る
      rt.onValue(this.#room('snow'), (s) => this.setSnow(s.val()), () => (this.alone = true)),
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
      if (!d || d.sid !== this.sid) return void this.#evicted(d?.uid === this.uid);
      // 主催者にはずされることもあるので、自分の飾りもサーバーの内容に合わせる
      const tree = d.tree || {};
      if (JSON.stringify(tree) !== JSON.stringify(this.tree)) {
        this.me.tree = tree;
        this.onTree();
      }
      return;
    }
    const old = this.others.get(id);
    if (!d) {
      if (old) this.#drop(id);
      return;
    }
    const known = old && old.sid === d.sid;
    const age = known ? 0 : Math.max(0, this.now() - d.seen);
    if (old && !known) this.#drop(id);
    if (age > GONE) return;
    const now = { ...tidy(d), key: `${id}-${d.sid}`, slot: id, heard: performance.now() - age };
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
  // 画面を閉じるときなど、待たずにいま送る
  flush() {
    clearTimeout(this.sending);
    this.#flush();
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
    this.me = null;
    this.pending = null;
    this.#unlisten();
    this.others.clear();
    if (!ref) return;
    await this.rt.onDisconnect(ref).cancel().catch(() => {});
    await this.rt.remove(ref).catch(() => {});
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

  // ---------- ツリーの飾り ----------
  #write(patch) {
    if (!this.slot || !this.online) return Promise.reject(new Error('offline'));
    return this.rt.update(this.ref, { ...patch, seen: this.rt.serverTimestamp() });
  }
  async hang({ item, spot, text, color }) {
    const k = this.freeKey();
    if (!k) throw new Error('limit');
    await this.#write({ [`tree/${k}`]: { i: item, p: spot, c: color, at: this.rt.serverTimestamp(), ...(text && { t: text }) } });
    return k;
  }
  move(k, spot) {
    return this.#write({ [`tree/${k}/p`]: spot });
  }
  unhang(k) {
    return this.#write({ [`tree/${k}`]: null });
  }
  // 主催者がほかの人の飾りをはずす
  takeDown(slot, k) {
    return this.rt.remove(this.#room(`players/${slot}/tree/${k}`));
  }

  // ---------- みんなの雪だるま ----------
  async addSnow(id) {
    if (this.alone) return super.addSnow(id);
    if (!this.slot || !this.online) throw new Error('offline');
    await this.rt.runTransaction(this.#room('snow'), (cur) => {
      if (!cur || cur.id < id) return { id, n: 1 };
      return cur.id === id && cur.n < SNOWMAN.need ? { id, n: cur.n + 1 } : undefined;
    }, { applyLocally: false });
  }

  // ---------- おしゃべり ----------
  // 直前の1つだけが席に残り、つぎの言葉か退室で消える
  say(text) {
    return this.#write({ say: { t: text, n: this.now() } });
  }

  // ---------- 見守り ----------
  flag(name) {
    const { rt } = this;
    rt.set(this.#ref(`flags/${this.uid}`), { name: name.slice(0, MAX_NAME), n: rt.increment(1), at: rt.serverTimestamp() }).catch(() => {});
  }
  async adminData() {
    const [flags, bans] = await Promise.all(['flags', 'bans'].map(async (p) => (await this.rt.get(this.#ref(p))).val() || {}));
    return { flags, bans };
  }
  // 席を片づけると、その人の飾りもいっしょに消える
  async ban(uid, name) {
    const { rt } = this;
    await rt.set(this.#ref(`bans/${uid}`), { name, at: rt.serverTimestamp() });
    const seat = [...this.others.values()].find((p) => p.uid === uid);
    if (seat) await rt.remove(this.#room(`players/${seat.slot}`));
  }
  async unban(uid) {
    await this.rt.remove(this.#ref(`bans/${uid}`));
  }
}
