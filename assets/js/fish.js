// 금붕어. 홈과 글 목록과 소개가 모두 같은 입체(fish3d.js)를 쓴다. 입체를 못 그리는 기기에서는 같은 윤곽의 망점 그림으로 대신한다.
import { rng, clamp } from './street.js';
import { shoot, CELL } from './fish3d.js';

const TAU = Math.PI * 2;
export const FISH = { w: 132, h: 92 };
const FRAMES = 20, RATIO = FISH.h / FISH.w;

function sideFish(c, ph) {
  const s = Math.sin(ph), k = Math.cos(ph);
  const shape = (d, a) => { c.beginPath(); c.moveTo(d[0], d[1]); for (let i = 2; i < d.length; i += 4) c.quadraticCurveTo(d[i], d[i + 1], d[i + 2], d[i + 3]); c.closePath(); c.fillStyle = `rgba(255,0,0,${a})`; c.fill(); };
  // 꼬리 두 갈래
  shape([60, 49, 46, 40 + s * 2, 30, 35 + s * 4, 14, 30 + s * 6, 4 + k, 37 + s * 7, 8, 49 + s * 7, 26, 49 + s * 4, 38, 53 + s * 3, 48, 58 + s], 1);
  shape([60, 54, 46, 60, 42, 70 + s * 3, 38, 82 + s * 4, 33 + k * 2, 90 + s * 4, 46, 89 + s * 4, 56, 84 + s * 3, 60, 72 + s, 72, 60], 0.94);
  // 몸과 등지느러미
  shape([59, 52, 62, 40, 66, 30, 68, 20, 73, 12 + s, 82, 24, 96, 32, 112, 34, 125, 46, 127, 58, 114, 64, 98, 70, 80, 66, 66, 64, 59, 54], 1);
  // 배지느러미
  shape([78, 66, 72, 76, 64, 80 + s * 2, 72, 84 + s * 2, 80, 76, 86, 82 - s, 90, 90 - s * 2, 94, 80 - s, 92, 68], 0.9);
  shape([104, 66, 103, 76, 108, 84 + k, 114, 78 + k, 114, 64], 0.9);
  // 등을 따라 난 쐐기 모양 빛과 꼬리 밑동의 틈
  c.globalCompositeOperation = 'destination-out';
  shape([72, 42, 82, 34, 93, 30, 103, 31, 106, 38, 105, 43, 99, 44, 95, 38, 88, 38, 80, 39, 72, 42], 1);
  shape([70, 60, 74, 48, 73, 42, 78, 50, 74, 62], 1);
  c.globalCompositeOperation = 'source-over';
}

/* 원본을 45도 격자로 읽어 망점으로 찍는다 */
function halftone(src, cell, scale, color) {
  const { w, h } = FISH, q = src.width / w, d = src.getContext('2d').getImageData(0, 0, src.width, src.height).data;
  const out = document.createElement('canvas'); out.width = w * scale; out.height = h * scale;
  const o = out.getContext('2d'); o.scale(scale, scale); o.fillStyle = color;
  const step = cell * Math.SQRT1_2, off = [[0, 0], [-0.3, 0], [0.3, 0], [0, -0.3], [0, 0.3]];
  for (let j = 0; j * step < h + step; j++) for (let i = j & 1; i * step < w + step; i += 2) {
    const x = i * step, y = j * step; let v = 0;
    for (const [a, b] of off) { const sx = Math.round((x + a * cell) * q), sy = Math.round((y + b * cell) * q); if (sx >= 0 && sy >= 0 && sx < src.width && sy < src.height) { const k = (sy * src.width + sx) * 4; v += (d[k] / 255) * (d[k + 3] / 255); } }
    v /= 5; if (v < 0.06) continue;
    o.beginPath(); o.arc(x, y, cell * 0.56 * Math.sqrt(v), 0, TAU); o.fill();
  }
  return out;
}

const cache = {};
function flatFish(i, color = '#0b0c0d', scale = 3) {
  i = ((i % FRAMES) + FRAMES) % FRAMES;
  const key = `${i}${color}${scale}`; if (cache[key]) return cache[key];
  const q = 2, src = document.createElement('canvas'); src.width = FISH.w * q; src.height = FISH.h * q;
  const c = src.getContext('2d', { willReadFrequently: true }); c.scale(q, q);
  sideFish(c, (i / FRAMES) * TAU);
  return (cache[key] = halftone(src, 4.1, scale, color));
}

/* 멈춰 있는 그림: 글 목록, 소개, 배너. i는 헤엄치는 순서 */
const grain = (size, dpr) => Math.max(size * CELL, 3.2 * dpr); // 작은 금붕어는 점이 뭉치지 않게
let INK = '#0b0c0d'; // 밤에는 밝은 점으로 찍는다
export const setInk = (c) => { INK = c; };
export function portrait(c, i, { x, y, size, coat = 0, dpr = 1 }) {
  const a = (i / FRAMES) * TAU, s = shoot({ size, coat, cell: grain(size, dpr), yaw: -0.3 + Math.sin(a) * 0.2, beat: a, ink: INK });
  if (s) c.drawImage(s.canvas, 0, 0, s.px, s.px, x - s.px / 2, y - s.px / 2, s.px, s.px);
  else c.drawImage(flatFish(i, INK), x - size / 2, y - (size * RATIO) / 2, size, size * RATIO);
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (dt, k) => 1 - Math.exp(-dt * k);

/* 물속을 앞뒤로도 헤엄친다. turn은 위에서 본 방향(0이면 오른쪽, 90도면 이쪽으로 다가온다), z는 깊이다.
   꼬리를 한 번 차고 미끄러지다가 다시 차고, 돌 때는 몸을 휜다 */
export class Fish {
  // dir: 1이면 오른쪽을 보고 시작한다. boxes: 선택 영역 칸(몸길이 비율)
  constructor({ x, y, size = 200, dir = 1, seed = 1, home = null, boxes = [], coat = 0 }) {
    const r = rng(seed * 7919);
    Object.assign(this, { x, y, size, seed, home, coat, random: r });
    this.turn = (dir > 0 ? 0 : Math.PI) + (r() - 0.5) * 0.9; this.side = dir; this.spin = 0; this.nose = 0; this.bank = 0; this.flex = 0; this.eat = 0;
    this.z = (r() - 0.5) * size * 0.6; this.deep = size; this.v = 20; this.vx = dir * 20; this.vy = 0;
    this.kick = 0.6; this.next = r() * 1.5; this.phase = r() * TAU; this.clock = r() * 100; this.goal = null; this.wait = 0; this.shy = 0;
    this.boxes = boxes.map((b, n) => ({ ...b, cw: b.w, jx: 0, jy: 0, next: 1.5 + n * 1.3 + r() * 2, pull: 7 - n * 1.6 }));
    for (const b of this.boxes) [b.x, b.y] = this.spot(b);
  }

  get near() { return 1 + (this.z / this.deep) * 0.2; } // 가까우면 크고 멀면 작다

  spot(b) { const S = this.size * this.near; return [this.x + Math.cos(this.turn) * b.ax * S + b.jx, this.y + (b.ay - Math.sin(this.nose) * b.ax) * S + b.jy]; }

  // 다음에 갈 곳: 좌우로 멀고 다른 금붕어가 없는 쪽, 깊이는 지금의 반대쪽
  // 그 자리가 다른 금붕어와 얼마나 먼지 (두 몸 크기의 평균을 1로 잰다)
  room(x, y, others) {
    let gap = 9;
    for (const o of others) {
      if (o === this) continue; const s = (this.size + o.size) / 2;
      gap = Math.min(gap, Math.hypot(x - o.x, (y - o.y) * 1.25) / s, o.goal ? Math.hypot(x - o.goal.x, (y - o.goal.y) * 1.25) / s : 9);
    }
    return gap;
  }

  roam(b, D, others) {
    const r = this.random; let best = null, top = -1e9;
    for (let n = 0; n < 14; n++) {
      const x = b.x0 + r() * (b.x1 - b.x0), y = b.y0 + r() * (b.y1 - b.y0);
      const s = Math.min(this.room(x, y, others), 2.6) * 3 + (Math.abs(x - this.x) / (b.x1 - b.x0 + 1)) * 0.8 + r() * 0.25;
      if (s > top) { top = s; best = { x, y }; }
    }
    if (r() < 0.4) { // 위아래로 크게: 아래로 내려갈 때는 이쪽으로 다가오고, 올라갈 때는 멀어진다 (그쪽이 비어 있을 때만)
      const down = this.y < (b.y0 + b.y1) / 2, y = down ? b.y1 - r() * (b.y1 - b.y0) * 0.25 : b.y0 + r() * (b.y1 - b.y0) * 0.25, x = clamp(this.x + (r() - 0.5) * this.size, b.x0, b.x1);
      if (Math.abs(y - this.y) > this.size * 0.5 && this.room(x, y, others) > Math.min(1.5, this.room(best.x, best.y, others) * 0.8)) { this.goal = { x, y, z: (down ? 1 : -1) * D * (0.6 + 0.4 * r()) }; this.wait = 4 + r() * 4; return; }
    }
    this.goal = { ...best, z: (this.z > 0 ? -1 : 1) * D * (0.25 + 0.75 * r()) }; this.wait = 4 + r() * 5;
  }

  step(dt, zone, food, others, pointer) {
    const S = this.size, q = this.home ? { ...zone, ...this.home } : zone, r = this.random;
    const mx = Math.min(S * 0.42, (q.x1 - q.x0) / 2), my = Math.min(S * 0.36, (q.y1 - q.y0) / 2), b = { x0: q.x0 + mx, x1: q.x1 - mx, y0: q.y0 + my, y1: q.y1 - my };
    const D = this.deep = Math.min(S * 0.9, (b.x1 - b.x0) * 0.55 + S * 0.2);
    this.clock += dt; this.wait -= dt; this.next -= dt;
    const out = this.x < b.x0 - 8 || this.x > b.x1 + 8 || this.y < b.y0 - 8 || this.y > b.y1 + 8;

    let meal = null, best = 1e9;
    for (const f of food) { const d = Math.hypot(f.x - this.x, f.y - this.y); if (d < best) { best = d; meal = f; } }
    // 놀라면 반대쪽으로 달아난다
    if (!meal && pointer && pointer.fast > 0.25 && this.kick < 0.7) {
      const dx = this.x - pointer.x, dy = this.y - pointer.y;
      if (Math.hypot(dx, dy) < S * 0.7) { this.goal = { x: clamp(this.x + (Math.sign(dx) || 1) * S * 1.4, b.x0, b.x1), y: clamp(this.y + dy * 0.8, b.y0, b.y1), z: -D * 0.8 }; this.wait = 2.4; this.kick = 1.1; this.next = 0.9; }
    }
    let want, rate, ax, ay, tail = 0;
    if (meal) {
      // 밥: 입이 닿는 쪽에 몸을 대고 옆으로 선다
      // 입을 밥의 어느 쪽에 댈지: 밥이 바로 위아래에 있을 때 매 프레임 바꾸면 몸을 파르르 떨므로, 옆으로 꽤 벗어났을 때만 바꾼다
      const dx = meal.x - this.x; if (!this.eat || Math.abs(dx) > S * 0.3) this.eat = Math.sign(dx) || this.side; const side = this.eat;
      const gx = meal.x - side * S * 0.45 - this.x, gy = meal.y - S * 0.04 - this.y;
      const far = Math.hypot(gx, gy) > S * 0.55; rate = 4.5; this.goal = null;
      if (far) {
        const dz = (gy > S * 0.3 ? 1 : gy < -S * 0.3 ? -0.6 : 0) * Math.min(1, Math.abs(gy) / (S * 1.5)) * D * 0.7 - this.z, sp = Math.min(55 + S * 0.2, Math.hypot(gx, gy) * 1.6);
        // 밥이 거의 바로 위아래면 방향은 그대로 두고 고개만 든다(방향을 쫓다 보면 좌우로 떤다)
        const hz = Math.hypot(gx, dz * 0.8), hold = clamp((hz - S * 0.15) / (S * 0.3), 0, 1);
        want = this.turn + wrap(Math.atan2(dz * 0.8, gx) - this.turn) * hold; this.nose += (clamp(Math.atan2(-gy, Math.abs(gx) * 0.6 + S * 0.15), -1.05, 1.05) - this.nose) * ease(dt, 4);
        ax = Math.cos(this.turn) * Math.cos(this.nose) * sp; ay = -Math.sin(this.nose) * sp; this.z = clamp(this.z + Math.sin(this.turn) * Math.cos(this.nose) * sp * dt, -D, D); tail = Math.min(1, sp / 120);
      } else {
        want = side > 0 ? 0 : Math.PI; ax = clamp(gx * 1.6, -50 - S * 0.18, 50 + S * 0.18); ay = clamp(gy * 1.6, -80, 80); tail = Math.min(1, Math.hypot(ax, ay) / 120);
        this.z *= Math.exp(-dt * 2.4); this.nose += (clamp(-ay / 260, -0.35, 0.35) - this.nose) * ease(dt, 4);
      }
      this.kick = Math.max(this.kick, tail * 0.5); this.v = Math.hypot(this.vx, this.vy);
      const mouth = this.x + Math.cos(this.turn) * S * 0.45;
      if (Math.cos(this.turn) * side > 0.6 && Math.abs(meal.x - mouth) < S * 0.12 && Math.abs(gy) < S * 0.12) meal.eaten = true;
    } else {
      const g = this.goal; this.eat = 0;
      if (!g || this.wait < 0 || Math.hypot(g.x - this.x, g.y - this.y) < S * 0.25) this.roam(b, D, others);
      // 다른 금붕어와 너무 가까워졌는데 그쪽으로 가고 있으면 다른 곳을 고른다
      let near = null, nd = 9; this.shy -= dt;
      for (const o of others) { if (o === this) continue; const d = Math.hypot(this.x - o.x, (this.y - o.y) * 1.25) / ((S + o.size) / 2); if (d < nd) { nd = d; near = o; } }
      if (near && nd < 1.2 && this.shy < 0 && !out) {
        const h = this.goal, toward = (h.x - this.x) * (near.x - this.x) + (h.y - this.y) * (near.y - this.y) > 0;
        if (toward || nd < 0.85 || this.room(h.x, h.y, others) < 1.1) { this.roam(b, D, others); this.shy = 2 + r() * 1.5; }
      }
      const gx = this.goal.x - this.x, gy = this.goal.y - this.y, gz = this.goal.z - this.z;
      want = Math.atan2(gz * 0.8, gx) + Math.sin(this.clock * 0.7 + this.seed) * 0.22; rate = 0.5 + 0.8 * Math.min(1, this.kick);
      // 차고, 미끄러지고
      if (this.next < 0) { this.kick = 0.6 + r() * 0.4; this.next = (out ? 0.9 : 1.6) + r() * (out ? 0.6 : 2.4); }
      this.kick *= Math.exp(-dt * 1.3); this.v += (this.kick * (52 + S * 0.26) - this.v * 1.1) * dt; this.v = Math.max(this.v, 6 + S * 0.02);
      // 위아래로는 몸을 기울여서 간다(몸은 수평인 채 미끄러지지 않는다)
      this.nose += (clamp(Math.atan2(-gy, Math.hypot(gx, gz) * 0.7 + S * 0.2), -1, 1) - this.nose) * ease(dt, 1.8);
      ax = Math.cos(this.turn) * Math.cos(this.nose) * this.v; ay = -Math.sin(this.nose) * this.v + (out ? clamp(gy * 0.2, -45, 45) : 0);
      this.z = clamp(this.z + Math.sin(this.turn) * Math.cos(this.nose) * this.v * dt, -D, D);
      // 겹치면 위아래로 비켜 준다. 작은 쪽이 더 많이 비킨다
      if (near && nd < 1 && !out) {
        const dx = this.x - near.x, dy = this.y - near.y, l = Math.hypot(dx, dy) || 1, p = 34 * (1 - nd) * (near.size / (S + near.size)) * 2;
        ax += (dx / l) * p; ay += (dy / l) * p * 0.8;
      }
      for (const o of others) {
        const w = (S + o.size) * 0.46, h = (S + o.size) * 0.36, dx = this.x - o.x, dy = this.y - o.y; if (o === this || out || Math.abs(dx) > w || Math.abs(dy) > h) continue;
        const push = 170 * (1 - Math.abs(dx) / w) ** 0.5 * (1 - Math.abs(dy) / h) * (o.size / (S + o.size)); ay += (dy < 0 ? -1 : 1) * push; ax += (dx < 0 ? -1 : 1) * push * 0.5;
      }
    }
    this.spin += (clamp(wrap(want - this.turn) * (meal ? 5 : 1.7), -rate, rate) - this.spin) * ease(dt, meal ? 9 : 3.5); this.turn = wrap(this.turn + this.spin * dt);
    this.flex += (clamp(this.spin * 0.3, -0.5, 0.5) - this.flex) * ease(dt, 3); // 몸 휨은 천천히 따라간다
    this.bank += (clamp(this.spin * 0.16 - this.nose * Math.sin(this.turn) * 0.25, -0.4, 0.4) - this.bank) * ease(dt, 3);
    const e = ease(dt, 5); this.vx += (ax - this.vx) * e; this.vy += (ay - this.vy) * e; this.x += this.vx * dt; this.y += this.vy * dt;
    this.phase += dt * (1.7 + 4.2 * Math.min(1.1, this.kick) + 2.4 * tail) * (1 + 24 / S);
    const c = Math.cos(this.turn); if (Math.abs(c) > 0.25) this.side = Math.sign(c);
    // 선택 영역은 조금 늦게 따라오고, 가끔 잡는 자리를 고친다
    for (const x of this.boxes) {
      x.next -= dt;
      if (x.next < 0) { x.next = 2 + r() * 3.5; x.jx = (r() - 0.5) * S * 0.1; x.jy = (r() - 0.5) * S * 0.1; }
      const [tx, ty] = this.spot(x), k = ease(dt, x.pull); x.x += (tx - x.x) * k; x.y += (ty - x.y) * k; x.cw += (x.w * (0.55 + 0.45 * Math.abs(c)) - x.cw) * k;
    }
  }

  // 이쪽이나 저쪽을 볼수록(위아래로 갈 때 그렇다) 옆으로 치는 꼬리가 화면에서 그대로 보이므로 덜 친다
  face() { return 1 - 0.76 * Math.abs(Math.sin(this.turn)); }

  draw(c, dpr) {
    const S = this.size * this.near, at = (v) => Math.round(v * dpr) / dpr;
    const s = shoot({ ink: INK, size: S * dpr, coat: this.coat, cell: grain(this.size * dpr, dpr), yaw: -this.turn, view: 0.07 + Math.sin(this.clock * 0.43 + this.seed * 3) * 0.05, nose: this.nose, bank: this.bank, bend: this.flex, beat: this.phase, sway: (0.42 + 0.38 * Math.min(1.1, this.kick)) * this.face() });
    if (s) { const w = s.px / dpr; c.drawImage(s.canvas, 0, 0, s.px, s.px, at(this.x - w / 2), at(this.y - w / 2), w, w); return; }
    const k = Math.cos(this.turn), face = Math.abs(k) < 0.14 ? this.side * 0.14 : k;
    c.save(); c.translate(this.x, this.y); c.rotate(-this.nose * this.side); c.scale(face, 1);
    c.drawImage(flatFish(Math.floor((this.phase / TAU) * FRAMES), INK), -S / 2, (-S * RATIO) / 2, S, S * RATIO);
    c.restore();
  }
}
