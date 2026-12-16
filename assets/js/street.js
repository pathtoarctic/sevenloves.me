// 골목에서 올려다본 건물, 전봇대, 전선, 가로등. 장식으로만 쓰고 위에 글을 얹지 않는다.
// 좌표는 세로 포스터(1180 × 1475)를 기준으로 적고, 왼쪽 무리와 오른쪽 무리를 화면 양 끝에 붙인다.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function rng(seed) {
  let t = (seed >>> 0) || 1;
  return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}

const PW = 1180, PH = 1475, INK = '#060708';

const RIGHT = [[824, -20], [824, 22], [838, 18], [856, 10], [858, 24], [826, 30], [826, 118], [821, 122], [821, 182], [827, 186], [827, 342], [846, 347], [874, 362], [874, 404], [870, 408], [870, 440], [874, 444], [874, 498], [888, 500], [914, 519], [921, 522], [921, 546], [914, 560], [914, 638], [932, 649], [972, 674], [1015, 702], [1013, 760], [1008, 850], [1000, 930], [988, 1010], [980, 1090], [968, 1180], [957, 1270], [946, 1340], [937, 1392], [930, 1434], [925, 1466], [919, 1500]];
const LEFT = [[-40, 786], [0, 846], [36, 899], [60, 936], [78, 966], [90, 962], [94, 972], [84, 978], [118, 1030], [150, 1078], [186, 1133], [214, 1180], [252, 1240], [300, 1316], [344, 1383], [380, 1436], [424, 1437], [438, 1443], [456, 1460], [474, 1500]];
const WINDOWS = [
  [[1115, 811], [1180, 834], [1173, 922], [1099, 880], 3, 3, 0],
  [[1184, 838], [1240, 862], [1236, 950], [1178, 924], 3, 3, 2],
  [[1090, 952], [1146, 979], [1136, 1042], [1074, 1004], 3, 2, 3],
  [[1152, 1004], [1162, 1008], [1155, 1037], [1146, 1030], 1, 2, 0],
  [[1070, 1084], [1155, 1130], [1145, 1196], [1052, 1130], 4, 2, 5],
  [[1044, 1169], [1094, 1195], [1084, 1247], [1034, 1204], 2, 2, 0],
  [[1100, 1199], [1127, 1214], [1118, 1270], [1090, 1250], 2, 2, 4],
  [[1030, 1259], [1076, 1294], [1064, 1321], [1019, 1288], 3, 1, 0],
  [[1015, 1321], [1035, 1334], [1024, 1351], [1007, 1336], 1, 1, 0],
];
const at = (pts, y) => { // 윤곽선이 그 높이에서 지나는 x
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; if (y >= y0 && y <= y1 && y1 > y0) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0); }
  return y < pts[0][1] ? pts[0][0] : pts[pts.length - 1][0];
};

export function plan(W, H, o) {
  const s = H / PH, rx = (x) => W + (o.shift || 0) - (PW - x) * s * o.kr, lx = (x) => x * s * o.kl;
  return {
    W, H, s, rx, lx, ...o,
    edge: (y) => rx(at(RIGHT, y / s)),
    left: (y) => (o.noLeft ? 0 : Math.max(lx(50 + (y / s) * 0.205), y / s > 846 ? lx(at(LEFT, y / s)) : 0)),
  };
}

// 흑백으로 바싹 태운 사진처럼 가장자리를 거칠게 뜯는다
function burn(ctx, w, h, q, seed) {
  const small = document.createElement('canvas'), f = 2.2 * q; small.width = Math.ceil(w / f); small.height = Math.ceil(h / f);
  const sc = small.getContext('2d', { willReadFrequently: true }); sc.imageSmoothingQuality = 'high'; sc.drawImage(ctx.canvas, 0, 0, small.width, small.height);
  const sd = sc.getImageData(0, 0, small.width, small.height).data, sw = small.width, sh = small.height;
  const r = rng(seed), N = 128, noise = new Float32Array(N * N).map(() => r());
  const img = ctx.getImageData(0, 0, w, h), d = img.data, cell = 0.8 * q, cell2 = 3.1 * q;
  for (let y = 0; y < h; y++) {
    const sy = Math.min(sh - 1.001, Math.max(0, y / f - 0.5)), y0 = sy | 0, fy = sy - y0, row = y0 * sw;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4 + 3, sx = Math.min(sw - 1.001, Math.max(0, x / f - 0.5)), x0 = sx | 0, fx = sx - x0, k = (row + x0) * 4 + 3;
      const a = (sd[k] * (1 - fx) + sd[k + 4] * fx) * (1 - fy) + (sd[k + sw * 4] * (1 - fx) + sd[k + sw * 4 + 4] * fx) * fy;
      if (a < 6) { d[i] = 0; continue; }
      if (a > 249) { d[i] = 255; continue; }
      const n = noise[((y / cell) & 127) * N + ((x / cell) & 127)] * 0.6 + noise[((y / cell2) & 127) * N + ((x / cell2) & 127)] * 0.4;
      d[i] = clamp((a / 255 + (n - 0.5) * 0.5 - 0.5) * 620 + 128, 0, 255);
    }
  }
  ctx.putImageData(img, 0, 0);
}

/* 건물 앞에 선 전신주. 좌표는 같은 포스터 기준이고, 굵기와 부속은 u로 잰다 */
const TOP = [880, 606], FOOT = [819, 1500];
function pole(P) {
  const { s, rx } = P, u = s * (P.wide ? 1.3 : 0.95), a = [rx(TOP[0]), TOP[1] * s], b = [rx(FOOT[0]), FOOT[1] * s], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [-d[1], d[0]]; // d: 기둥 아래쪽, n: 화면 왼쪽
  const p = (down, left = 0) => [a[0] + d[0] * down * u + n[0] * left * u, a[1] + d[1] * down * u + n[1] * left * u];
  // 완금은 원근 때문에 왼쪽이 조금 처진다
  const arm = (down, left) => { const q = p(down, left); return [q[0], q[1] + left * 0.11 * u]; };
  return { u, p, arm, len: len / u, pins: [[16, 74], [16, 50], [16, 26], [16, -30], [16, -52], [52, 56], [52, 34], [52, -38]].map(([y, x]) => arm(y, x)) };
}
export const poleGeo = pole; // 배너가 같은 전봇대의 애자 자리에서 전선을 뽑아 쓴다
function poleMass(c, P) {
  const { u, p, arm, len, pins } = pole(P), shape = (pts) => { c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath(); c.fill(); };
  shape([p(-8, 5), p(-8, -5), p(len + 20, -12), p(len + 20, 12)]);
  for (const [y, l, r] of [[16, 80, -58], [52, 62, -44]]) shape([arm(y - 3, l), arm(y - 3, r), arm(y + 3.5, r), arm(y + 3.5, l)]);
  shape([arm(18, 40), arm(18, 35), p(48, 4), p(54, 4)]); shape([arm(18, -34), arm(18, -30), p(46, -4), p(52, -4)]); // 버팀대
  for (const [x, y] of pins) { c.fillRect(x - 1.5 * u, y - 14 * u, 3 * u, 12 * u); c.fillRect(x - 4 * u, y - 7 * u, 8 * u, 3 * u); c.fillRect(x - 3.2 * u, y - 12 * u, 6.4 * u, 2.6 * u); } // 애자
  // 변압기
  shape([p(96, 12), p(96, 42), p(102, 45), p(150, 45), p(156, 42), p(156, 12)]); shape([p(104, 14), p(104, 0), p(109, 0), p(109, 14)]); shape([p(144, 14), p(144, 0), p(149, 0), p(149, 14)]);
  shape([p(84, 34), p(84, 30), p(97, 30), p(97, 34)]); shape([p(84, 21), p(84, 17), p(97, 17), p(97, 21)]);
  shape([p(178, -5), p(178, -20), p(204, -20), p(204, -5)]); // 단자함
  for (let y = 226; y < len; y += 34) { const l = (y / 34) % 2 < 1 ? 1 : -1; shape([p(y, 8 * l), p(y, 20 * l), p(y + 3, 20 * l), p(y + 3, 8 * l)]); } // 발판
}
function poleWires(c, P, r) {
  const { W, H, s, wide, edge } = P, home = P.pole === 'home', { u, p, pins, len } = pole(P), J = (n) => (r() - 0.5) * n;
  const hang = (a, b, sag, lw) => { c.lineWidth = Math.max(0.7, lw * u); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag * 2, b[0], b[1]); c.stroke(); };
  const tip = (i) => [pins[i][0], pins[i][1] - 13 * u], wall = (y, inn = 8) => [edge(y * s) + inn * s, y * s];
  // 하늘을 건너 멀리 가는 선
  if (wide && (home || W >= 1280)) { const x0 = home ? W * 0.47 : tip(0)[0] - H * 0.22, gap = home ? W * 0.05 : H * 0.05; [0, 1, 2].forEach((i) => hang(tip(i), [x0 + gap * i, -14], H * 0.035 + i * 3, 1.7)); hang(tip(5), [x0 - gap * 1.4, -14], H * 0.06, 1.3); }
  else if (home) [0, 5].forEach((i, n) => hang(tip(i), [-12, H * (0.43 + n * 0.045)], H * (0.02 + n * 0.012), 1.3));
  // 건물로 들어가는 선
  hang(tip(3), wall(150), 14 * s, 1.8); hang(tip(4), wall(250), 22 * s, 1.8); hang(tip(7), wall(430), 26 * s, 2.2); hang(tip(6), wall(360), 60 * s, 1.4);
  // 변압기에서 올라가는 짧은 선과 남은 선을 감아 둔 고리
  hang(p(84, 32), tip(5), 10 * u, 1.8); hang(p(84, 19), tip(6), 12 * u, 1.8);
  for (let i = 0; i < 4; i++) { const q = p(212 + J(8), 20 + J(6)); c.lineWidth = Math.max(0.7, 1.6 * u); c.beginPath(); c.ellipse(q[0], q[1], (15 + J(5)) * u, (19 + J(6)) * u, 0.3 + J(0.5), 0, 7); c.stroke(); }
  // 기둥을 타고 내려가는 다발
  for (let i = 0; i < 6; i++) { const o = 9 + J(12); let a = p(60 + i * 22, o); for (let y = 160 + i * 14; y < len + 40; y += 90) { const b = p(y, (i % 2 ? 1 : -1) * (9 + (y / len) * 5) + J(6)); hang(a, b, J(6) * u, i < 2 ? 3 : 1.5); a = b; } }
  // 아래로 지나가는 굵은 통신선
  if (home && wide) { hang(p(186, 6), [W * 0.47, H + 12], H * 0.06, 3.4); hang(p(196, 6), [W * 0.515, H + 12], H * 0.05, 1.6); }
  else if (home) { hang(p(186, 6), [-12, H * 0.82], H * 0.04, 2.6); hang(p(200, 6), [-12, H * 0.85], H * 0.05, 1.2); }
  else hang(p(186, 6), [p(len)[0] - H * (W >= 1280 ? 0.16 : 0.03), H + 12], H * 0.03, 3);
}

// tone: 다 그린 뒤 이 색으로 칠한다(밤에는 하얀 건물과 전봇대). 창문은 뚫려 있어 어두운 하늘이 비친다
export function paintStreet(canvas, P, dpr, tone = null) {
  const q = Math.min(dpr, 1.5), w = Math.round(P.W * q), h = Math.round(P.H * q), { s, rx, lx } = P;
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext('2d', { willReadFrequently: true }), r = rng(260);
  const reset = () => c.setTransform(q, 0, 0, q, 0, 0);
  const poly = (pts, X) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(p[0]), p[1] * s)); c.closePath(); };
  const line = (pts, X, lw) => { // 점들을 부드럽게 잇는다
    c.lineWidth = Math.max(0.6, lw * s * (X === lx ? Math.min(1, P.kl * 1.15) : 1)); c.beginPath(); c.moveTo(X(pts[0][0]), pts[0][1] * s);
    for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(X(pts[i][0]), pts[i][1] * s, X((pts[i][0] + pts[i + 1][0]) / 2), ((pts[i][1] + pts[i + 1][1]) / 2) * s);
    const e = pts[pts.length - 1]; c.lineTo(X(e[0]), e[1] * s); c.stroke();
  };
  reset(); c.fillStyle = c.strokeStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round';

  /* 덩어리(noBuilding이면 건물은 빼고 전봇대만: 배너에서 쓴다) */
  const house = !P.noBuilding;
  if (house) poly([...RIGHT, [2600, 1500], [2600, -20]], rx), c.fill();
  // 벽에 붙은 배관, 실외기, 받침대
  if (house) for (const [x, y, bw, bh] of [[812, 64, 12, 7], [815, 212, 10, 26], [818, 268, 9, 5], [861, 380, 12, 5], [862, 468, 11, 16], [902, 575, 12, 22], [906, 612, 9, 5], [1002, 775, 14, 6], [994, 842, 16, 24], [983, 936, 14, 7]]) c.fillRect(rx(x), y * s, bw * s * P.kr + 1, bh * s);
  if (!P.noLamp) {
    poly([[700, 1306], [712, 1295], [728, 1300], [743, 1297], [746, 1330], [760, 1342], [766, 1340], [896, 1500], [836, 1500], [736, 1364], [727, 1354], [722, 1333], [706, 1327]], rx); c.fill();
    poly([[764, 1300], [770, 1290], [778, 1296], [922, 1436], [910, 1446]], rx); c.fill();
    poly([[874, 1452], [884, 1443], [918, 1440], [900, 1472]], rx); c.fill();
  }
  if (!P.noLeft) {
    poly([...LEFT, [-40, 1500]], lx); c.fill();
    poly([[184, 1136], [240, 1097], [256, 1104], [262, 1121], [200, 1158]], lx); c.fill();
  }
  if (P.pole) poleMass(c, P);
  // 오른쪽 벽의 젖은 자국
  if (house) for (let i = 0; i < 520; i++) {
    const t = r(), y = 985 + t * 360, x = at(RIGHT, y) - r() * r() * 34 * (1 - Math.abs(t - 0.45));
    c.globalAlpha = 0.35 + r() * 0.65; c.fillRect(rx(x), y * s, (2 + r() * 5) * s * P.kr, (3 + r() * 14) * s);
  }
  c.globalAlpha = 1;

  /* 창문: 하늘이 비치게 뚫고 창살을 남긴다 */
  if (house) WINDOWS.forEach(([a, b, d, e, nx, ny, bad]) => {
    const pt = (u, v) => [(a[0] * (1 - u) + b[0] * u) * (1 - v) + (e[0] * (1 - u) + d[0] * u) * v, (a[1] * (1 - u) + b[1] * u) * (1 - v) + (e[1] * (1 - u) + d[1] * u) * v];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      if (bad && (i + j * nx + 1) % bad === 0 && r() < 0.6) continue;
      const g = 0.075, u0 = (i + g) / nx, u1 = (i + 1 - g) / nx, v0 = (j + g) / ny, v1 = (j + 1 - g) / ny;
      c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 0.9 + r() * 0.1;
      poly([pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)], rx); c.fill();
    }
  });
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  burn(c, w, h, q, 77);

  /* 가는 것들은 태우지 않고 위에 긋는다 */
  reset(); c.fillStyle = c.strokeStyle = INK;
  // 오른쪽 건물에서 늘어진 굵은 전선
  const drop = [[913, 520], [917, 640], [918, 780], [913, 920], [903, 1060], [884, 1170], [862, 1254], [844, 1320], [829, 1370], [822, 1440], [818, 1510]];
  if (house) line(drop.slice(0, 5), rx, 8.5), line(drop.slice(2, 8), rx, 7.5), line(drop.slice(5), rx, 6.5);
  if (P.pole) poleWires(c, P, r);
  if (!P.noLamp) {
    for (let i = 0; i < 7; i++) line([[792 + i * 17, 1332 + i * 17.5], [780 + i * 17.5, 1350 + i * 17.5]], rx, 2.6);
    line([[778, 1322], [896, 1448]], rx, 3); line([[700, 1373], [712, 1360], [723, 1350]], rx, 5); line([[729, 1391], [738, 1400]], rx, 6);
  }
  if (!P.noLeft) {
    const J = (n) => (r() - 0.5) * n;
    // 전봇대를 타고 내려오는 굵은 다발
    [[46, 160, 9], [55, 168, 6], [61, 173, 3], [68, 175, 2], [74, 178, 13], [82, 183, 6], [87, 187, 3], [94, 191, 9], [102, 197, 7], [107, 199, 2]].forEach(([x0, x1, lw], i) => {
      const mid = [[x0 + (x1 - x0) * 0.32 + J(3), 240], [x0 + (x1 - x0) * 0.66 + J(4), 480], [x1 - 6, 640]];
      line([[x0, -20], ...mid, [x1 + 4 + J(8), 760], [x1 + 18 + J(16), 850 + i * 12], [222 + J(16), 960 + i * 10]], lx, lw);
      if (lw > 5) line([[x1 - 2, 640], [x1 + 10 + J(10), 800], [218 + J(14), 900], [226 + J(16), 1010], [246 + J(12), 1100]], lx, lw * 0.8);
    });
    for (let i = 0; i < 26; i++) { const y = 660 + r() * 400, x = 176 + (y - 660) * 0.13; line([[x + J(20), y], [x + J(60), y + 20 + r() * 40], [x + 12 + J(26), y + 60 + r() * 50]], lx, 1.2 + r() * 2.4); }
    const spine = [[180, 660], [190, 770], [206, 880], [222, 990], [244, 1090], [280, 1180], [326, 1262], [382, 1366], [428, 1444], [470, 1500]];
    for (let i = 0; i < 24; i++) { const o = J(22), k = 3 + J(5); line(spine.map(([x, y], n) => [x + o * (n < 6 ? 1 : 0.35) + J(n < 6 ? 17 : 5), y + J(10)]), lx, i < 4 ? 6.5 : k > 3 ? 2.6 : 1.5); }
    // 애자, 조임쇠, 매듭
    for (let i = 0; i < 110; i++) { const t = r() * 4.6, n = t | 0, u = t - n, a = spine[n], b = spine[n + 1], x = a[0] + (b[0] - a[0]) * u + J(24), y = a[1] + (b[1] - a[1]) * u; c.save(); c.translate(lx(x), y * s); c.rotate(J(2)); c.fillRect(-5 * s, -3 * s, (5 + r() * 12) * s, (3 + r() * 8) * s); c.restore(); }
    // 감아 둔 전선 고리
    const ring = (x, y, a, b, rot, lw, n = 1) => { for (let i = 0; i < n; i++) { c.lineWidth = Math.max(0.7, lw * s); c.beginPath(); c.ellipse(lx(x) + J(5) * s, (y + J(6)) * s, (a + J(7)) * s * Math.max(0.8, P.kl), (b + J(6)) * s, rot + J(0.4), 0, 7); c.stroke(); } };
    ring(256, 856, 28, 30, 0.2, 4, 3); ring(240, 940, 34, 24, 0.5, 2.4, 3); ring(196, 1000, 31, 28, 0.1, 6, 3); ring(262, 990, 52, 26, 0.9, 2, 4); ring(282, 1004, 62, 34, 0.95, 1.6, 4); ring(222, 872, 24, 60, -0.35, 1.8, 3); ring(236, 1080, 22, 34, 0.2, 2, 3);
    // 건물에서 전봇대로 건너가는 전선
    [[96, 996, 168, 970], [104, 1010, 178, 984], [116, 1032, 190, 1004], [60, 936, 190, 880], [8, 856, 200, 800]].forEach(([a, b, d, e], i) => line([[a, b], [(a + d) / 2, (b + e) / 2 + 12], [d, e]], lx, i < 3 ? 3 : 1.6));
    line([[240, 1106], [226, 1146], [214, 1184]], lx, 8); line([[254, 1114], [246, 1150], [236, 1192]], lx, 7);
    line([[204, 770], [176, 900], [166, 960], [172, 1010]], lx, 2);
  }
  if (tone) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = tone; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
}
