import { FRAMES, framed } from './frames.js';
import { t } from './i18n.js';
import { choice, h, icon, sheet, toast } from './ui.js';
import { clamp } from './util.js';

// 写真モードの画面と、とれた写真の保存。写真には3D画面だけがうつり、ボタンや吹き出しは入らない。
// カメラの動きと撮影(shoot)は main.js

export const TIMERS = [0, 3, 10];
export const VIEW = { near: 1.9, far: 13, low: -0.6, high: 1.1 }; // よれる近さ・遠さと、見上げる・見おろす角度

// app = { shoot(): canvas, sound(名前), count(秒): まわりの人に知らせる, close(), pose: エモートの一覧 }
export class Photo {
  constructor(app, saved) {
    this.app = app;
    Object.assign(this, { names: true, face: true, timer: 3, frame: 'none', d: 4.8, pitch: 0.16, left: 0, fingers: new Map() }, saved);
    const tool = (name, label, onclick) => h('button', { onclick }, h('i', {}, icon(name)), h('span', {}, label));
    this.bNames = tool('tag', t('photoNames'), () => this.#set({ names: !this.names }));
    this.bFace = tool('eye', t('photoFace'), () => this.#set({ face: !this.face }));
    this.bTimer = tool('timer', '', () => this.#set({ timer: TIMERS[(TIMERS.indexOf(this.timer) + 1) % TIMERS.length] }));
    this.bPose = tool('smile', t('photoPose'), () => {
      app.pose.draw();
      app.pose.el.hidden = !app.pose.el.hidden;
    });
    this.big = h('b', { class: 'count', hidden: true, role: 'status' });
    this.flash = h('div', { class: 'flash' });
    this.el = h('div', { class: 'photo' }, this.flash, this.big,
      h('button', { class: 'tool quit', 'aria-label': t('photoQuit'), onclick: app.close }, h('span', {}, '×')),
      h('p', { class: 'tip' }, t(app.touch ? 'photoTouch' : 'photoPc')), app.pose.el,
      h('div', { class: 'shots' }, this.bNames, this.bFace, h('button', { class: 'shutter', 'aria-label': t('photoShot'), onclick: () => this.press() }), this.bTimer, this.bPose));
    this.#set({});
  }
  #set(o) {
    Object.assign(this, o);
    this.bNames.setAttribute('aria-pressed', this.names);
    this.bFace.setAttribute('aria-pressed', this.face);
    this.bTimer.setAttribute('aria-pressed', this.timer > 0);
    this.bTimer.lastChild.textContent = t('photoTimer', this.timer);
  }
  toggleNames() {
    this.#set({ names: !this.names });
  }
  get saved() {
    const { names, face, timer, frame } = this;
    return { names, face, timer, frame };
  }

  // ---------- 指とマウス: 1本でまわす、2本で大きさを変える ----------
  down(e) {
    this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  // 戻り値は、カメラを左右へまわす量
  move(e) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return 0;
    const gap = () => {
      const [a, b] = [...this.fingers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y) || 1;
    };
    const old = this.fingers.size > 1 ? gap() : 0;
    const [dx, dy] = [e.clientX - f.x, e.clientY - f.y];
    Object.assign(f, { x: e.clientX, y: e.clientY });
    if (old) {
      this.zoom(old / gap());
      return 0;
    }
    this.pitch = clamp(this.pitch + dy * 0.004, VIEW.low, VIEW.high);
    return -dx * 0.006;
  }
  up(e) {
    this.fingers.delete(e.pointerId);
  }
  zoom(k) {
    this.d = clamp(this.d * k, VIEW.near, VIEW.far);
  }

  // ---------- 撮影 ----------
  press() {
    if (this.left > 0) {
      this.left = 0; // もう一度押すと、とりやめ
      this.big.hidden = true;
      return;
    }
    if (!this.timer) return this.#take();
    this.left = this.timer;
    this.app.count(this.timer);
  }
  update(dt) {
    if (this.left <= 0) return;
    this.left -= dt;
    const n = Math.ceil(this.left);
    if (n > 0) {
      if (this.big.hidden || this.big.textContent !== String(n)) {
        this.big.replaceChildren(h('i', {}, String(n)));
        this.big.hidden = false;
        this.app.sound('count');
      }
      return;
    }
    this.big.hidden = true;
    this.#take();
  }
  #take() {
    this.app.pose.el.hidden = true;
    const cv = this.app.shoot();
    this.app.sound('shutter');
    this.flash.classList.remove('on');
    void this.flash.offsetWidth;
    this.flash.classList.add('on');
    setTimeout(() => this.el.isConnected && this.#result(cv), 350);
  }
  // とれた写真の紙。フレームは何度でも選びなおせる
  #result(shot) {
    const d = new Date();
    const two = (n) => String(n).padStart(2, '0');
    const base = `christmas-market-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
    const urls = [];
    let file = null;
    let turn = 0;
    const img = h('img', { class: 'shot', alt: t('photoDone'), style: { 'aspect-ratio': String(shot.width / shot.height) } });
    const link = h('a', { class: 'btn' }, t('photoSave'));
    const share = this.app.touch && !!navigator.canShare?.({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] })
      && h('button', { class: 'btn sub', onclick: () => file && navigator.share({ files: [file] }).catch((e) => e.name !== 'AbortError' && toast({ title: t('photoShareFail') })) }, t('photoShare'));
    const draw = async () => {
      const mine = ++turn;
      const cv = await framed(shot, this.frame, d);
      const blob = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.93));
      if (mine !== turn || !blob) return; // つづけて選んだときは、最後のものだけ
      const name = `${base}${this.frame === 'none' ? '' : `-${this.frame}`}.jpg`;
      file = new File([blob], name, { type: 'image/jpeg' });
      const url = URL.createObjectURL(blob);
      urls.push(url);
      img.style.aspectRatio = String(cv.width / cv.height);
      img.src = link.href = url;
      link.download = name;
    };
    sheet({ title: t('photoDone'), onclose: () => {
      turn++;
      setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 60_000);
    } },
    img,
    choice('frame', t('photoFrame'), t('photoFrames'), FRAMES.indexOf(this.frame), (i) => {
      this.frame = FRAMES[i];
      draw();
    }),
    h('div', { class: 'row' }, link, share),
    this.app.touch && h('p', { class: 'hint' }, t('photoHold')));
    draw();
  }
}
