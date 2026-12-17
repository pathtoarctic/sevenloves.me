// 방명록(漂流瓶): 핵이 떨어져 아무도 살 수 없게 된 격벽 바깥, 데드존의 바다에 편지를 담은 병을 던진다.
// 바다 그림은 흑백 망점(먹 인쇄). 물은 멈춰 있고 병만 천천히 떠 있다.
// 글은 Supabase에 쌓인다(supabase/guestbook.sql). 주소와 공개 키가 없으면 던지는 모습만 보여 주고 저장은 하지 않는다.
import { $, esc, store } from './util.js';
import { linked, seaGet, seaToken, seaDrop } from './owner.js';

const TAU = Math.PI * 2, INK = '#0b0c0d', PALE = '#eceeed';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const HZ = 0.4, WALL = 0.775; // 수평선, 격벽 윗선(높이에 대한 비율)
// 깊이 d(0 = 격벽 바로 너머, 1 = 수평선)에서의 자리와 크기
const spot = (x, d) => ({ x, y: WALL - 0.04 - (WALL - 0.06 - HZ) * Math.pow(d, 0.8), s: 1 - 0.66 * d });
const NAME = 'gf-bottle-name', DRAFT = 'gf-bottle-draft'; // NAME: 예전에 이름을 기억해 두던 자리(이제 비워 둔다)
// 쓰던 편지는 이 탭에만 잠깐 둔다(창 크기가 바뀌어 화면을 다시 그리거나 다른 칸에 다녀와도 남게)
const draft = { get: () => { try { return sessionStorage.getItem(DRAFT) || ''; } catch { return ''; } }, set: (v) => { try { v ? sessionStorage.setItem(DRAFT, v) : sessionStorage.removeItem(DRAFT); } catch {} } };

/* ── 병 그림 ── */
// 바다와 같은 망점 인쇄: 회색으로 칠한 병을 칸마다 점 하나로 다시 찍고, 또렷한 먹선을 두른다.
// 모양은 사용자가 준 사진을 따른다: 목이 긴 투명한 유리병, 테두리 진 입구, 거친 코르크, 속에는 구겨진 종이를 느슨하게 만 편지(끈 없음, 끝이 펼쳐지며 말려 있다).
// 단위 칸은 가로 100 × 세로 40, 병목이 오른쪽. 그리는 크기는 화면에 보이는 크기 그대로라 점이 뭉개지지 않는다.
const glass = (g) => {
  g.moveTo(8, 8.5); g.lineTo(52, 8.5); g.bezierCurveTo(60, 8.5, 63, 15.6, 71, 15.6); g.lineTo(87.5, 15.6);
  g.lineTo(87.5, 14.6); g.quadraticCurveTo(87.5, 13.8, 88.3, 13.8); g.lineTo(91.6, 13.8); g.quadraticCurveTo(92.4, 13.8, 92.4, 14.6);
  g.lineTo(92.4, 25.4); g.quadraticCurveTo(92.4, 26.2, 91.6, 26.2); g.lineTo(88.3, 26.2); g.quadraticCurveTo(87.5, 26.2, 87.5, 25.4); g.lineTo(87.5, 24.4);
  g.lineTo(71, 24.4); g.bezierCurveTo(63, 24.4, 60, 31.5, 52, 31.5); g.lineTo(8, 31.5); g.quadraticCurveTo(3, 31.5, 3, 26.5); g.lineTo(3, 13.5); g.quadraticCurveTo(3, 8.5, 8, 8.5); g.closePath();
};
const cork = (g) => { g.moveTo(91, 15.2); g.lineTo(97.4, 14.4); g.quadraticCurveTo(99.2, 14.6, 99.5, 16.8); g.lineTo(99.1, 18.6); g.lineTo(99.6, 20.6); g.lineTo(99.2, 23.2); g.quadraticCurveTo(99.2, 25.4, 97.4, 25.6); g.lineTo(91, 24.8); g.closePath(); };
const wax = (g) => { g.moveTo(86, 12.6); g.bezierCurveTo(89.6, 9.8, 97.6, 10.2, 99.4, 14.6); g.bezierCurveTo(100.6, 19.5, 99.6, 25.2, 96, 27.4); g.bezierCurveTo(94.6, 28.4, 94.2, 31.6, 92.6, 31.4); g.bezierCurveTo(91.2, 31.2, 91.4, 28.6, 89.6, 28.2); g.bezierCurveTo(88, 27.9, 86.2, 27.6, 85.8, 25.6); g.closePath(); };
// 구겨서 느슨하게 만 편지: 병 바닥에 비스듬히 누워 있고, 병목 쪽 끝은 겉장이 들려 말려 나온다
const atRoll = (g) => { g.translate(29, 21.6); g.rotate(-0.09); };
const roll = (g) => {
  g.moveTo(-19, -5.6); g.quadraticCurveTo(-12, -6.2, -5, -5.7); g.quadraticCurveTo(2, -5.2, 9, -6); g.quadraticCurveTo(13, -6.4, 16, -6);
  g.bezierCurveTo(18.8, -5.6, 19.6, -2, 19.4, 0.4); g.bezierCurveTo(19.2, 3.4, 18.4, 5.8, 15.8, 6);
  g.quadraticCurveTo(9, 6.6, 2, 5.9); g.quadraticCurveTo(-5, 5.3, -12, 6.2); g.quadraticCurveTo(-16, 6.6, -19, 5.8);
  g.bezierCurveTo(-20.6, 4.4, -19.6, 2.2, -20.4, 0.2); g.bezierCurveTo(-21, -2, -19.8, -3.6, -19, -5.6); g.closePath();
};
const face = (g) => g.ellipse(16.4, 0, 2.6, 5.9, 0, 0, TAU); // 병목 쪽 끝: 말린 단면
const lip = (g) => { g.moveTo(14.5, -6.1); g.bezierCurveTo(17.5, -8.4, 21.4, -7.8, 21.8, -4.6); g.bezierCurveTo(22, -2.4, 20.4, -1.2, 19.4, -2.2); g.bezierCurveTo(20.6, -3.2, 20.4, -5.6, 18.4, -5.8); g.closePath(); }; // 겉장 끝이 들려 바깥으로 말린 자리
const edge = (g) => { g.moveTo(-18.2, 4.2); g.bezierCurveTo(-8, 2.6, 3, -2.4, 14.5, -6.1); }; // 겉장 끝자락: 비스듬히 감겨 올라간다
const band = (g, y0, y1, stops) => { const s = g.createLinearGradient(0, y0, 0, y1); for (const [o, c] of stops) s.addColorStop(o, c); return s; };
// look: 처음부터 떠 있던 병의 모양. 'seven'은 세븐의 병(검은 유리에 코르크, 속의 편지가 희미하게 비친다),
// 'frost'는 린다이위의 병(잿빛 간유리라 편지는 흐릿하게만 비치고, 병목에 끈을 두 번 감아 묶었다. 굵은 먹선 밖에 흰 테)
export function drawBottle(c, w, sealed, flip = false, look = '') {
  const tint = look === 'seven', frost = look === 'frost';
  w = Math.max(8, w); const u = w / 100, dpr = Math.min(2, devicePixelRatio || 1);
  c.width = Math.max(2, Math.round(w * dpr)); c.height = Math.max(2, Math.round(w * 0.4 * dpr));
  const unit = (g) => g.setTransform(flip ? -dpr * u : dpr * u, 0, 0, dpr * u, flip ? c.width : 0, 0);
  const shape = (g) => { g.beginPath(); glass(g); sealed ? wax(g) : cork(g); };
  // 1) 회색 병
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
  const g = o.getContext('2d', { willReadFrequently: true }); unit(g);
  g.beginPath(); glass(g);
  g.fillStyle = band(g, 8.5, 31.5, sealed || tint
    ? [[0, '#3c4143'], [0.13, '#666c6e'], [0.21, '#9ba0a2'], [0.31, '#474d50'], [0.78, '#2c3133'], [1, '#1c2022']]
    : frost ? [[0, '#6f7577'], [0.12, '#9aa0a2'], [0.22, '#c4c8c9'], [0.32, '#858b8d'], [0.78, '#70767a'], [1, '#565c5f']]
    : [[0, '#a3a8aa'], [0.08, '#dcdfdf'], [0.17, '#fbfbfb'], [0.28, '#eceeed'], [0.62, '#e4e6e6'], [0.86, '#c9cdce'], [0.95, '#a6abad'], [1, '#868c8f']]);
  g.fill();
  // 유리 두께: 테두리 안쪽과 두꺼운 바닥이 어둡게 비친다
  g.save(); g.beginPath(); glass(g); g.clip();
  if ('filter' in g) g.filter = `blur(${(0.9 * u * dpr).toFixed(2)}px)`;
  g.strokeStyle = sealed || tint ? 'rgba(10,12,13,.5)' : 'rgba(70,76,79,.55)'; g.lineWidth = 3.2; g.beginPath(); glass(g); g.stroke();
  g.fillStyle = 'rgba(70,76,79,.3)'; g.fillRect(3, 8.5, 3.6, 23);
  g.filter = 'none'; g.restore();
  // 편지
  g.save(); atRoll(g); g.beginPath(); roll(g);
  if (sealed || tint) { g.globalAlpha = sealed ? 0.2 : 0.55; g.fillStyle = '#c9cdce'; g.fill(); g.globalAlpha = 1; }
  else if (frost) { if ('filter' in g) g.filter = `blur(${(1.8 * u * dpr).toFixed(2)}px)`; g.fillStyle = 'rgba(214,218,219,.55)'; g.fill(); g.filter = 'none'; }
  else {
    g.fillStyle = band(g, -6.4, 6.4, [[0, '#bdb8ae'], [0.15, '#e0dcd3'], [0.45, '#d1cdc4'], [0.8, '#aca89f'], [1, '#8c8881']]); g.fill();
    g.save(); g.clip(); const R = rng(41);
    if ('filter' in g) g.filter = `blur(${(1.2 * u * dpr).toFixed(2)}px)`;
    for (let i = 0; i < 18; i++) { g.fillStyle = R() < 0.3 ? `rgba(250,248,242,${0.25 + R() * 0.3})` : `rgba(70,64,56,${0.14 + R() * 0.2})`; g.beginPath(); g.ellipse(-18 + R() * 35, -5.6 + R() * 11.2, 1 + R() * 2.8, 0.7 + R() * 1.6, R() * 3, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(80,76,68,.5)'; g.lineWidth = 1.6; g.beginPath(); g.translate(0, 0.9); edge(g); g.stroke();
    g.filter = 'none'; g.restore();
    g.beginPath(); face(g); g.fillStyle = '#c9c5bc'; g.fill(); g.beginPath(); lip(g); g.fillStyle = '#ece9e2'; g.fill();
  }
  g.restore();
  g.beginPath(); sealed ? wax(g) : cork(g);
  g.fillStyle = sealed ? band(g, 10, 31, [[0, '#4a4f51'], [0.3, '#2a2e30'], [1, '#141718']]) : band(g, 14.4, 25.6, [[0, '#948e86'], [0.5, '#716b65'], [1, '#4f4a45']]); g.fill();
  if (!sealed) { const R = rng(53); g.fillStyle = 'rgba(30,26,22,.55)'; for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(91.6 + R() * 7.4, 15 + R() * 10, 0.25 + R() * 0.45, 0, TAU); g.fill(); } }
  const d = g.getImageData(0, 0, o.width, o.height).data;
  // 2) 종이색 바탕 위에 망점
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
  x.save(); unit(x); shape(x); x.fillStyle = '#eeefed'; x.fill(); x.clip();
  x.setTransform(1, 0, 0, 1, 0, 0);
  const cell = Math.min(4, Math.max(1.6, w / 24)) * dpr, rowH = cell * 0.87, dots = new Path2D();
  for (let j = 0; j * rowH < c.height + rowH; j++) for (let i = 0; i * cell < c.width + cell; i++) {
    const px = (i + (j % 2) * 0.5) * cell, py = j * rowH, sx = Math.round(px), sy = Math.round(py);
    if (sx >= o.width || sy >= o.height) continue;
    const p = (sy * o.width + sx) * 4; if (d[p + 3] < 90) continue;
    const v = Math.min(1, Math.max(0, (1 - (0.3 * d[p] + 0.59 * d[p + 1] + 0.11 * d[p + 2]) / 255 - 0.05) * 1.2));
    if (v < 0.05) continue;
    const rr = cell * 0.62 * Math.sqrt(v); dots.moveTo(px + rr, py); dots.arc(px, py, rr, 0, TAU);
  }
  x.fillStyle = INK; x.fill(dots);
  x.restore();
  // 3) 또렷한 선: 유리에 비친 흰 줄, 편지의 주름과 말린 끝, 병 테두리
  unit(x); x.lineCap = 'round'; x.lineJoin = 'round';
  const L = (px) => px / u, lw = Math.min(1.9, Math.max(0.9, w / 62));
  x.strokeStyle = PALE; x.globalAlpha = sealed ? 0.7 : 1; x.lineWidth = L(Math.max(1, w / 55));
  x.beginPath(); x.moveTo(9, 11.6); x.lineTo(49, 11.6); x.moveTo(55, 11.2); x.quadraticCurveTo(61, 12.4, 65, 15.4); x.moveTo(72.5, 17.4); x.lineTo(85.6, 17.4); x.stroke();
  x.lineWidth = L(Math.max(0.7, w / 120)); x.beginPath(); x.moveTo(6.2, 13.4); x.lineTo(6.2, 20); x.moveTo(14, 28.6); x.lineTo(42, 28.6); x.stroke(); x.globalAlpha = 1;
  x.strokeStyle = INK;
  if (!sealed && !tint && !frost) {
    x.save(); atRoll(x);
    x.lineWidth = L(lw * 0.6); x.beginPath(); roll(x); x.stroke();
    x.lineWidth = L(lw * 0.5); x.beginPath(); edge(x); x.stroke();
    x.beginPath(); face(x); x.stroke();
    const end = Math.PI * 3.4; x.beginPath(); for (let k = 0; k <= end; k += 0.15) { const r = 0.5 + (k / end) * 4.9, px = 16.4 + r * 0.44 * Math.cos(k), py = r * Math.sin(k); k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    x.fillStyle = '#ece9e2'; x.lineWidth = L(lw * 0.6); x.beginPath(); lip(x); x.fill(); x.stroke();
    x.restore(); unit(x);
  }
  // 처음부터 떠 있던 병(세븐·린다이위)은 흰 테를 둘러 다른 병과 가른다
  if (tint || frost) { x.strokeStyle = PALE; x.lineWidth = L(lw * (frost ? 3.4 : 2.8)); x.beginPath(); glass(x); x.stroke(); x.beginPath(); cork(x); x.stroke(); x.strokeStyle = INK; }
  if (frost) twine(x, L, lw);
  x.lineWidth = L(frost ? lw * 1.7 : lw); x.beginPath(); glass(x); x.stroke();
  x.lineWidth = L(lw * 0.6); x.globalAlpha = 0.75; x.beginPath(); x.moveTo(84.2, 15.6); x.lineTo(84.2, 24.4); x.moveTo(85.8, 15.6); x.lineTo(85.8, 24.4); x.stroke(); x.globalAlpha = 1;
  x.lineWidth = L(lw * 0.8); x.beginPath(); sealed ? wax(x) : cork(x); x.stroke();
  if (sealed) { x.strokeStyle = PALE; x.lineWidth = L(Math.max(0.8, w / 90)); x.beginPath(); x.moveTo(90, 13.6); x.quadraticCurveTo(95, 12, 97.6, 14.8); x.stroke(); }
  x.setTransform(1, 0, 0, 1, 0, 0);
}

// 병목에 두 번 감아 묶은 끈과 늘어진 두 끝. 어두운 바다 위에서도 보이게 흰 테를 먼저 두른다
function twine(x, L, lw) {
  const path = () => { x.beginPath(); x.moveTo(75.6, 15); x.lineTo(76.8, 25); x.moveTo(78.2, 15); x.lineTo(79.4, 25); x.moveTo(78.2, 25.2); x.bezierCurveTo(77.2, 28.4, 74.6, 29.4, 73.4, 33.4); x.moveTo(78.8, 25.2); x.bezierCurveTo(80.4, 28.6, 83.6, 29, 83, 32.2); x.quadraticCurveTo(82.6, 34, 81.2, 33.4); };
  x.save(); x.strokeStyle = PALE; x.lineWidth = L(lw * 2.4); path(); x.stroke();
  x.strokeStyle = INK; x.lineWidth = L(lw * 0.8); path(); x.stroke();
  x.fillStyle = INK; x.beginPath(); x.ellipse(78.4, 25.4, 1.5, 1.1, 0, 0, TAU); x.fill(); x.restore();
}

/* ── 바다 그림 ── */
// 회색으로 칠한 장면을 칸마다 점 하나로 다시 찍는다(어두울수록 큰 점)
function scene(c, words) {
  const r = c.getBoundingClientRect(), W = Math.max(1, Math.round(r.width)), H = Math.max(1, Math.round(r.height));
  const dpr = Math.min(2, devicePixelRatio || 1), k = W / 900;
  c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const R = rng(7), hz = H * HZ, wt = H * WALL;
  // 1) 회색 장면(작게): 한 칸 = 망점 하나
  const cell = Math.max(3.2, W / 230), rowH = cell * 0.87, cw = Math.ceil(W / cell) + 1, ch = Math.ceil(H / rowH) + 1;
  const o = document.createElement('canvas'); o.width = cw; o.height = ch;
  const g = o.getContext('2d', { willReadFrequently: true }); g.scale(cw / W, ch / H);
  const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#9da3a5'); sky.addColorStop(0.55, '#c3c7c8'); sky.addColorStop(1, '#e3e5e5');
  g.fillStyle = sky; g.fillRect(0, 0, W, hz);
  g.filter = `blur(${10 * k}px)`; g.fillStyle = 'rgba(88,94,97,.45)'; // 낮게 깔린 잿빛 구름 띠
  for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(R() * W, hz * (0.12 + R() * 0.3), W * (0.12 + R() * 0.16), hz * (0.06 + R() * 0.07), 0, 0, TAU); g.fill(); }
  g.filter = 'none';
  // 수평선의 무너진 정유 시설과 건물 뼈대
  const far = (f) => `rgba(${f},${f + 6},${f + 8},1)`;
  let px = W * 0.03;
  while (px < W * 0.97) {
    const kind = R(), w = W * (0.006 + R() * 0.014), h = H * (0.03 + R() * 0.1);
    g.fillStyle = far(118 + Math.round(R() * 26));
    if (kind < 0.35) g.fillRect(px, hz - h, w, h); // 증류탑
    else if (kind < 0.5) { g.beginPath(); g.arc(px + w * 2, hz - h * 0.45, h * 0.34, 0, TAU); g.fill(); g.fillRect(px + w * 1.2, hz - h * 0.25, w * 1.6, h * 0.25); } // 구형 탱크
    else if (kind < 0.62) { g.save(); g.translate(px, hz); g.rotate(-0.35 + R() * 0.25); g.fillRect(0, -h * 1.2, w * 0.7, h * 1.2); g.restore(); } // 기운 굴뚝
    else if (kind < 0.85) { g.beginPath(); g.moveTo(px, hz); for (let s = 0; s <= 4; s++) g.lineTo(px + (w * 3 * s) / 4, hz - h * (0.55 + R() * 0.5)); g.lineTo(px + w * 3, hz); g.fill(); } // 무너진 건물
    else { g.fillRect(px, hz - h * 0.2, w * 5, h * 0.06); g.fillRect(px + w, hz - h * 0.2, w * 0.3, h * 0.2); g.fillRect(px + w * 4, hz - h * 0.2, w * 0.3, h * 0.2); } // 배관대
    px += w * (1.5 + R() * 5);
  }
  // 바다: 멀수록 밝고 가까울수록 무겁게. 거의 움직이지 않는 물결 줄
  const sea = g.createLinearGradient(0, hz, 0, wt); sea.addColorStop(0, '#858c8f'); sea.addColorStop(1, '#575d60');
  g.fillStyle = sea; g.fillRect(0, hz, W, wt - hz);
  for (let i = 0; i < 70; i++) {
    const t = R(), y = hz + (wt - hz) * t * t, len = W * (0.03 + R() * 0.12) * (0.4 + t);
    g.fillStyle = `rgba(214,219,220,${0.1 + R() * 0.14})`; g.fillRect(R() * W - len / 2, y, len, Math.max(1, 2.4 * k * (0.3 + t)));
  }
  // 격벽 안쪽 면: 콘크리트, 흘러내린 얼룩
  g.fillStyle = '#9da2a3'; g.fillRect(0, wt, W, H - wt);
  g.fillStyle = '#c8cbcb'; g.fillRect(0, wt, W, H * 0.026);
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(60,66,68,${0.08 + R() * 0.16})`; g.fillRect(R() * W, wt + H * 0.026, W * (0.004 + R() * 0.012), (H - wt) * (0.2 + R() * 0.8)); }
  // 2) 망점으로 다시 찍기
  const d = g.getImageData(0, 0, cw, ch).data;
  x.fillStyle = '#eeefed'; x.fillRect(0, 0, W, H); x.fillStyle = INK;
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const p = (j * cw + i) * 4, l = (0.3 * d[p] + 0.59 * d[p + 1] + 0.11 * d[p + 2]) / 255, v = Math.min(1, Math.max(0, (1 - l - 0.06) * 1.22));
    if (v < 0.04) continue;
    x.beginPath(); x.arc((i + (j % 2) * 0.5) * cell, j * rowH, cell * 0.62 * Math.sqrt(v), 0, TAU); x.fill();
  }
  // 3) 또렷한 먹선: 수평선, 격벽 모서리와 이음매, 철조망
  x.strokeStyle = INK; x.globalAlpha = 0.4; x.lineWidth = Math.max(0.6, k); x.beginPath(); x.moveTo(0, hz); x.lineTo(W, hz); x.stroke(); x.globalAlpha = 1;
  x.lineWidth = Math.max(1.2, 2 * k); x.beginPath(); x.moveTo(0, wt); x.lineTo(W, wt); x.stroke();
  x.lineWidth = Math.max(0.7, k); x.beginPath(); x.moveTo(0, wt + H * 0.026); x.lineTo(W, wt + H * 0.026); x.stroke();
  const seams = Math.max(3, Math.round(W / 170));
  for (let s = 1; s < seams; s++) { const sx = (W * s) / seams + (R() - 0.5) * 8 * k; x.beginPath(); x.moveTo(sx, wt + H * 0.026); x.lineTo(sx, H); x.stroke(); for (let b = 0; b < 3; b++) { x.beginPath(); x.arc(sx + 7 * k, wt + H * (0.06 + b * 0.06), Math.max(1, 1.4 * k), 0, TAU); x.fill(); } }
  // 스텐실 글자(광둥어)
  const fs = Math.max(13, H * 0.06);
  x.fillStyle = 'rgba(236,238,237,.86)'; x.textBaseline = 'alphabetic';
  x.font = `700 ${fs}px "Noto Sans HK", sans-serif`; if ('letterSpacing' in x) x.letterSpacing = `${fs * 0.32}px`;
  x.fillText(words.wall || '', W * 0.045, wt + H * 0.026 + fs * 1.55);
  x.font = `700 ${fs * 0.5}px "Noto Sans HK", sans-serif`; if ('letterSpacing' in x) x.letterSpacing = `${fs * 0.22}px`;
  x.fillText(words.warn || '', W * 0.047, wt + H * 0.026 + fs * 2.55);
  if ('letterSpacing' in x) x.letterSpacing = '0px';
  // 철조망: 기둥은 바다 쪽으로 기울고, 가시 달린 줄 세 가닥
  const posts = Math.max(4, Math.round(W / 150)), ph = H * 0.085, lean = W * 0.012;
  const top = (i, f) => [(W * (i + 0.5)) / posts + lean * f, wt - ph * f];
  // 어두운 물 위에서도 보이게 종이색 테두리를 먼저 깔고 먹선을 그 위에 긋는다
  const wire = (pale) => {
  x.strokeStyle = pale ? PALE : INK; x.lineCap = 'round';
  x.lineWidth = Math.max(1.4, 2.4 * k) + (pale ? 2.2 : 0);
  for (let i = 0; i < posts; i++) { x.beginPath(); x.moveTo(...top(i, 0)); x.lineTo(...top(i, 1)); x.stroke(); }
  x.lineWidth = Math.max(0.6, 0.9 * k) + (pale ? 1.8 : 0);
  for (const f of [0.38, 0.68, 0.98]) {
    for (let i = -1; i < posts; i++) {
      const a = i < 0 ? [-W * 0.05, wt - ph * f] : top(i, f), b = i + 1 < posts ? top(i + 1, f) : [W * 1.05, wt - ph * f];
      x.beginPath(); x.moveTo(...a); x.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + ph * 0.12, ...b); x.stroke();
      const n = Math.max(2, Math.round((b[0] - a[0]) / (16 * Math.max(0.6, k))));
      for (let m = 1; m < n; m++) {
        const t = m / n, bx = (1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * (a[0] + b[0]) / 2 + t * t * b[0], by = (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * ((a[1] + b[1]) / 2 + ph * 0.12) + t * t * b[1], q = 2.6 * Math.max(0.6, k);
        x.beginPath(); x.moveTo(bx - q, by - q); x.lineTo(bx + q, by + q); x.moveTo(bx + q, by - q); x.lineTo(bx - q, by + q); x.stroke();
      }
    }
  }
  };
  wire(true); wire(false);
}

/* ── Supabase ── */
function sea(cfg) {
  const url = (cfg.url || '').replace(/\/+$/, ''), key = cfg.key || '';
  if (!/^https:\/\//.test(url) || !key) return null;
  const h = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  const go = async (p, o) => { const r = await fetch(url + p, { ...o, headers: { ...h, ...(o.headers || {}) } }); if (!r.ok) throw new Error(r.status); return r.status === 204 || r.status === 201 ? null : r.json(); };
  return {
    list: () => go('/rest/v1/rpc/sea', { method: 'POST', body: '{}' }),
    put: (b) => go('/rest/v1/bottles', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(b) }),
    // 봉인한 편지: 주인 계정으로 들어온 토큰이 있어야 Supabase가 돌려준다(주인만 읽는 규칙)
    sealed: (token) => go('/rest/v1/bottles?select=id,body&secret=is.true&order=id.desc&limit=300', { headers: { Authorization: `Bearer ${token}` } }),
    url, key,
  };
}

/* ── 화면 ── */
const day = (s) => { const d = new Date(s); return isNaN(d) ? '' : `${d.getFullYear()}. ${String(d.getMonth() + 1).padStart(2, '0')}. ${String(d.getDate()).padStart(2, '0')}`; };
const paren = (s) => (/^\(.*\)$/s.test(s.trim()) ? s.trim() : `(${s.trim()})`); // 번역은 늘 괄호 안에
const label = (b) => `${b.name}의 병${b.secret ? ', 봉인됨' : ''}${b.created_at ? `, ${day(b.created_at)}` : ''}`;

export function mountBottle(root, cfg, words) {
  const box = $('.sea', root), art = $('canvas', box), lay = $('.sea-b', box), count = $('.sea-n', root), note = $('.sea-note', box);
  const form = $('#letter', root), msg = $('.lt-msg', form), go = $('.lt-go', form), left = $('.lt-left', root), dlg = $('.found', root);
  const api = sea(cfg), bottles = [];
  // 처음부터 떠 있던 병 둘: 세븐이 던진 편지(검은 병)와 린다이위의 편지(잿빛 병, 왼쪽). 이름은 둘 다 익명
  // 글은 site.json의 words.bottle.first, words.bottle.second. lang은 원문 한자의 언어(없으면 광둥어)
  const kept = [['first', -7, 'seven', [0.64, 0.2]], ['second', -8, 'frost', [0.27, 0.3]]]
    .map(([k, id, look, at]) => { const v = words[k]; return v?.lines?.length ? { id, first: true, look, at, name: v.name || '익명', lang: v.lang || 'zh-Hant-HK', lines: v.lines } : null; }).filter(Boolean);
  const say = (s) => { note.hidden = false; note.innerHTML = `<span>${esc(s)}</span>`; };
  // 병은 보이는 크기 그대로 다시 찍는다(창 크기가 바뀌거나, 던진 병이 먼바다로 떠밀려 작아진 뒤)
  const ink = (el) => { const w = el.getBoundingClientRect().width; if (!w || Math.abs(w - (el._w || 0)) < 0.5) return; el._w = w; drawBottle(el.firstChild, w, !!el._b.secret, el._flip, el._b.look || ''); };
  const paint = () => { if (!box.isConnected) return; scene(art, words); lay.querySelectorAll('.btl').forEach(ink); };
  paint(); document.fonts?.ready.then(paint);
  const ro = new ResizeObserver(() => paint()); ro.observe(box);
  const place = (el, p) => { el.style.setProperty('--x', `${(p.x * 100).toFixed(2)}%`); el.style.setProperty('--y', `${(p.y * 100).toFixed(2)}%`); el.style.setProperty('--s', p.s.toFixed(3)); el.style.zIndex = String(Math.round(p.y * 1000)); };
  const float = (b, p, extra = '') => {
    const R = rng(b.id * 7919 + 13), el = document.createElement('button');
    el.type = 'button'; el.className = `btl${b.secret ? ' sealed' : ''}${b.first ? ` first ${b.look}` : ''}${extra}`; el.setAttribute('aria-label', label(b));
    el.style.setProperty('--d', `${(-R() * 7).toFixed(2)}s`); el.style.setProperty('--t', `${(5.5 + R() * 3).toFixed(2)}s`);
    el._flip = !extra && R() < 0.5; el.innerHTML = '<canvas aria-hidden="true"></canvas>'; el._b = b; place(el, p); lay.append(el); ink(el);
    el.addEventListener('transitionend', (e) => { if (e.propertyName === 'width') ink(el); });
    return el;
  };
  const show = (list) => {
    lay.textContent = ''; bottles.length = 0;
    // 병끼리 겹치지 않게: 병마다 자리 몇 군데를 뽑아 이미 놓인 병과 가장 먼 곳에 띄운다(병 번호로 정해져 늘 같은 자리)
    const r = box.getBoundingClientRect(), bw = (lay.offsetWidth < 1 ? 0.1 : innerWidth < 900 ? 0.16 : 0.1), bh = bw * 0.4 * (r.width / Math.max(1, r.height)), put = [];
    for (const k of kept) { const p = spot(...k.at); put.push(p); bottles.push(k); float(k, p); }
    list.forEach((b) => {
      const R = rng(b.id * 7919 + 13); let best = null, far = -1;
      for (let n = 0; n < 14; n++) {
        const p = spot(0.06 + R() * 0.88, 0.12 + R() * 0.86);
        let near = Infinity;
        for (const q of put) { const s = (p.s + q.s) / 2, dx = (p.x - q.x) / (bw * s * 1.15), dy = (p.y - q.y) / (bh * s * 1.3); near = Math.min(near, dx * dx + dy * dy); }
        if (near > far) { far = near; best = p; } if (near > 4) break;
      }
      put.push(best); bottles.push(b); float(b, best);
    });
    count.textContent = String(bottles.length);
  };
  // 떠 있는 병 불러오기
  // 깃허브와 이어진 주인 브라우저면(방명록 주인으로 들어와 있을 때) 봉인한 병의 편지도 받아 둔다. 이 화면에만 두고 저장하지 않는다
  let unsealing = null;
  const fetchSealed = () => seaToken(api.url, api.key).then((s) => (s ? api.sealed(s.token) : []))
    .then((rows) => { const m = new Map((rows || []).map((r) => [r.id, r.body])); bottles.forEach((b) => { if (b.secret && m.has(b.id)) b.open = m.get(b.id); }); })
    .catch((e) => { if (e.message === '401') seaDrop(); }); // Supabase가 받지 않는 로그인은 잊는다
  const unseal = (list) => { if (linked() && list.some((b) => b.secret)) unsealing = fetchSealed(); };
  if (api) api.list().then((l) => { const list = Array.isArray(l) ? l : []; show(list); unseal(list); }).catch(() => { show([]); say('바다가 잠잠해요. 병을 불러오지 못했어요.'); });
  else { show([]); say('아직 바다와 이어지지 않았어요. 지금 던진 병은 저장되지 않아요.'); }

  // 병 줍기
  lay.addEventListener('click', async (e) => {
    const el = e.target.closest('.btl'); if (!el) return; const b = el._b;
    // 주인 브라우저: 처음 받은 게 없으면(그 사이 다른 탭에서 주인으로 들어왔을 수도) 한 번 더 받아 본다
    if (b.secret && typeof b.open !== 'string' && api && linked()) { if (unsealing) await unsealing; if (typeof b.open !== 'string' && seaGet()) await (unsealing = fetchSealed()); }
    const open = !!b.secret && typeof b.open === 'string';
    dlg.classList.toggle('first', !!b.first); dlg.classList.toggle('frost', b.look === 'frost');
    $('.fd-n', dlg).textContent = b.name; $('.fd-n', dlg).hidden = !!b.first; $('.fd-d', dlg).textContent = b.first ? '' : day(b.created_at) + (open ? ' · 봉인한 병' : '');
    const body = $('.fd-b', dlg); body.classList.toggle('sealed', !!b.secret && !open);
    // 처음부터 떠 있던 편지: 원문 한 단락, 그 아래 (번역)
    if (b.first) body.innerHTML = b.lines.map(([o, t]) => `<p class="fd-o" lang="${/[\u3400-\u9fff]/.test(o) ? b.lang : 'en'}">${esc(o)}</p>${t ? `<p class="fd-t">${esc(paren(t))}</p>` : ''}`).join('');
    // 깃허브와 이어진 브라우저인데 주인 로그인이 없으면 여는 방법을 알려 준다(방문자에게는 안 보임)
    else body.textContent = open ? b.open : b.secret ? (linked() && !seaGet() ? '봉인된 병이에요. 관리 화면 방명록 탭에서 주인 계정으로 한 번 들어오면, 이 브라우저에서는 여기서 바로 열려요.' : '봉인된 병이에요. 주인만 열어 볼 수 있어요.') : b.body || '';
    dlg.showModal(); dlg.scrollTop = 0; dlg._from = el;
  });
  dlg.addEventListener('close', () => dlg._from?.isConnected && dlg._from.focus());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  // 쓰기
  const nm = form.elements.name, tx = form.elements.body;
  store.del(NAME); // 이름 칸은 늘 비어 있게
  const rest = () => { left.textContent = `${tx.value.length} / 600`; };
  tx.value = draft.get();
  tx.addEventListener('input', () => { rest(); draft.set(tx.value); }); rest();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = nm.value.trim(), body = tx.value.trim(), secret = form.elements.secret.checked;
    if (!name) { msg.textContent = '이름을 적어 주세요.'; nm.focus(); return; }
    if (!body) { msg.textContent = '편지를 적어 주세요.'; tx.focus(); return; }
    go.disabled = true; msg.textContent = '병에 넣는 중이에요…';
    const b = { id: Date.now() % 100000, name, body, secret, created_at: new Date().toISOString() };
    const saving = api ? api.put({ name, body, secret }).then(() => true, () => false) : Promise.resolve(null);
    const R = Math.random, to = spot(0.3 + R() * 0.4, 0.24 + R() * 0.16);
    await toss(box, to, secret);
    const el = float(b, to, ' new'); bottles.unshift(b); count.textContent = String(bottles.length);
    const ok = await saving;
    if (ok === false) {
      el.classList.add('sink'); setTimeout(() => el.remove(), 2600); bottles.shift(); count.textContent = String(bottles.length);
      msg.textContent = '병이 가라앉았어요. 잠시 뒤에 다시 던져 주세요.'; go.disabled = false; return;
    }
    // 던진 병은 천천히 먼바다로 떠밀려 간다
    setTimeout(() => { el.classList.add('drift'); place(el, spot(to.x + (Math.random() - 0.5) * 0.2, 0.55 + Math.random() * 0.3)); }, calm.matches ? 0 : 250);
    if (ok) { tx.value = ''; draft.set(''); form.elements.secret.checked = false; rest(); msg.textContent = secret ? '봉인한 병을 던졌어요. 주인만 열어 볼 수 있어요.' : '병을 던졌어요. 누군가 건져 읽을 거예요.'; }
    else msg.textContent = '';
    go.disabled = false;
  });
  return () => ro.disconnect();
}

// 던지기: 바다 틀 안에서만. 보는 사람 쪽(격벽 아래)에서 솟아올라 한 바퀴쯤 구르며 멀어지고, 떠 있을 자리에 그대로 내려앉는다.
function toss(box, to, sealed) {
  return new Promise(async (done) => {
    const vis = () => { const r = box.getBoundingClientRect(); return r.top >= -2 && r.bottom <= innerHeight + 2; };
    if (!vis()) { box.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); await new Promise((ok) => setTimeout(ok, calm.matches ? 60 : 520)); }
    if (calm.matches) { done(); return; }
    const r = box.getBoundingClientRect(), W = r.width, H = r.height, dpr = Math.min(2, devicePixelRatio || 1);
    const cv = document.createElement('canvas'); cv.className = 'toss'; cv.setAttribute('aria-hidden', 'true');
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); box.append(cv);
    const x = cv.getContext('2d');
    const base = W * (innerWidth < 900 ? 0.16 : 0.1), w1 = base * to.s, w0 = Math.min(W * 0.34, base * 2.3);
    const img = document.createElement('canvas'); drawBottle(img, w0, sealed);
    // 떠 있는 병의 한가운데에서 끝난다
    const a = [W * 0.62, H + w0 * 0.25], b = [W * to.x, H * to.y - w1 * 0.05], top = Math.max(H * 0.05, b[1] - H * 0.36);
    // 던진 공처럼: 높이는 시간에 대한 포물선, 가로와 크기는 멀어질수록 느리게
    const D = a[1] - top, B = -2 * D - 2 * Math.sqrt(D * D + D * (b[1] - a[1])), A = b[1] - a[1] - B;
    const T = 1200, t0 = performance.now();
    const fly = (now) => {
      const t = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - t, 1.8);
      const px = a[0] + (b[0] - a[0]) * e, py = a[1] + B * t + A * t * t, w = w0 * Math.pow(w1 / w0, e), ang = -0.087 + (t - 1) * 1.15 * TAU;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.translate(px, py); x.rotate(ang); x.drawImage(img, -w / 2, -w * 0.2, w, w * 0.4);
      if (t < 1) { requestAnimationFrame(fly); return; }
      cv.remove(); done();
    };
    requestAnimationFrame(fly);
  });
}
