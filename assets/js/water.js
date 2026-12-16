// 물과 비. 파문은 WebGL 망점으로, 금붕어와 선택 영역은 그 위의 캔버스에 그린다.
import { Fish } from './fish.js';
import { CELL } from './fish3d.js';
import { rng } from './street.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uDpr; uniform vec4 uRip[20]; uniform vec3 uDot;
out vec4 o;
void main(){
  vec2 q = vec2(gl_FragCoord.x/uDpr, uRes.y - gl_FragCoord.y/uDpr);
  float h = 0., ring = 0.;
  for(int i=0;i<20;i++){
    vec4 k = uRip[i]; if(k.w<=0.) continue;
    float L = length(q-k.xy), R = 6.+k.z*64., fade = 1.-k.z/2.6; if(fade<=0.) continue;
    float w = 10.+k.z*5.;
    h += (exp(-pow((L-R)/w,2.)) + .45*exp(-pow((L-R*.55)/w,2.)))*fade*fade*k.w;
    // 물을 누른 파문에만 얇은 테를 남긴다
    ring += (smoothstep(1.1,.3,abs(L-R)) + .6*smoothstep(1.1,.3,abs(L-R*.55)))*fade*step(.9,k.w);
  }
  // 잔잔할 때는 비어 있고, 물결이 지나간 자리에만 망점이 돋는다
  float gr = clamp(h,0.,1.2)*3.7;
  vec2 g = mod(q,12.)-6.;
  float a = smoothstep(gr+.6/uDpr, gr-.6/uDpr, length(g))*clamp(h*3.,0.,.72);
  a = max(a, clamp(ring,0.,1.)*.5);
  o = vec4(uDot*a, a);
}`;

const LABEL = '700 10px "Noto Sans HK","Pretendard Variable",Pretendard,sans-serif';

export class Water {
  constructor(canvas, fishCanvas, rainCanvas, colors) {
    this.canvas = canvas; this.pond = fishCanvas; this.rain = rainCanvas;
    this.pctx = fishCanvas.getContext('2d'); this.rctx = rainCanvas.getContext('2d'); this.colors = colors;
    this.tiny = document.createElement('canvas'); this.tctx = this.tiny.getContext('2d'); this.lines = document.createElement('canvas'); this.lctx = this.lines.getContext('2d');
    this.fish = []; this.food = []; this.ripples = []; this.drops = [];
    this.zone = { x0: 0, y0: 0, x1: 100, y1: 100 }; this.edge = () => 1e9;
    this.visible = true; this.raining = true; this.running = false; this.pointer = null; this.random = rng(20261215);
    try { this.initGL(); } catch (e) { console.warn(e); this.gl = null; }
    this.loop = this.loop.bind(this);
    document.addEventListener('visibilitychange', () => { this.last = 0; if (!document.hidden) this.kick(); });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.gl = null; canvas.style.visibility = 'hidden'; });
  }

  initGL() {
    const gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(['uRes', 'uDpr', 'uRip', 'uDot'].map((k) => [k, gl.getUniformLocation(pr, k)]));
    gl.uniform3fv(this.u.uDot, [1, 3, 5].map((i) => parseInt(this.colors.dot.slice(i, i + 2), 16) / 255));
    this.rip = new Float32Array(80); this.gl = gl;
  }

  // 낮·밤: 점 색과 물고기 색을 바꾼다(비와 선택 영역은 그릴 때마다 this.night를 본다)
  setColors(colors, night) {
    this.colors = colors; this.night = night;
    if (this.gl) { this.gl.uniform3fv(this.u.uDot, [1, 3, 5].map((i) => parseInt(colors.dot.slice(i, i + 2), 16) / 255)); }

  }

  resize(w, h) {
    this.w = w; this.h = h; this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [this.canvas, this.pond, this.rain, this.lines]) { c.width = Math.round(w * this.dpr); c.height = Math.round(h * this.dpr); }
    this.gl?.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  // 글자가 놓인 자리. 물고기가 그 뒤를 지날 때 옅게 한다

  setFish(list) {
    this.fish = list.map((o) => new Fish(o));
  }

  feed(x, y) {
    for (let i = 0; i < 5; i++) this.food.push({ x: x + (this.random() - 0.5) * 46, y: y + (this.random() - 0.5) * 46, age: 0 });
    this.ripple(x, y, 1);
    this.kick();
  }

  ripple(x, y, amp) { this.ripples.push({ x, y, t: 0, amp }); if (this.ripples.length > 20) this.ripples.shift(); }

  kick() { if (!this.running && !document.hidden) { this.running = true; this.last = 0; requestAnimationFrame(this.loop); } }

  // 움직임을 멈춘 화면: 한 장만 그린다
  still() { this.raining = false; this.drops = []; this.ripples = []; this.food = []; this.render(); }

  loop(now) {
    if (document.hidden || !this.active()) { this.running = false; return; }
    requestAnimationFrame(this.loop);
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
    this.last = now; this.tick(dt); this.render();
  }

  active() { return this.visible && (this.raining || this.food.length || this.ripples.length); }

  tick(dt) {
    if (this.pointer) this.pointer.fast *= Math.exp(-dt * 2);
    for (const f of this.fish) f.step(dt, this.zone, this.food, this.fish, this.pointer);
    for (const f of this.food) { f.age += dt; if (f.eaten) this.ripple(f.x, f.y, 0.55); }
    this.food = this.food.filter((f) => !f.eaten && f.age < 14);
    for (const r of this.ripples) r.t += dt;
    this.ripples = this.ripples.filter((r) => r.t < 2.6);
    if (this.raining) {
      this.debt = (this.debt || 0) + 26 * (this.w / 1440 + 0.25) * dt;
      while (this.debt > 1) { this.debt--; this.drops.push({ x: this.random() * this.w, y: this.random() * this.h * 1.02, t: 0, d: 0.42 + this.random() * 0.3 }); }
    }
    for (const d of this.drops) {
      d.t += dt / d.d;
      if (d.t >= 1) { d.done = true; if (d.x < this.edge(d.y) && this.random() < 0.3) this.ripple(d.x, d.y, 0.16 + this.random() * 0.24); }
    }
    this.drops = this.drops.filter((d) => !d.done);
  }

  // 선택 영역 안을 네모 조각으로 뭉갠다
  pixelate(c, b, w, h, px) {
    const q = this.dpr, nx = Math.max(1, Math.round(w / px)), ny = Math.max(1, Math.round(h / px)), x = Math.round((b.x - w / 2) * q), y = Math.round((b.y - h / 2) * q), W = Math.round(nx * px * q), H = Math.round(ny * px * q);
    const t = this.tctx, m = 4; if (this.tiny.width < nx * m || this.tiny.height < ny * (m + 1)) { this.tiny.width = nx * m + 40; this.tiny.height = ny * (m + 1) + 50; }
    t.clearRect(0, 0, this.tiny.width, this.tiny.height); t.imageSmoothingEnabled = true; t.imageSmoothingQuality = 'high';
    t.drawImage(this.pond, x, y, W, H, 0, 0, nx * m, ny * m); t.drawImage(this.tiny, 0, 0, nx * m, ny * m, 0, ny * m, nx, ny);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(x, y, W, H); c.imageSmoothingEnabled = false; c.drawImage(this.tiny, 0, ny * m, nx, ny, x, y, W, H); c.restore();
  }

  render() {
    const { w, h, dpr } = this;
    if (this.gl) {
      const gl = this.gl, u = this.u; this.rip.fill(0);
      this.ripples.forEach((r, i) => this.rip.set([r.x, r.y, r.t, r.amp], i * 4));
      gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uDpr, dpr); gl.uniform4fv(u.uRip, this.rip);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    const c = this.pctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h);
    for (const f of [...this.fish].sort((p, q) => p.z - q.z)) f.draw(c, dpr); // 먼 것부터
    for (const f of this.fish) for (const b of f.boxes) if (b.mosaic) this.pixelate(c, b, b.cw * f.size, b.h * f.size, Math.max(8, Math.round(f.size * CELL * 1.414))); // 점 격자의 한 주기에 맞춰야 얼룩지지 않는다
    c.fillStyle = this.colors.fish;
    for (const f of this.food) { c.beginPath(); c.arc(f.x, f.y, 2.6, 0, 7); c.fill(); }
    // 선택 영역: 검은 점 위에서는 희게, 흰 점과 바탕 위에서는 검게(흰 선을 밑에 깔고 전체를 뒤집는다)
    const l = this.lctx; l.setTransform(dpr, 0, 0, dpr, 0, 0); l.clearRect(0, 0, w, h); l.lineWidth = 1; l.font = LABEL; l.textBaseline = 'top'; l.strokeStyle = l.fillStyle = '#fff';
    for (const f of this.fish) for (const b of f.boxes) {
      const bw = Math.round(b.cw * f.size), bh = Math.round(b.h * f.size), x = Math.round(b.x - bw / 2) + 0.5, y = Math.round(b.y - bh / 2) + 0.5;
      l.strokeRect(x, y, bw, bh);
      if (b.grip) for (const [gx, gy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) l.fillRect(x + gx * bw - 2.5, y + gy * bh - 2.5, 5, 5);
      // 이름표는 물고기가 비는 쪽 모서리에
      if (b.label) { const right = f.side * b.ax > 0; l.textAlign = right ? 'right' : 'left'; l.fillText(b.label, right ? x + bw - 6 : x + 6, b.low ? y + bh - 16 : y + 6); }
    }
    // 밤에는 바탕이 어두워 흰 선을 그대로 얹고, 밝은 점 위에서만 뒤집혀 어둡게 보인다
    for (const mode of this.night ? ['difference'] : ['destination-over', 'difference']) { c.globalCompositeOperation = mode; c.drawImage(this.lines, 0, 0, w, h); }
    c.globalCompositeOperation = 'source-over';

    // 비: 위쪽 소실점에서 이쪽으로 떨어진다
    const r = this.rctx; r.setTransform(dpr, 0, 0, dpr, 0, 0); r.clearRect(0, 0, w, h); r.lineCap = 'round'; r.lineWidth = 1;
    const vx = w * 0.42, vy = -h * 1.1;
    for (const dark of [true, false]) {
      r.strokeStyle = dark !== !!this.night ? 'rgba(16,18,20,.26)' : this.night ? 'rgba(200,206,208,.24)' : 'rgba(225,228,229,.34)'; r.beginPath();
      for (const d of this.drops) {
        if (d.x < this.edge(d.y) !== dark) continue;
        const t = d.t * d.t, a = 0.5 + t * 0.5, b = Math.max(0.5, a - 0.022 - t * 0.02);
        r.moveTo(vx + (d.x - vx) * a, vy + (d.y - vy) * a); r.lineTo(vx + (d.x - vx) * b, vy + (d.y - vy) * b);
      }
      r.stroke();
    }
  }
}
