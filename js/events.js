import * as THREE from '../vendor/three.min.js';
import { Batch, G, clamp, paint, seeded, starShape } from './util.js';
import { SANTA } from './data.js';
import { itemModel } from './items3d.js';
import { walkable } from './world.js';

// 時刻だけで決まる出来事。サーバーの時計を使うので、通信しなくても全員に同じことが同時に起きる。

// ---------- にぎわいの店の目じるし ----------
export class Beacon {
  constructor(scene, sparks) {
    this.sparks = sparks;
    const b = new Batch();
    for (const r of [0, Math.PI / 2]) b.add(G.ext(starShape(0.5, 0.21), 0.14), '#ffd44f', 0, 0, 0, { r: [0, r, 0], k: 2.2 });
    this.star = new THREE.Mesh(b.geometry(), paint);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.7, 5, 20, 1, true).translate(0, 2.5, 0), new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: 'varying float y; void main(){ y = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(1.0, 0.78, 0.36, 0.2 * (1.0 - y) * smoothstep(0.0, 0.1, y)); }',
    }));
    this.g = new THREE.Group();
    this.g.add(this.star, this.beam);
    scene.add(this.g);
    this.t = 0;
  }
  // at = にぎわっている店の位置 { x, z }(入れかえの最中で、まだ出ていなければ undefined)
  update(dt, at) {
    this.t += dt;
    this.g.visible = !!at;
    if (!at) return;
    this.g.position.set(at.x, 3.1, at.z);
    this.star.position.y = 1.15 + Math.sin(this.t * 1.8) * 0.14;
    this.star.rotation.y = this.t * 1.1;
    if (Math.random() < dt * 5) this.sparks.emit(this.g.position.x, 4.2, this.g.position.z, { n: 1, speed: 0.6, up: 0.3, spread: 0.9, life: 1.3, size: 0.14, gravity: 0.5 });
  }
}

// ---------- サンタのそり ----------
// 遠くの空からおりてきて、店の屋根のすぐ上を1周し、また空へ帰る。どこにいても、1度は目の前を通る
const COME = 3.2; // おりてくる秒数
const LAP = 11; // 広場を1周する秒数
const FLY = COME * 2 + LAP;
const RING = 13.7; // 回る半径
const LOW = 4.5; // 店の屋根をかすめる高さ
const DROP = Array.from({ length: SANTA.gifts }, (_, i) => COME + LAP * (0.14 + i / SANTA.gifts)); // プレゼントを投げる秒
const FALL = 2.4; // 落ちてくる秒数
const from = new THREE.Vector3();
const to = new THREE.Vector3();
export class Santa {
  // onCome(): 飛んできた / onOpen(回, 何個目, 位置): 自分のペンギンがプレゼントに触れた
  constructor(scene, sparks) {
    this.sparks = sparks;
    this.scene = scene;
    this.g = new THREE.Group();
    const put = (id, size, x, y, z = 0) => {
      const m = itemModel(id, size);
      m.position.set(x, y, z);
      this.g.add(m);
    };
    put('schlitten', 2.6, 0, 0);
    put('weihn', 1.25, 0.25, 0.65);
    for (let i = 0; i < 2; i++) for (const s of [-1, 1]) put('rentier', 1.7, 2.5 + i * 1.5, 0.25, s * 0.5);
    const rein = new THREE.Line(new THREE.BufferGeometry().setFromPoints([[1.1, 1, 0], [2.4, 1.15, 0.5], [4.6, 1.2, 0.5], [2.4, 1.15, -0.5], [1.1, 1, 0]].map((p) => new THREE.Vector3(...p))), new THREE.LineBasicMaterial({ color: '#ffd978' }));
    this.g.add(rein);
    this.g.rotation.order = 'YZX';
    this.g.visible = false;
    scene.add(this.g);
    this.gifts = Array.from({ length: SANTA.gifts }, (_, i) => {
      const m = itemModel(i % 2 ? 'sack' : 'geschenk', 0.62);
      m.visible = false;
      scene.add(m);
      return m;
    });
    this.opened = new Set();
    this.round = null;
  }
  // 何回目かで、回る向きと落とす場所が決まる
  #plan(n) {
    const rnd = seeded(n * 31 + 5);
    this.dir = rnd() < 0.5 ? 1 : -1;
    this.a0 = this.dir > 0 ? -1.6 + rnd() : 1.1 + rnd() * 0.6; // 教会の塔にぶつからない向きから来る
    this.spots = this.gifts.map((_, i) => {
      const q = this.#angle(DROP[i] + 0.5) + (rnd() - 0.5) * 0.5;
      const r = 5 + rnd() * 4.6;
      const [x, z] = walkable(Math.sin(q) * r, Math.cos(q) * r);
      return { x, z };
    });
    this.opened.clear();
  }
  #angle(t) {
    return this.a0 + this.dir * (t - COME) * ((Math.PI * 2) / LAP);
  }
  // t 秒のときの、そりの場所
  #path(t, out) {
    const a = this.#angle(t);
    const k = clamp(t < COME ? 1 - t / COME : (t - COME - LAP) / COME, 0, 1); // 遠くにいるほど1
    const r = RING + 32 * k * k;
    const gate = Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.3) ** 2)); // 入口の門は、とびこえる
    return out.set(Math.sin(a) * r, LOW + 20 * k ** 1.5 + gate * 2.6 + Math.sin(t * 2.4) * 0.2, Math.cos(a) * r);
  }
  // saved = { n, o } 前に開けたプレゼント(ページを読みなおしても、同じ物は開けられない)
  update(dt, now, me, saved) {
    const sec = now / 1000;
    const n = Math.floor(sec / SANTA.every);
    const t = sec - n * SANTA.every;
    if (n !== this.round) {
      this.came = this.round === null && t > 2; // 来たばかりの人には、途中の回は知らせない
      this.round = n;
      this.#plan(n);
      if (saved?.n === n) for (const i of saved.o) this.opened.add(i);
    }
    this.g.visible = t < FLY;
    if (!this.came && t > 0.5 && t < SANTA.stay - 10) {
      this.came = true;
      this.onCome?.();
    }
    if (this.g.visible) {
      this.#path(t, this.g.position);
      to.subVectors(this.#path(t + 0.08, to), this.#path(t, from));
      this.g.rotation.set(-this.dir * 0.22, Math.atan2(-to.z, to.x), Math.atan2(to.y, Math.hypot(to.x, to.z)));
      for (let i = 0; i < 2; i++) if (Math.random() < dt * 30) this.sparks.emit(this.g.position.x, this.g.position.y + 0.4, this.g.position.z, { n: 1, speed: 0.6, up: -0.2, spread: 1.2, life: 1.8, size: 0.28, gravity: 0.6 });
    }
    this.gifts.forEach((m, i) => {
      const s = t - DROP[i];
      m.visible = s > 0 && t < SANTA.stay && !this.opened.has(i);
      if (!m.visible) return;
      const { x, z } = this.spots[i];
      const f = clamp(s / FALL, 0, 1);
      // 落ちてきて、2回はずんで止まる
      const q = f / 0.7;
      const start = this.#path(DROP[i], from);
      const y = q < 1 ? start.y * (1 - q * q) + Math.sin(q * Math.PI) * 1.1 : Math.abs(Math.sin(((f - 0.7) / 0.3) * Math.PI * 2)) * 0.5 * (1 - (f - 0.7) / 0.3);
      const p = Math.min(1, q);
      m.position.set(start.x + (x - start.x) * p, y + (f >= 1 ? Math.abs(Math.sin(s * 2.6)) * 0.07 : 0), start.z + (z - start.z) * p);
      m.rotation.y = s * 0.9;
      const end = clamp((SANTA.stay - t) / 2, 0, 1);
      m.scale.setScalar(m.userData.s * end);
      if (Math.random() < dt * 9) this.sparks.emit(m.position.x, y + 0.4, m.position.z, { n: 1, speed: 0.3, up: 0.8, spread: 0.5, life: 1.2, size: 0.14, gravity: 0.1 });
      if (me && f >= 0.7 && Math.hypot(me.x - x, me.z - z) < 0.8) {
        this.opened.add(i);
        m.visible = false;
        this.sparks.emit(x, 0.5, z, { n: 40, speed: 2, up: 1.4, life: 1.2, size: 0.16 });
        this.onOpen?.(n, i);
      }
    });
  }
}
