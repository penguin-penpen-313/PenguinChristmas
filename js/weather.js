import * as THREE from '../vendor/three.min.js';
import { WEATHER } from './data.js';
import { clamp, paint, seeded } from './util.js';

// 天気。ときどき雪が降り、広場と店の屋根とツリーに、だんだん積もる。やむと、ゆっくりとける。
// サーバーの時計だけで決まるので、通信しなくても全員に同じ雪が降る。

const smooth = (k) => k * k * (3 - 2 * k);
// id=何回目の区切りか on=降っているか fall=降りかた(0〜1) cover=積もりかた(0〜1)
export function weatherAt(now) {
  const { every, chance, fall, pile, melt } = WEATHER;
  const sec = now / 1000;
  const i = Math.floor(sec / every);
  const rnd = seeded(i * 613 + 17);
  rnd();
  const clear = { id: i, on: false, fall: 0, cover: 0 };
  if (rnd() >= chance) return clear;
  const t = sec - i * every - rnd() * (every - fall - melt - 20);
  if (t < 0 || t > fall + melt) return clear;
  const cover = t < fall ? clamp((t - 15) / pile, 0, 1) : clamp(1 - (t - fall) / melt, 0, 1);
  return { id: i, on: t < fall, fall: smooth(clamp(t / 30, 0, 1) * clamp((fall + 12 - t) / 40, 0, 1)), cover: smooth(cover) };
}

// ---------- 積もった雪の見た目 ----------
const cover = { value: 0 }; // 全部の素材で共通の、いまの積もりかた
export const setCover = (k) => (cover.value = k);
const NOISE = `
  float sHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float sNoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x), mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x), f.y); }`;
// 上を向いた面から白くなる素材にする。low=この高さ(メートル)から上だけ leaf=true なら、葉のうらまで少し白く
export function snowy(mat, { low = -1, leaf = false } = {}) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.snowK = cover;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp; varying vec3 vAt;').replace('#include <project_vertex>', `#include <project_vertex>
      vec3 sN = objectNormal; vec4 sP = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        sN = mat3(instanceMatrix) * sN; sP = instanceMatrix * sP;
      #endif
      vUp = normalize(mat3(modelMatrix) * sN).y; vAt = (modelMatrix * sP).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vUp; varying vec3 vAt; uniform float snowK;${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
      if (snowK > 0.0) {
        float sUp = gl_FrontFacing ? vUp : -vUp;
        float sN = sNoise(vAt.xz * 2.3 + vAt.y * 1.7) * 0.7;
        float sK = smoothstep(sN, sN + 0.3, snowK * 1.05)${leaf ? ' * (0.3 + 0.7 * smoothstep(-0.35, 0.45, sUp))' : ' * smoothstep(0.12, 0.6, sUp)'}${low > 0 ? ` * smoothstep(${low.toFixed(2)}, ${(low + 0.25).toFixed(2)}, vAt.y)` : ''};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.9, 1.0), sK);
      }`);
  };
  mat.customProgramCacheKey = () => `snow${low}${leaf}`;
  return mat;
}
export const outdoor = snowy(paint.clone()); // 木、門、街灯、家なみ
export const roofs = snowy(paint.clone(), { low: 2.3 }); // 出店は屋根だけ(品物には積もらない)

// 広場の地面。石だたみの上に、まだらに白がひろがっていく
export function snowyGround(mat) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.snowK = cover;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vG; uniform float snowK;${NOISE}`).replace('#include <map_fragment>', `#include <map_fragment>
      if (snowK > 0.0) {
        float sN = sNoise(vG * 0.55) * 0.5 + sNoise(vG * 1.9 + 7.0) * 0.3 + sNoise(vG * 6.0) * 0.2;
        vec3 sLit = texture2D(map, vMapUv, 6.0).rgb; // あかりの色だけを残して、石の模様を消す
        vec3 sW = sLit * 0.75 + vec3(0.25, 0.31, 0.45) * (0.9 + 0.12 * sNoise(vG * 3.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, sW, smoothstep(sN * 0.85, sN * 0.85 + 0.2, snowK * 1.02) * 0.94);
      }`);
  };
  return mat;
}

// ---------- 雪の上の足あと ----------
const PRINTS = 260;
const KEEP = 40; // 足あとが消えるまでの秒数
export class Prints {
  constructor(scene) {
    const g = new THREE.CircleGeometry(0.075, 10).rotateX(-Math.PI / 2).scale(1, 1, 1.45);
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#5c70a8', transparent: true, opacity: 0.6, depthWrite: false }), PRINTS);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 1;
    scene.add(this.mesh);
    this.list = Array.from({ length: PRINTS }, () => ({ t: 1e9, x: 0, z: 0, a: 0 }));
    this.n = 0;
    this.last = new WeakMap(); // ペンギン → さいごに足をついた場所
    this.o = new THREE.Object3D();
  }
  update(dt, k, penguins) {
    this.mesh.visible = k > 0.12;
    if (!this.mesh.visible) return;
    for (const p of penguins) {
      if (!p) continue;
      const old = this.last.get(p);
      if (!old) {
        this.last.set(p, { x: p.x, z: p.z, side: 1 });
        continue;
      }
      const [dx, dz] = [p.x - old.x, p.z - old.z];
      const d = Math.hypot(dx, dz);
      if (d < 0.3) continue;
      if (d < 1.2) {
        const a = Math.atan2(dx, dz);
        Object.assign(this.list[this.n++ % PRINTS], { t: 0, a, x: p.x + Math.cos(a) * 0.11 * old.side, z: p.z - Math.sin(a) * 0.11 * old.side });
      }
      Object.assign(old, { x: p.x, z: p.z, side: -old.side });
    }
    this.mesh.material.opacity = 0.6 * clamp(k * 1.6, 0, 1);
    const { o } = this;
    this.list.forEach((q, i) => {
      q.t += dt;
      o.position.set(q.x, 0.008, q.z);
      o.rotation.y = q.a;
      o.scale.setScalar(q.t > KEEP ? 0.0001 : Math.min(1, (KEEP - q.t) / 12));
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
