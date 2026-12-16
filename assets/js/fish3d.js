// 금붕어. 굵은 점으로 찍은 옆모습이지만, 속은 입체라서 몸을 돌리면 앞모습까지 점으로 이어진다.
// 먼저 입체를 아주 작게 그려 밝기만 얻고, 그것을 45도 격자의 점으로 옮긴다.
const W = 132, H = 92, N = 132; // 윤곽 그림의 크기, 몸길이를 1로 맞추는 값
export const CELL = 4.1 / 132; // 점 간격(몸길이 비율). 크게 하면 점이 굵어진다

/* ── 그물 짜기 ─────────────────────────── */
// 점 몇 개를 지나는 부드러운 선
function curve(pts) {
  const n = pts.length - 1, at = (i) => pts[Math.max(0, Math.min(n, i))];
  return (t) => {
    const s = Math.max(0, Math.min(0.99999, t)) * n, i = Math.floor(s), f = s - i, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
  };
}

// 두 윤곽선 사이를 타원 고리로 이어 붙인다. thick: 두께, out: 좌우로 벌어지는 정도
function loft(mesh, { top, bottom, thick, out = () => 0, fin = 0, rings = 40, sides = 28 }) {
  const A = curve(top), B = curve(bottom), base = mesh.pos.length / 3, P = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, u = 0.5 - 0.5 * Math.cos(Math.PI * t), a = A(u), b = B(u), th = thick(u);
    for (let j = 0; j < sides; j++) {
      const q = (j / sides) * Math.PI * 2, c = Math.cos(q), s = Math.sin(q), m = 0.5 + 0.5 * c;
      P.push([b[0] + (a[0] - b[0]) * m, b[1] + (a[1] - b[1]) * m, th * s + out(u, c)]);
      mesh.pos.push((P.at(-1)[0] - W / 2) / N, (H / 2 - P.at(-1)[1]) / N, P.at(-1)[2] / N); mesh.info.push(u, c, fin);
    }
  }
  const nor = P.map(() => [0, 0, 0]);
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides, q = [i * sides + j, i * sides + k, (i + 1) * sides + k, (i + 1) * sides + j];
    for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) {
      mesh.idx.push(...t.map((v) => v + base));
      const [a, b, c] = t.map((v) => P[v]), e = b.map((v, n) => v - a[n]), f = c.map((v, n) => v - a[n]);
      const x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const v of t) for (let n = 0; n < 3; n++) nor[v][n] += x[n];
    }
  }
  // 고리 가운데에서 바깥을 보도록 방향을 맞춘다
  let sign = 0; const mid = Math.floor(rings / 2) * sides; for (let j = 0; j < sides; j++) { const c = P[mid], o = P[mid + sides / 2], p = P[mid + j]; sign += nor[mid + j].reduce((s, v, n) => s + v * (p[n] - (c[n] + o[n]) / 2), 0); }
  for (const n of nor) { const l = Math.hypot(...n) * Math.sign(sign) || 1; mesh.nor.push(n[0] / l, -n[1] / l, n[2] / l); }
}

function build() {
  const mesh = { pos: [], nor: [], info: [], idx: [] }, blade = (t) => (u) => t * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.6))), tip = (u) => 1 - u * u * u * u;
  // 몸: 꼬리 밑동 → 입
  const girth = curve([[1.4], [2.8], [6.2], [12], [16.8], [18.8], [18], [14.2], [9.4], [4.6], [0]]);
  loft(mesh, {
    top: [[54, 50.4], [60, 48.2], [66, 43.6], [74, 36.4], [84, 31.4], [95, 30], [106, 31.6], [115, 36.4], [121.5, 41.8], [126, 47], [127.4, 51]],
    bottom: [[54, 53.6], [60, 56], [66, 60.4], [74, 66], [84, 70], [95, 71], [106, 69.2], [115, 65], [121.5, 60], [126, 55], [127.4, 51]],
    thick: (u) => girth(u)[0], rings: 72, sides: 48,
  });
  // 등지느러미: 뒤로 누운 세모 돛
  loft(mesh, { top: [[60, 49], [62.5, 36], [66, 23], [73, 11]], bottom: [[101, 35], [92, 28], [82, 20.5], [73.4, 11.2]], thick: blade(2.4), out: (u, c) => Math.sin(u * 2.4) * 1.5 * c * tip(u), fin: 1 });
  for (const s of [1, -1]) {
    // 꼬리: 위아래 두 갈래가 좌우로 한 쌍씩
    loft(mesh, { top: [[61, 49], [48, 40], [32, 33.5], [15, 29.5], [4, 38]], bottom: [[61, 55], [48, 55], [34, 52], [17, 50], [4.2, 38.4]], thick: blade(2.2), out: (u, c) => s * (0.8 + u * u * 13 + c * u * 3 * tip(u)), fin: 2 });
    loft(mesh, { top: [[58, 50], [46, 60], [38, 72], [32, 83], [35, 91]], bottom: [[66, 56], [66, 67], [62, 78], [53, 87], [35.4, 91.2]], thick: blade(2.2), out: (u, c) => s * (0.8 + u * u * 10 - c * u * 3 * tip(u)), fin: 2 });
    // 배지느러미와 가슴지느러미
    loft(mesh, { top: [[78, 62], [74, 72], [69, 79], [64, 83]], bottom: [[92, 64], [89, 75], [80, 82], [64.4, 83.2]], thick: blade(1.8), out: (u) => s * (8 + u * 7), fin: 1 });
    loft(mesh, { top: [[100, 60], [98.5, 72], [100, 82], [106, 88.6]], bottom: [[113, 59], [114.5, 70], [113, 81], [106.6, 88.8]], thick: blade(1.8), out: (u) => s * (11 + u * 8), fin: 1 });
  }
  return mesh;
}

/* ── 그리기 ───────────────────────────── */
const VERT = `#version 300 es
in vec3 aPos, aNor, aInfo;
uniform vec4 uTurn; uniform vec2 uBeat; uniform float uZoom, uBend;
out vec3 vNor, vInfo, vRaw; out float vFar;
vec3 swim(vec3 p){
  float back = clamp(.42 - p.x, 0., 1.), k = aInfo.z > 1.5 ? 1. : 0., f = aInfo.z > .5 ? aInfo.x*aInfo.x : 0.;
  float w = sin(uBeat.x + p.x*5.2);
  float d = p.x - .06; p.z += uBend*d*d; // 도는 쪽으로 몸이 휜다
  p.z += w*back*back*.16*uBeat.y + f*.024*sin(uBeat.x*1. + aInfo.x*2.6 + aInfo.y*1.4)*uBeat.y;
  p.y += f*(.022 + .03*k)*sin(uBeat.x - 1.1 - aInfo.x*1.6)*uBeat.y;
  return p;
}
// x: 헤엄치는 방향, y: 내려다보는 각, z: 고개를 드는 각, w: 몸을 기울이는 각
mat3 turn(vec4 a){
  vec4 c = cos(a), s = sin(a);
  mat3 Y = mat3(c.x,0.,-s.x, 0.,1.,0., s.x,0.,c.x), X = mat3(1.,0.,0., 0.,c.y,s.y, 0.,-s.y,c.y), Z = mat3(c.z,s.z,0., -s.z,c.z,0., 0.,0.,1.), B = mat3(1.,0.,0., 0.,c.w,s.w, 0.,-s.w,c.w);
  return X*Y*Z*B;
}
void main(){
  vec3 t = normalize(abs(aNor.z) < .8 ? cross(aNor, vec3(0.,0.,1.)) : cross(aNor, vec3(1.,0.,0.))), b = cross(aNor, t);
  vec3 p = swim(aPos), n = cross(swim(aPos + t*.004) - p, swim(aPos + b*.004) - p);
  if(dot(n, aNor) < 0.) n = -n;
  mat3 R = turn(uTurn); p = R*p; vNor = R*n; vInfo = aInfo; vRaw = aPos; vFar = p.z;
  float w = 1. - p.z*.34;
  gl_Position = vec4(p.xy*uZoom*2., -p.z*.6*w, w);
}`;
const TONE = `#version 300 es
precision highp float;
in vec3 vNor, vInfo, vRaw; in float vFar; uniform int uCoat; out vec4 o;
// 무늬에서 밝은 자리(1). 0 무늬 없음, 1 머리와 지느러미 끝만 어둡게, 2 얼룩, 3 등만 밝게
float pale(){
  if(uCoat == 1) return 1. - (vInfo.z > .5 ? step(.62, vInfo.x) : step(.23 + vRaw.y*.35, vRaw.x)*step(-.1, vRaw.y));
  if(uCoat == 2){ vec3 p = vRaw*vec3(11.,14.,13.); return step(.18, sin(p.x + 1.3*sin(p.y + .6)) * cos(p.y*.9 + 1.1*sin(p.z + p.x*.5)) + .25*sin(p.z*1.7 + p.x)); }
  if(uCoat == 3) return vInfo.z > .5 ? step(.25, vInfo.x)*step(vInfo.x, .6)*step(1.5, vInfo.z) : step(-.12, vRaw.y + sin(vRaw.x*16.)*.03 - .03);
  return 0.;
}
void main(){
  // 1이면 꽉 찬 점. 등을 따라 빛을 받는 자리만 점이 작아진다
  float fin = step(.5, vInfo.z); vec3 n = normalize(vNor);
  float lamp = clamp(dot(n, normalize(vec3(-.18,.8,.56))),0.,1.);
  float v = 1. - (1. - fin)*(.3*smoothstep(.55,.9,lamp) + .62*smoothstep(.90,.985,lamp)) - fin*.22*smoothstep(.35,.9,lamp);
  // 몸 뒤쪽 지느러미는 작은 점으로 물러난다
  if(vInfo.z > .5 && vInfo.z < 1.5) v *= mix(1., .2, smoothstep(-.03, -.11, vFar)); else if(fin > .5) v *= mix(1., .5, smoothstep(-.02,-.14, vFar));
  // 밝은 자리는 색을 바꾸지 않고 점만 작게 찍는다. 몸 가장자리는 조금 키워 윤곽을 남긴다
  v = mix(v, min(v, mix(mix(.13, .4, smoothstep(.45, .95, 1. - abs(n.z))), .2, fin)), pale());
  o = vec4(v, 0., 0., 1.);
}`;
const QUAD = `#version 300 es
in vec2 aAt; void main(){ gl_Position = vec4(aAt,0.,1.); }`;
const DOTS = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform vec2 uLow; uniform float uPx, uCell; uniform vec3 uInk; out vec4 o;
float tone(vec2 p){ return texture(uTex, p/uPx + .5).r; }
void main(){
  vec2 p = gl_FragCoord.xy - uLow - uPx*.5; mat2 m = mat2(.7071,.7071,-.7071,.7071); vec2 q = m*p/uCell, b = floor(q); float a = 0.;
  for(int i=0;i<4;i++){
    vec2 c = b + vec2(i&1, i>>1), w = c*m*uCell; float e = uCell*.3;
    float t = (tone(w) + tone(w+vec2(e,0.)) + tone(w-vec2(e,0.)) + tone(w+vec2(0.,e)) + tone(w-vec2(0.,e)))/5.;
    if(t < .06) continue;
    a = max(a, smoothstep(.5, -.5, length(p - w) - uCell*.56*sqrt(t)));
  }
  o = vec4(uInk, 1.)*a;
}`;

const LOW = 176; // 밝기를 얻는 작은 그림의 크기
let one;
function open() {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  canvas.width = canvas.height = 256;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const program = (v, f, names) => {
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, v)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    return { pr, vao: gl.createVertexArray(), u: Object.fromEntries(names.map((k) => [k, gl.getUniformLocation(pr, k)])) };
  };
  const body = program(VERT, TONE, ['uTurn', 'uBeat', 'uZoom', 'uBend', 'uCoat']), dots = program(QUAD, DOTS, ['uLow', 'uPx', 'uCell', 'uInk']), m = build();
  const fill = (pr, name, n, data) => { const l = gl.getAttribLocation(pr, name); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); };
  gl.bindVertexArray(body.vao); fill(body.pr, 'aPos', 3, m.pos); fill(body.pr, 'aNor', 3, m.nor); fill(body.pr, 'aInfo', 3, m.info);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.idx), gl.STATIC_DRAW);
  gl.bindVertexArray(dots.vao); fill(dots.pr, 'aAt', 2, [-1, -1, 3, -1, -1, 3]);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); const tex = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, LOW, LOW, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fbo = gl.createFramebuffer(), deep = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindRenderbuffer(gl.RENDERBUFFER, deep); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, LOW, LOW); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, deep);
  gl.clearColor(0, 0, 0, 0);
  return { canvas, gl, body, dots, fbo, count: m.idx.length };
}

const tint = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/* size: 몸길이(기기 픽셀), cell: 점 간격, coat: 무늬 번호. 그림은 돌려준 캔버스의 왼쪽 위 px×px 자리에 있다. 입체를 못 그리는 기기에서는 null */
export function shoot({ size, yaw = 0, view = 0.06, nose = 0, bank = 0, bend = 0, beat = 0, sway = 1, cell = size * CELL, coat = 0, ink = '#0b0c0d' }) {
  if (one === undefined) { try { one = open(); } catch (e) { console.warn(e); one = null; } one?.canvas.addEventListener('webglcontextlost', () => { one = undefined; }); }
  if (!one) return null;
  const { canvas, gl, body, dots, fbo, count } = one, px = Math.ceil(size * 1.3);
  if (canvas.width < px) canvas.width = canvas.height = px;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, LOW, LOW); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(body.pr); gl.bindVertexArray(body.vao); gl.uniform4f(body.u.uTurn, yaw, view, nose, bank); gl.uniform1f(body.u.uBend, bend); gl.uniform1i(body.u.uCoat, coat); gl.uniform2f(body.u.uBeat, beat, sway); gl.uniform1f(body.u.uZoom, size / px);
  gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  const top = canvas.height - px;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, top, px, px); gl.disable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(dots.pr); gl.bindVertexArray(dots.vao); gl.uniform2f(dots.u.uLow, 0, top); gl.uniform1f(dots.u.uPx, px); gl.uniform1f(dots.u.uCell, cell); gl.uniform3fv(dots.u.uInk, tint(ink));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return { canvas, px };
}
