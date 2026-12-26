import { t } from './i18n.js';
import { h, icon, sheet, toast } from './ui.js';
import { clamp } from './util.js';

// 写真モードの画面と、とれた写真の保存。写真には3D画面だけがうつり、ボタンや吹き出しは入らない。
// カメラの動きと撮影(shoot)は main.js

export const TIMERS = [0, 3, 10];
export const VIEW = { near: 1.9, far: 13, low: -0.6, high: 1.1 }; // よれる近さ・遠さと、見上げる・見おろす角度

// app = { shoot(): canvas, sound(名前), count(秒): まわりの人に知らせる, close(), pose: エモートの一覧 }
export class Photo {
  constructor(app, saved) {
    this.app = app;
    Object.assign(this, { names: true, face: true, timer: 3, d: 4.8, pitch: 0.16, left: 0, fingers: new Map() }, saved);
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
    const { names, face, timer } = this;
    return { names, face, timer };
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
    cv.toBlob((blob) => this.el.isConnected && blob && setTimeout(() => this.el.isConnected && this.#result(blob, cv.width / cv.height), 350), 'image/jpeg', 0.93);
  }
  #result(blob, ratio) {
    const d = new Date();
    const two = (n) => String(n).padStart(2, '0');
    const name = `christmas-market-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.jpg`;
    const file = new File([blob], name, { type: 'image/jpeg' });
    const url = URL.createObjectURL(blob);
    const share = this.app.touch && navigator.canShare?.({ files: [file] });
    sheet({ title: t('photoDone'), onclose: () => setTimeout(() => URL.revokeObjectURL(url), 60_000) },
      h('img', { class: 'shot', src: url, alt: t('photoDone'), style: { 'aspect-ratio': String(ratio) } }),
      h('div', { class: 'row' },
        h('a', { class: 'btn', href: url, download: name }, t('photoSave')),
        share && h('button', { class: 'btn sub', onclick: () => navigator.share({ files: [file] }).catch((e) => e.name !== 'AbortError' && toast({ title: t('photoShareFail') })) }, t('photoShare'))),
      this.app.touch && h('p', { class: 'hint' }, t('photoHold')));
  }
}
