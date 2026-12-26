import { lang, t } from './i18n.js';

// とれた写真に付けるフレーム。名前は i18n.js の photoFrames と同じならび
export const FRAMES = ['none', 'date', 'instant', 'card'];
const HAND = '600 $px "Klee One", sans-serif';
const FRAKTUR = '700 $px "Grenze Gotisch", serif';

const day = (d) => (lang === 'ja' ? `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}` : d.toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }));

// 幅 w におさまる大きさで書く
function write(c, text, font, size, x, y, w, align = 'center') {
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.font = font.replace('$', size);
  const wide = c.measureText(text).width;
  if (wide > w) c.font = font.replace('$', (size * w) / wide);
  c.fillText(text, x, y);
}
function twig(c, x, y, s, a) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.lineCap = 'round';
  for (const [len, turn] of [[1, 0], [0.8, 0.55], [0.8, -0.55]]) {
    c.save();
    c.rotate(turn);
    for (let i = 0; i <= 10; i++) {
      const q = (i / 10) * len * s;
      const n = s * 0.26 * (1.15 - i / 12);
      for (const k of [-1, 1]) {
        c.strokeStyle = i % 2 ? '#2e7a4a' : '#1f5f3c';
        c.lineWidth = s * 0.05;
        c.beginPath();
        c.moveTo(q, 0);
        c.lineTo(q + n * 0.75, k * n);
        c.stroke();
      }
    }
    c.restore();
  }
  for (const [px, py] of [[0.05, -0.08], [0.2, 0.06], [0.02, 0.12]]) {
    c.fillStyle = '#c22a36';
    c.beginPath();
    c.arc(px * s, py * s, s * 0.095, 0, 7);
    c.fill();
    c.fillStyle = '#ffffffb0';
    c.beginPath();
    c.arc((px - 0.03) * s, (py - 0.03) * s, s * 0.026, 0, 7);
    c.fill();
  }
  c.restore();
}
function stamp(c, x, y, s) {
  const [w, h] = [s * 0.8, s];
  c.save();
  c.translate(x, y);
  c.rotate(0.05);
  c.fillStyle = '#ffffff';
  c.shadowColor = '#5a402a50';
  c.shadowBlur = s * 0.05;
  c.fillRect(0, 0, w, h);
  c.shadowBlur = 0;
  // 切手のふちの、ぎざぎざ
  c.fillStyle = '#fff6e2';
  for (let i = 0; i <= 8; i++) for (const yy of [0, h]) c.beginPath(), c.arc((i / 8) * w, yy, s * 0.03, 0, 7), c.fill();
  for (let i = 0; i <= 10; i++) for (const xx of [0, w]) c.beginPath(), c.arc(xx, (i / 10) * h, s * 0.03, 0, 7), c.fill();
  c.fillStyle = '#1d3f7a';
  c.fillRect(w * 0.12, h * 0.1, w * 0.76, h * 0.8);
  c.fillStyle = '#eef4ff';
  c.fillRect(w * 0.12, h * 0.78, w * 0.76, h * 0.12);
  for (const [top, half] of [[0.24, 0.16], [0.38, 0.23], [0.53, 0.3]]) {
    c.fillStyle = '#2f8a55';
    c.beginPath();
    c.moveTo(w * 0.5, h * top);
    c.lineTo(w * (0.5 + half), h * (top + 0.25));
    c.lineTo(w * (0.5 - half), h * (top + 0.25));
    c.fill();
  }
  c.fillStyle = '#ffd050';
  c.beginPath();
  for (let i = 0; i < 10; i++) c.lineTo(w * 0.5 + Math.sin((i * Math.PI) / 5) * s * (i % 2 ? 0.03 : 0.07), h * 0.23 - Math.cos((i * Math.PI) / 5) * s * (i % 2 ? 0.03 : 0.07));
  c.fill();
  c.restore();
}

// src=とれた写真(canvas) kind=フレーム。できあがりの canvas を返す
export async function framed(src, kind, date = new Date()) {
  if (kind === 'none') return src;
  const title = t('docTitle');
  const when = day(date);
  // 文字の形が届いていなければ待つ(届かなくても、別の文字で書く)
  await Promise.race([
    Promise.all([document.fonts.load(HAND.replace('$', 40), title + when), document.fonts.load(FRAKTUR.replace('$', 40), 'Frohe Weihnachten')]).catch(() => {}),
    new Promise((ok) => setTimeout(ok, 2500)),
  ]);
  const [w, h] = [src.width, src.height];
  const u = Math.min(w, h);
  const cv = document.createElement('canvas');
  const c = cv.getContext('2d');
  const size = (side, low) => {
    cv.width = Math.round(w + side * 2);
    cv.height = Math.round(h + side + low);
  };
  if (kind === 'date') {
    size(0, 0);
    c.drawImage(src, 0, 0);
    c.shadowColor = '#000000c0';
    c.shadowBlur = u * 0.012;
    c.fillStyle = '#ffc25c';
    write(c, when, HAND, u * 0.055, w - u * 0.045, h - u * 0.06, w * 0.8, 'right');
  } else if (kind === 'instant') {
    const m = Math.round(u * 0.06);
    const low = Math.round(u * 0.24);
    size(m, low);
    c.fillStyle = '#fcfaf5';
    c.fillRect(0, 0, cv.width, cv.height);
    c.drawImage(src, m, m);
    c.strokeStyle = '#00000030';
    c.lineWidth = u * 0.003;
    c.strokeRect(m, m, w, h);
    c.fillStyle = '#2b3352';
    write(c, title, HAND, u * 0.066, cv.width / 2, m + h + low * 0.38, w * 0.92);
    c.fillStyle = '#8a5a4a';
    write(c, when, HAND, u * 0.046, cv.width / 2, m + h + low * 0.73, w * 0.8);
  } else {
    const m = Math.round(u * 0.085);
    const low = Math.round(u * 0.3);
    size(m, low);
    const [W, H] = [cv.width, cv.height];
    c.fillStyle = '#fff6e2';
    c.fillRect(0, 0, W, H);
    // ふちの、赤と緑のななめのしま
    const band = u * 0.028;
    c.save();
    c.beginPath();
    c.rect(0, 0, W, H);
    c.rect(band, band, W - band * 2, H - band * 2);
    c.clip('evenodd');
    const step = u * 0.06;
    for (let i = 0, x = -H; x < W; x += step, i++) {
      c.fillStyle = ['#b3202c', '#fff6e2', '#2f7d4f', '#fff6e2'][i % 4];
      c.beginPath();
      c.moveTo(x, H);
      c.lineTo(x + step, H);
      c.lineTo(x + step + H, 0);
      c.lineTo(x + H, 0);
      c.fill();
    }
    c.restore();
    c.drawImage(src, m, m);
    c.strokeStyle = '#d2a24a';
    c.lineWidth = u * 0.007;
    c.strokeRect(m - u * 0.008, m - u * 0.008, w + u * 0.016, h + u * 0.016);
    twig(c, m * 0.75, m * 0.75, u * 0.15, Math.PI / 4);
    twig(c, W - m * 0.75, m * 0.75, u * 0.15, (Math.PI * 3) / 4);
    const s = low * 0.7;
    const right = W - m - s * 0.8;
    const room = right - m - s * 0.56; // 消印の手前まで
    c.fillStyle = '#a81e2b';
    write(c, 'Frohe Weihnachten', FRAKTUR, u * 0.135, m, m + h + low * 0.36, room, 'left');
    c.fillStyle = '#3c4a3f';
    write(c, title, HAND, u * 0.04, m, m + h + low * 0.6, room, 'left');
    write(c, when, HAND, u * 0.04, m, m + h + low * 0.77, room, 'left');
    stamp(c, right, m + h + low * 0.1, s);
    // 消印
    c.save();
    c.translate(right - s * 0.24, m + h + low * 0.6);
    c.rotate(-0.2);
    c.strokeStyle = c.fillStyle = '#26345fb0';
    c.lineWidth = u * 0.004;
    for (const r of [0.27, 0.19]) c.beginPath(), c.arc(0, 0, s * r, 0, 7), c.stroke();
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      for (let x = 0; x <= 12; x++) c.lineTo(s * (0.29 + x * 0.045), s * (i * 0.075 + Math.sin(x * 1.1) * 0.018));
      c.stroke();
    }
    const dd = `${date.getDate()}.${date.getMonth() + 1}.`;
    write(c, dd, HAND, s * 0.13, 0, 0, s * 0.3);
    c.restore();
  }
  return cv;
}
