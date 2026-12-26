import * as THREE from '../vendor/three.min.js';
import { Batch, G, clamp, paint, seeded, starShape } from './util.js';
import { SANTA } from './data.js';
import { itemModel } from './items3d.js';
import { SIZE } from './tree3d.js';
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
const FLY = 13; // 空を横切る秒数
const DROP = [5, 6.6, 8.2]; // プレゼントを落とす秒
const FALL = 2.6; // 落ちてくる秒数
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
  // 何回目かで、飛ぶ向きと落とす場所が決まる
  #plan(n) {
    const rnd = seeded(n * 31 + 5);
    const a = rnd() * Math.PI * 2;
    this.dir = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    this.g.rotation.y = a;
    const base = rnd() * Math.PI * 2;
    this.spots = this.gifts.map((_, i) => {
      const q = base + (i * Math.PI * 2) / SANTA.gifts + (rnd() - 0.5) * 1.2;
      const r = 5 + rnd() * 4.6;
      const [x, z] = walkable(Math.sin(q) * r, Math.cos(q) * r);
      return { x, z };
    });
    this.opened.clear();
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
      const k = (t / FLY) * 2 - 1;
      this.g.position.copy(this.dir).multiplyScalar(k * 46);
      this.g.position.y = Math.max(12.4, SIZE.h + 3) + k * k * 7 + Math.sin(t * 2.4) * 0.35;
      this.g.rotation.z = k * 0.3 + Math.sin(t * 2.4) * 0.04;
      for (let i = 0; i < 2; i++) if (Math.random() < dt * 30) this.sparks.emit(this.g.position.x, this.g.position.y + 0.4, this.g.position.z, { n: 1, speed: 0.6, up: -0.2, spread: 1.2, life: 1.8, size: 0.28, gravity: 0.6 });
    }
    this.gifts.forEach((m, i) => {
      const s = t - DROP[i];
      m.visible = s > 0 && t < SANTA.stay && !this.opened.has(i);
      if (!m.visible) return;
      const { x, z } = this.spots[i];
      const f = clamp(s / FALL, 0, 1);
      // 落ちてきて、2回はずんで止まる
      const y = f < 0.7 ? 12 * (1 - (f / 0.7) ** 1.6) : Math.abs(Math.sin(((f - 0.7) / 0.3) * Math.PI * 2)) * 0.5 * (1 - (f - 0.7) / 0.3);
      m.position.set(x, y + (f >= 1 ? Math.abs(Math.sin(s * 2.6)) * 0.07 : 0), z);
      m.rotation.y = s * 0.9;
      const end = clamp((SANTA.stay - t) / 2, 0, 1);
      m.scale.setScalar(m.userData.s * end);
      if (Math.random() < dt * 9) this.sparks.emit(x, y + 0.4, z, { n: 1, speed: 0.3, up: 0.8, spread: 0.5, life: 1.2, size: 0.14, gravity: 0.1 });
      if (me && f >= 0.7 && Math.hypot(me.x - x, me.z - z) < 0.8) {
        this.opened.add(i);
        m.visible = false;
        this.sparks.emit(x, 0.5, z, { n: 40, speed: 2, up: 1.4, life: 1.2, size: 0.16 });
        this.onOpen?.(n, i);
      }
    });
  }
}
