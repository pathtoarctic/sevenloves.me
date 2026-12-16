// 첫 화면의 사진 두 장. 격자로 나누고, 몇 칸은 글자로 덮고, 몇 칸은 모자이크로 뭉개고, 가장자리 칸은 떨어져 나간다.
import { rng } from './street.js';

const PAD = 2, SUB = 4; // 사진 밖으로 흩어지는 칸 수, 모자이크 한 칸을 나누는 수
const pics = {};
const pic = (src) => (pics[src] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }));

/* tiles: [줄, 칸, '글자들'] · keep: 눈이 있어 저절로는 가리거나 뭉개지 않을 칸(마우스가 지나갈 때는 뭉갠다) [x0,y0,x1,y1] · focus: 잘릴 때 남길 자리(0~1) · zoom: 더 당겨 보기 · loose: 흩어지는 쪽 [왼,위,오른,아래] · calm: 아래에 제목이 있어 조각을 흘리지 않을 칸 [부터,까지] */
export function createShot(canvas, { src, cols, rows, cell, focus = [0.5, 0.5], zoom = 1, tiles = [], keep = [0, 0, 0, 0], loose = [0, 0, 1, 1], calm = null, seed = 1, ground = '#dcdfdf', still = false }) {
  const r = rng(seed * 977), dpr = Math.min(window.devicePixelRatio || 1, 2), q = cell * dpr, x = canvas.getContext('2d');
  canvas.width = Math.round((cols + PAD * 2) * q); canvas.height = Math.round((rows + PAD * 2) * q);
  const w = cols * cell, h = rows * cell, full = document.createElement('canvas'), low = document.createElement('canvas');
  full.width = Math.round(cols * q); full.height = Math.round(rows * q); low.width = cols * SUB; low.height = rows * SUB;
  const text = new Map(); for (const [j, i, s] of tiles) [...s].forEach((ch, n) => text.set(`${i + n},${j}`, ch));
  const kept = (i, j) => i >= keep[0] && i < keep[2] && j >= keep[1] && j < keep[3];
  const gone = new Set(), blur = new Map(), bits = [];
  const taken = (i, j) => text.has(`${i},${j}`) || gone.has(`${i},${j}`);

  // 가장자리에서 떨어져 나간 칸과, 밖으로 흩어진 조각
  const side = (n, at, out) => { for (let k = 0; k < n; k++) { const [i, j] = at(k); if (text.has(`${i},${j}`) || kept(i, j)) continue; if (r() < 0.2) gone.add(`${i},${j}`); if (r() < 0.3 && !(calm && j === rows - 1 && i >= calm[0] && i < calm[1])) bits.push([...out(k), i, j, r()]); } };
  if (loose[0]) side(rows, (k) => [0, k], (k) => [-1 - (r() < 0.25 ? 1 : 0), k]);
  if (loose[1]) side(cols, (k) => [k, 0], (k) => [k, -1 - (r() < 0.25 ? 1 : 0)]);
  if (loose[2]) side(rows, (k) => [cols - 1, k], (k) => [cols + (r() < 0.25 ? 1 : 0), k]);
  if (loose[3]) side(cols, (k) => [k, rows - 1], (k) => [k, rows + (r() < 0.25 ? 1 : 0)]);
  // 처음부터 뭉개 둔 덩어리
  for (let n = 0; n < Math.round((cols * rows) / 34); n++) { const i = Math.floor(r() * (cols - 1)), j = Math.floor(r() * rows); for (const [a, b] of [[0, 0], [1, 0], ...(r() < 0.4 ? [[0, 1]] : [])]) if (!kept(i + a, j + b) && !taken(i + a, j + b)) blur.set(`${i + a},${j + b}`, Infinity); }

  let ready = false, dead = false;
  function draw() {
    if (!ready || dead) return;
    const P = (n) => Math.round((n + PAD) * q); // 칸 번호 → 캔버스 좌표
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height); x.imageSmoothingEnabled = true;
    x.drawImage(full, P(0), P(0), P(cols) - P(0), P(rows) - P(0));
    const mosaic = (i, j, di, dj) => x.drawImage(low, i * SUB, j * SUB, SUB, SUB, P(di), P(dj), P(di + 1) - P(di), P(dj + 1) - P(dj));
    x.imageSmoothingEnabled = false;
    for (const k of blur.keys()) { const [i, j] = k.split(',').map(Number); mosaic(i, j, i, j); }
    // 격자
    x.strokeStyle = 'rgba(226,229,229,.3)'; x.lineWidth = Math.max(1, Math.round(dpr)); x.beginPath();
    for (let i = 0; i <= cols; i++) { x.moveTo(P(i) + 0.5, P(0)); x.lineTo(P(i) + 0.5, P(rows)); }
    for (let j = 0; j <= rows; j++) { x.moveTo(P(0), P(j) + 0.5); x.lineTo(P(cols), P(j) + 0.5); }
    x.stroke();
    for (const k of gone) { const [i, j] = k.split(',').map(Number); x.clearRect(P(i), P(j), P(i + 1) - P(i), P(j + 1) - P(j)); }
    for (const [di, dj, i, j, part] of bits) {
      mosaic(i, j, di, dj); // 조각의 반쯤은 더 부서져 있다
      const s = (P(1) - P(0)) / 2; if (part < 0.75) x.clearRect(P(di) + (part < 0.4 ? s : 0), P(dj) + (part < 0.2 || part > 0.6 ? s : 0), s + 1, s + 1);
    }
    // 글자 칸
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${Math.round(q * 0.56)}px "Noto Serif HK","Noto Serif KR",serif`; x.lineWidth = Math.max(1, dpr);
    for (const [k, ch] of text) {
      const [i, j] = k.split(',').map(Number), a = P(i), b = P(j), s = P(i + 1) - a, t = P(j + 1) - b;
      x.fillStyle = ground; x.fillRect(a, b, s, t); x.strokeStyle = '#0b0c0d'; x.strokeRect(a + 0.5, b + 0.5, s, t); x.fillStyle = '#0b0c0d'; x.fillText(ch, a + s / 2, b + t * 0.53);
    }
  }

  pic(src).then((im) => {
    const k = Math.max(w / im.width, h / im.height) * zoom, sw = w / k, sh = h / k, sx = (im.width - sw) * focus[0], sy = (im.height - sh) * focus[1];
    const f = full.getContext('2d'); f.imageSmoothingQuality = 'high'; f.drawImage(im, sx, sy, sw, sh, 0, 0, full.width, full.height);
    const l = low.getContext('2d'); l.imageSmoothingQuality = 'high'; l.drawImage(im, sx, sy, sw, sh, 0, 0, low.width, low.height);
    ready = true; draw();
  }).catch(() => { canvas.hidden = true; });

  const beat = still ? 0 : setInterval(() => {
    if (document.hidden) return;
    const now = performance.now(); let changed = false;
    for (const [k, t] of blur) if (t < now) { blur.delete(k); changed = true; }
    if (r() < 0.22) { const i = Math.floor(r() * cols), j = Math.floor(r() * rows); if (!kept(i, j) && !taken(i, j)) { blur.set(`${i},${j}`, now + 1400 + r() * 3600); changed = true; } }
    if (changed) draw();
  }, 180);

  return {
    draw,
    // 마우스가 지나간 칸은 잠깐 모자이크가 된다
    touch(px, py) {
      const b = canvas.getBoundingClientRect(), i = Math.floor((px - b.left) / cell - PAD), j = Math.floor((py - b.top) / cell - PAD);
      if (still || i < 0 || j < 0 || i >= cols || j >= rows || taken(i, j)) return;
      const k = `${i},${j}`, had = blur.get(k); if (had !== Infinity) blur.set(k, performance.now() + 1100); if (had === undefined) draw();
    },
    stop() { dead = true; clearInterval(beat); },
  };
}
export const SHOT_PAD = PAD;
