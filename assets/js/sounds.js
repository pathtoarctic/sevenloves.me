// 파일 없이 브라우저에서 바로 만드는 두 가지 소리. synth:rain, synth:tank
import { rng } from './street.js';

const RATE = 32000;
function wav(ch) {
  const n = ch[0].length, b = new DataView(new ArrayBuffer(44 + n * 4));
  const s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); b.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true);
  b.setUint32(24, RATE, true); b.setUint32(28, RATE * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * 4, true);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) { b.setInt16(o, Math.max(-1, Math.min(1, ch[c][i])) * 32000, true); o += 2; }
  return new Blob([b.buffer], { type: 'audio/wav' });
}
function noise(n, r, lo, hi, gain) {
  // 두 번 거른 잡음: hi 아래만 남기고 lo 아래는 뺀다
  const a = 1 - Math.exp((-2 * Math.PI * hi) / RATE), b = 1 - Math.exp((-2 * Math.PI * lo) / RATE);
  const out = new Float32Array(n); let l = 0, l2 = 0, h = 0;
  for (let i = 0; i < n; i++) { l += a * (r() * 2 - 1 - l); l2 += a * (l - l2); h += b * (l2 - h); out[i] = (l2 - h) * gain; }
  return out;
}
function seam(x, fade) { // 처음과 끝을 이어 붙인다
  const n = x.length - fade, out = x.slice(0, n);
  for (let i = 0; i < fade; i++) { const t = i / fade; out[i] = x[i] * Math.sqrt(t) + x[n + i] * Math.sqrt(1 - t); }
  return out;
}
const MAKE = {
  rain(sec) {
    const n = (sec + 1) * RATE, r = rng(7);
    return [0, 1].map((c) => {
      const x = noise(n, r, 500, 5200, 0.5), low = noise(n, r, 60, 260, 0.9);
      for (let i = 0; i < n; i++) x[i] = (x[i] + low[i]) * (0.82 + 0.18 * Math.sin((i / RATE) * 0.37 + c));
      for (let k = 0; k < sec * 46; k++) { // 차양에 떨어지는 굵은 방울
        const at = Math.floor(r() * (n - 4000)), f = 420 + r() * 1500, g = 0.02 + r() ** 3 * 0.2, d = 380 + r() * 900;
        for (let i = 0; i < d * 5 && at + i < n; i++) x[at + i] += Math.sin((2 * Math.PI * f * i) / RATE) * Math.exp(-i / d) * g;
      }
      return seam(x, RATE);
    });
  },
  tank(sec) {
    const n = (sec + 1) * RATE, r = rng(23);
    return [0, 1].map(() => {
      const x = noise(n, r, 300, 1500, 0.42);
      for (let i = 0; i < n; i++) { const t = i / RATE; x[i] = x[i] * (0.8 + 0.2 * Math.sin(t * 1.9)) + 0.035 * Math.sin(2 * Math.PI * 100 * t) + 0.02 * Math.sin(2 * Math.PI * 200 * t); }
      let at = 0;
      while (at < n - 8000) { // 여과기에서 올라오는 거품
        at += Math.floor((0.02 + r() ** 2 * 0.28) * RATE);
        const f = 320 + r() * 620, d = Math.floor((0.03 + r() * 0.06) * RATE), g = 0.05 + r() * 0.16; let ph = 0;
        for (let i = 0; i < d && at + i < n; i++) { const t = i / d; ph += (2 * Math.PI * f * (1 + t * 0.85)) / RATE; x[at + i] += Math.sin(ph) * Math.sin(Math.PI * t) ** 1.4 * g; }
      }
      return seam(x, RATE);
    });
  },
};
const made = {};
export const synth = (name) => (made[name] ??= URL.createObjectURL(wav((MAKE[name] || MAKE.rain)(60))));
