// 내 배너(200×40, 5:1) 그림. 800×160 좌표로 그리고, 받은 캔버스 크기에 맞춰 늘리거나 줄인다. 색은 흑백만 쓴다.
// 사용자가 준 참고 그림을 따른 콜라주:
//  · 오른쪽: 첫 화면과 같은 전봇대(street.js를 그대로 그려 잘라 오되 건물은 뺀다)
//  · 전봇대 애자에서 뻗어 나가 하늘 조각과 사진 위를 가로지르는 굵고 가는 전선
//  · 겹쳐 붙인 망점 사진 두 장, 회색 하늘 조각 두 장, 흐린 글 문단, 세로 글(꾸미는 글은 모두 광둥어)
//  · molar처럼: 점 격자, 옅은 틀선, 십자, 끊긴 막대, 휘어 나가는 관, 작은 글 덩어리
import { plan, paintStreet, poleGeo } from './street.js';

const W = 800, H = 160, TAU = Math.PI * 2;
const INK = '#0b0c0d', PAPER = '#efefed';
const shots = new Map();
const load = (src) => {
  if (!shots.has(src)) shots.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }));
  return shots.get(src);
};
// 매번 같은 그림이 나오게 정해진 난수
const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// 사진을 배너 크기에 맞는 망점으로 다시 찍는다(원래의 잔 망점은 줄이면서 뭉개진다)
function halftone(x, img, [sx, sy, sw, sh], [bx, by, bw, bh], cell) {
  const rowH = cell * 0.87, cw = Math.round(bw / cell) + 1, ch = Math.round(bh / rowH) + 1;
  const o = document.createElement('canvas'); o.width = cw; o.height = ch;
  const g = o.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
  const d = g.getImageData(0, 0, cw, ch).data;
  x.save(); x.beginPath(); x.rect(bx, by, bw, bh); x.clip();
  x.fillStyle = '#f6f6f4'; x.fillRect(bx, by, bw, bh); x.fillStyle = INK;
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const p = (j * cw + i) * 4, l = (0.3 * d[p] + 0.59 * d[p + 1] + 0.11 * d[p + 2]) / 255;
    const v = Math.min(1, Math.max(0, (1 - l - 0.08) * 1.25));
    if (v < 0.05) continue;
    x.beginPath(); x.arc(bx + (i + (j % 2) * 0.5) * cell, by + j * rowH, cell * 0.64 * Math.sqrt(v), 0, TAU); x.fill();
  }
  x.restore();
}

// 하늘 조각(흑백 사진처럼): 위가 어둡고 아래로 갈수록 밝은 회색, 아래쪽에 흐린 구름
function sky(x, [bx, by, bw, bh], seed, k) {
  const R = rng(seed);
  x.save(); x.beginPath(); x.rect(bx, by, bw, bh); x.clip();
  const g = x.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, '#5f6568'); g.addColorStop(0.6, '#8d9395'); g.addColorStop(1, '#c4c8c9');
  x.fillStyle = g; x.fillRect(bx, by, bw, bh);
  const puffs = Array.from({ length: 3 }, () => [bx + R() * bw, by + bh * (0.7 + R() * 0.45)]);
  x.filter = `blur(${4 * k}px)`;
  for (const [cx, cy] of puffs) for (let n = 0; n < 8; n++) { x.fillStyle = `rgba(245,246,245,${0.25 + R() * 0.35})`; x.beginPath(); x.arc(cx + (R() - 0.5) * bw * 0.35, cy + (R() - 0.5) * bh * 0.25, 4 + R() * Math.min(14, bh * 0.22), 0, TAU); x.fill(); }
  x.filter = `blur(${1.2 * k}px)`;
  for (const [cx, cy] of puffs) for (let n = 0; n < 10; n++) { x.fillStyle = `rgba(245,246,245,${0.25 + R() * 0.35})`; x.beginPath(); x.arc(cx + (R() - 0.5) * bw * 0.3, cy + (R() - 0.5) * bh * 0.25, 2 + R() * 6, 0, TAU); x.fill(); }
  x.filter = 'none';
  for (let n = 0; n < bw * bh * 0.08; n++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.09)'; x.fillRect(bx + R() * bw, by + R() * bh, 0.7, 0.7); }
  x.restore();
}

// 전선 한 가닥(두 점 사이를 처지게)
function wire(x, [ax, ay], [bx, by], sag, w) {
  x.lineWidth = w; x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag, bx, by); x.stroke();
}

// 첫 화면과 같은 전봇대를 같은 코드로 그리되 건물은 빼고, 윗부분을 크게 잘라 배너 오른쪽에 붙인다(흑백으로 끊은 전봇대 사진처럼)
const SW = 580, CROP_Y = 566, CROP_H = 300, AT = 548; // 거리 그림(포스터 원래 크기)에서 잘라 올 자리, 배너에 붙일 x
function street(x, k) {
  const P = plan(SW, 1475, { noLeft: true, noLamp: true, noBuilding: true, pole: 'page', wide: true, kr: 1 });
  const cv = document.createElement('canvas'), f = H / CROP_H, q = Math.min(1.5, Math.max(0.6, k * f * 1.4));
  paintStreet(cv, P, q);
  x.drawImage(cv, 0, CROP_Y * q, SW * q, CROP_H * q, AT, 0, SW * f, H);
  const { pins, p, u } = poleGeo(P), to = ([px, py]) => [AT + px * f, (py - CROP_Y) * f];
  return { tip: (i) => to([pins[i][0], pins[i][1] - 13 * u]), at: (down, left) => to(p(down, left)) };
}

// 테두리를 두른 관: 굵은 먹선 위에 종이색을 얇게 다시 그어 속이 빈 줄처럼(molar의 휘어 나가는 선)
function tube(x, pts, w) {
  const path = () => { x.beginPath(); x.moveTo(...pts[0]); x.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); };
  x.strokeStyle = INK; x.lineWidth = w + 1.4; path(); x.stroke();
  x.strokeStyle = PAPER; x.lineWidth = w; path(); x.stroke();
}
// 작은 글 덩어리(줄마다)
function lines(x, rows, px, py, size, gap, color, font = 'Noto Sans HK', weight = 400) {
  x.fillStyle = color; x.font = `${weight} ${size}px "${font}", sans-serif`; rows.forEach((l, i) => x.fillText(l, px, py + i * gap));
}

export const CROP = [0, 130, 1462, 686];
const HAND = [820, 0, 470, 236];

export async function drawBanner(c, { name = '金魚街', photo = '' } = {}) {
  const img = photo ? await load(photo).catch(() => null) : null;
  await Promise.all([document.fonts.load(`900 76px "Noto Serif HK"`, name + '落緊雨'), document.fonts.load(`400 10px "Noto Sans HK"`, '落雨嗰陣金魚'), document.fonts.load(`700 10px "Noto Sans HK"`, '旺角通菜街')]).catch(() => {});
  const x = c.getContext('2d'), k = c.width / W, R = rng(41);
  x.save(); x.setTransform(k, 0, 0, c.height / H, 0, 0); x.lineCap = 'round'; x.lineJoin = 'round'; x.textBaseline = 'alphabetic';

  // 종이와 결
  x.fillStyle = PAPER; x.fillRect(0, 0, W, H);
  for (let n = 0; n < 2400; n++) { x.fillStyle = R() < 0.7 ? 'rgba(11,12,13,.06)' : 'rgba(255,255,255,.6)'; x.fillRect(R() * W, R() * H, 0.7, 0.7); }
  // molar: 점 격자, 옅은 틀선(가로·세로), 모서리 표시, 십자
  x.fillStyle = '#c2c6c6'; for (let gx = 6; gx < W; gx += 12) for (let gy = 6; gy < H; gy += 12) x.fillRect(gx - 0.5, gy - 0.5, 1, 1);
  x.fillStyle = '#b3b8b9';
  for (const [a, b, w, h] of [[0, 112.5, 112, 0.6], [380, 4.5, 166, 0.6], [108.5, 0, 0.6, 160], [566.5, 30, 0.6, 130], [270, 154.5, 270, 0.6], [440, 20.5, 106, 0.6], [252.5, 108, 0.6, 52]]) x.fillRect(a, b, w, h);
  x.strokeStyle = '#8a9193'; x.lineWidth = 0.6; x.strokeRect(240.5, 116.5, 40, 28); x.strokeRect(470.5, 2.5, 98, 50);
  x.strokeStyle = '#6d7375'; x.lineWidth = 0.8;
  for (const [cx, cy] of [[114, 112], [378, 6], [526, 156], [272, 22], [566, 30]]) { x.beginPath(); x.moveTo(cx - 3.5, cy); x.lineTo(cx + 3.5, cy); x.moveTo(cx, cy - 3.5); x.lineTo(cx, cy + 3.5); x.stroke(); }
  // molar: 왼쪽 끝에 세로로 쌓인 끊긴 막대
  x.fillStyle = INK; for (const [by, w, h] of [[18, 9, 1.2], [22, 5, 1.2], [27, 9, 3.2], [34, 3, 1.2], [44, 9, 1.2], [48, 7, 2.4], [60, 4, 1.2], [64, 9, 1.2], [70, 9, 4.6], [82, 6, 1.2]]) x.fillRect(7, by, w, h);

  // 하늘 조각 둘(회색)
  sky(x, [120, 10, 252, 96], 7, k);
  sky(x, [520, 118, 40, 34], 19, k);
  // molar: 휘어 나가는 관(사진 아래에서 전봇대 쪽 하늘로)
  tube(x, [[430, 172], [520, 130], [560, 60], [690, -12]], 3.2);
  tube(x, [[470, 172], [560, 118], [620, 74], [812, 40]], 2.2);
  tube(x, [[400, 172], [500, 150], [530, 50], [600, -12]], 1.6);

  // 전봇대(건물 없이)
  const S = street(x, k);
  // 흑백 전봇대 사진처럼 오른쪽 아래로 나란히 비껴 가는 선과 점선 하나
  x.strokeStyle = INK; x.lineCap = 'round';
  for (const [y0, w] of [[-6, 0.8], [8, 1.1], [24, 0.7], [44, 1]]) wire(x, [596, y0], [812, y0 + 92], 4, w);
  x.save(); x.setLineDash([7, 2.5, 1, 2.5]); x.lineWidth = 0.7; x.beginPath(); x.moveTo(560, 10); x.lineTo(812, 6); x.stroke(); x.restore();

  // 사진 둘(겹쳐 붙임)과 어긋난 가는 틀
  const PB = [286, 40, 236, 110];
  if (img) { halftone(x, img, CROP, PB, 2.4); halftone(x, img, HAND, [488, 8, 74, 37], 2.1); }
  else { x.fillStyle = '#5d6365'; x.fillRect(...PB); }
  x.strokeStyle = INK; x.lineWidth = 0.8; x.strokeRect(276.5, 31.5, 236, 110);
  x.textAlign = 'right'; lines(x, ['旺角 · 通菜街'], PB[0] + PB[2] - 5, PB[1] + PB[3] - 5, 7.5, 0, '#f6f6f4', 'Noto Sans HK', 700); x.textAlign = 'start';

  // 전선: 첫 화면처럼 애자에서 하늘을 건너 왼쪽으로(이름 위로는 지나가지 않는다)
  x.strokeStyle = INK;
  [0, 1, 2].forEach((i) => wire(x, S.tip(i), [-10, 3 + i * 8], 14 + i * 2, [1, 1.3, 2.2][i]));
  wire(x, S.tip(5), [-10, 26], 12, 1.6);
  for (const [ex, w] of [[338, 0.9], [392, 1.3], [450, 0.9]]) wire(x, S.tip(6), [ex, -6], 4, w);
  // 굵은 통신선: 전봇대 중간에서 사진 아래쪽을 가로질러 아래로 빠진다
  wire(x, S.at(186, 6), [232, 172], 10, 2.6);
  wire(x, S.at(196, 6), [300, 172], 20, 3.4);
  wire(x, S.at(206, 6), [372, 172], 14, 2);

  // 광둥어 작은 글: 하늘 조각 위(흰 글), 전봇대 옆(검은 글), 바닥 구석
  lines(x, ['落雨嗰陣，成條街得返水聲。', '袋住一條金魚慢慢行，', '唔使帶遮。'], 296, 18, 5.6, 6.6, 'rgba(255,255,255,.9)');
  lines(x, ['魚檔嘅燈熄得最遲。', '買唔買都好，', '入嚟企一陣先啦。'], 570, 130, 5.4, 6.4, INK);
  lines(x, ['唔好郁'], 742, 150, 6, 0, INK, 'Noto Sans HK', 700);

  // 흐린 광둥어 문단(이름 아래)
  x.save(); x.filter = `blur(${0.7 * k}px)`;
  lines(x, ['金魚唔記得嘢，所以日日都係第一日。水換咗，', '街濕咗，佢照游佢嘅。膠袋入面嗰啲水，', '就係佢成個世界。雨停咗之後你仲喺唔喺度？'], 24, 120, 8.2, 10.4, '#5a6163');
  x.restore();
  // 이름 밑 작은 표시(molar 제목 밑처럼)와 끊긴 막대
  x.fillStyle = INK; for (const [bx, w, h] of [[22, 2, 2], [27, 8, 1.2], [38, 1.2, 4], [41, 1.2, 4], [46, 6, 1.2], [60, 2, 2]]) x.fillRect(bx, 106 - h, w, h);
  for (const [bx, w, h] of [[0, 78, 4], [82, 6, 4], [92, 22, 1.2], [118, 3, 4], [125, 34, 4], [163, 2, 4]]) x.fillRect(bx, 152 - h / 2, w, h);

  // 세로 글
  x.fillStyle = INK; x.font = '900 11px "Noto Serif HK", serif'; x.textAlign = 'center';
  [...'落緊雨'].forEach((ch, i) => x.fillText(ch, 278, 58 + i * 13)); x.textAlign = 'start';

  // 이름과 별표
  x.font = '900 76px "Noto Serif HK", "Noto Serif KR", serif';
  x.fillText(name, 20, 100, 236);
  const nw = Math.min(236, x.measureText(name).width);
  x.font = '900 34px "Noto Serif HK", serif'; x.fillText('*', 20 + nw + 1, 56);

  // 테두리
  x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(2, 2, W - 4, H - 4);
  x.restore();
  return c;
}

// 움직이는 배너(GIF) 한 장: 바탕 배너 위로 홈과 같은 망점 금붕어(옆모습) 한 마리가 오른쪽으로 헤엄쳐 지나간다.
// n: 몇째 장, N: 한 바퀴 장 수. 처음과 끝에는 금붕어가 화면 밖에 있어 이어 돌려도 끊기지 않는다.
export async function swimFrame(c, base, n, N) {
  const { shoot, CELL } = await import('./fish3d.js');
  const x = c.getContext('2d'), k = c.width / W, t = n / N, TA = TAU * 1.5;
  x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'none'; x.drawImage(base, 0, 0, c.width, c.height);
  const size = 108 * k, cx = (-76 + t * 952) * k, cy = (102 + Math.sin(t * TA) * 9) * k, rise = Math.cos(t * TA) * 9 * TA / 960;
  const beat = t * TAU * 12, s = shoot({ size, yaw: -0.14, view: 0.08, nose: -rise * 0.8, bend: Math.sin(beat) * 0.05, beat, sway: 0.55, cell: Math.max(size * CELL, 2.4) });
  if (!s) return;
  // 금붕어만 떼어 낸 판과, 같은 모양을 종이색으로 칠한 판(어두운 사진 위에서도 보이게 오려 붙인 테두리)
  const f = document.createElement('canvas'); f.width = f.height = s.px; f.getContext('2d').drawImage(s.canvas, 0, 0, s.px, s.px, 0, 0, s.px, s.px);
  const g = document.createElement('canvas'); g.width = g.height = s.px; const gx = g.getContext('2d');
  gx.drawImage(f, 0, 0); gx.globalCompositeOperation = 'source-in'; gx.fillStyle = PAPER; gx.fillRect(0, 0, s.px, s.px);
  x.save(); x.beginPath(); x.rect(4 * k, 4 * k, c.width - 8 * k, c.height - 8 * k); x.clip(); // 굵은 테두리 위로는 넘지 않는다
  x.translate(cx, cy); x.rotate(Math.atan(rise));
  for (let a = 0; a < 16; a++) for (const r of [1.2, 2.6]) x.drawImage(g, -s.px / 2 + Math.cos(a / 16 * TAU) * r * k, -s.px / 2 + Math.sin(a / 16 * TAU) * r * k);
  x.drawImage(f, -s.px / 2, -s.px / 2);
  x.restore();
}
