// 비 소리: 어느 화면에서나 노래 밑에 깔린다. 雨 단추로 끄고 켜며, 그 선택은 이 브라우저가 기억한다
// 원본(media/sound/rain.mp3)은 4분짜리이고 앞 1초에 들어오고 끝 4초에 빠진다. 그 자리는 돌리지 않는다
// 끊기지 않게: 같은 소리를 두 개 열어, 하나가 끝나 가면 다른 하나를 처음(FROM)에서 미리 틀어 4초 동안 겹쳐 넘긴다
// (되감기를 하면 그 자리를 다시 읽는 동안 소리가 잠깐 빈다. 겹쳐 넘기면 이음매도 들리지 않는다)
// 원본이 노래보다 30dB쯤 작다. 노래 소리 크기(음악 막대의 소리 크기)를 따라가며, 늘 노래보다 조금 작게 깐다
// 기본 소리 크기(0.6)에서 2배쯤(+6dB). 크기를 끝까지 올려도 봉우리가 1을 넘지 않는다
import { store } from './util.js';

const SRC = 'media/sound/rain.mp3', FROM = 2.5, TO = 236, X = 4, LEVEL = 3.3, KEY = 'gf-rain';

export function createRain(btn) {
  const els = [0, 1].map(() => { const e = new Audio(); e.preload = 'auto'; e.src = SRC; return e; });
  const w = [1, 0];            // 두 소리의 몫(겹쳐 넘길 때만 둘 다 난다)
  let cur = 0, fading = false, tick = null, fallback = false, primed = false;
  let want = store.get(KEY, true), ctx = null, master = null, fades = null, vol = store.get('gf-player', {}).vol ?? 0.6;

  const apply = (i) => {
    if (fades) { fades[i].gain.setTargetAtTime(w[i], ctx.currentTime, 0.02); els[i].volume = 1; }
    else els[i].volume = Math.min(1, LEVEL * vol) * w[i];
  };
  const level = () => { if (master) master.gain.value = LEVEL * vol; apply(0); apply(1); };
  level(); document.addEventListener('gf-volume', (e) => { vol = e.detail; level(); });
  const draw = () => btn.setAttribute('aria-pressed', !els[cur].paused || fading);
  const cue = (e) => { if (e.paused && Math.abs(e.currentTime - FROM) > 0.05) e.currentTime = FROM; };

  // 쉬고 있는 쪽은 늘 FROM에 세워 두고 미리 읽어 둔다. 처음 듣는 쪽만 0초부터(들어오는 소리 그대로)
  els[1].addEventListener('loadedmetadata', () => { if (els[1].paused && !fading) cue(els[1]); }, { once: true });

  function finish() {
    clearInterval(tick); tick = null;
    const a = els[cur]; cur = 1 - cur; fading = false;
    w[cur] = 1; w[1 - cur] = 0; apply(0); apply(1);
    a.pause(); cue(a); draw();
  }
  function step() {
    const b = els[1 - cur], p = Math.min(1, Math.max(0, (b.currentTime - FROM) / X));
    w[cur] = Math.cos(p * Math.PI / 2); w[1 - cur] = Math.sin(p * Math.PI / 2); apply(0); apply(1);
    if (p >= 1 || els[cur].ended) finish();
  }
  function watch() {
    const a = els[cur];
    if (fallback) { if (a.currentTime > TO) a.currentTime = FROM; return; }
    if (fading || a.paused || a.currentTime < TO - X) return;
    const b = els[1 - cur]; fading = true; cue(b);
    b.play().then(() => { if (fading && !tick) tick = setInterval(step, 50); })
      .catch(() => { fading = false; fallback = true; w[1 - cur] = 0; apply(1 - cur); draw(); }); // 둘째 소리를 못 틀면 예전처럼 되감는다
  }
  els.forEach((e, i) => {
    e.addEventListener('timeupdate', () => { if (i === cur) watch(); else if (fading) step(); });
    e.addEventListener('ended', () => {
      if (i !== cur) return;
      if (fading) finish(); else { e.currentTime = FROM; e.play().catch(() => {}); }
    });
    e.addEventListener('play', draw); e.addEventListener('pause', draw);
  });

  // 소리를 키우는 길: 이 페이지에서 처음 누를 때 만든다(그 전엔 브라우저가 소리를 막는다)
  function boost() {
    if (ctx) return;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try {
      ctx = new C(); master = ctx.createGain(); master.connect(ctx.destination);
      fades = els.map((e, i) => { const g = ctx.createGain(); g.gain.value = w[i]; ctx.createMediaElementSource(e).connect(g).connect(master); return g; });
      level();
    } catch { ctx = null; master = null; fades = null; level(); }
  }
  // 아이폰은 소리마다 한 번은 누를 때 틀어 봐야 나중에 혼자 튼다. 쉬는 쪽을 소리 없이 한 번 틀었다 멈춘다
  function prime() {
    if (primed || fading) return; primed = true;
    const b = els[1 - cur]; if (!b.paused) return;
    b.play().then(() => { if (!fading && 1 - cur === els.indexOf(b)) { b.pause(); cue(b); } }).catch(() => { primed = false; });
  }
  async function start(touched) {
    if (touched) { boost(); prime(); }
    try { if (ctx?.state === 'suspended') await ctx.resume(); await els[cur].play(); } catch { /* 아직 막혀 있다: 다음에 누를 때 다시 */ }
    if (ctx?.state === 'running' && !els[cur].paused) disarm();
    draw();
  }
  const stop = () => { if (fading) finish(); els.forEach((e) => e.pause()); draw(); };

  btn.addEventListener('click', () => {
    if (!els[cur].paused || fading) { want = false; store.set(KEY, false); stop(); return; }
    want = true; store.set(KEY, true); start(true);
  });
  // 들어오자마자 틀어 보고, 브라우저가 막으면 처음 누르거나(손을 뗄 때) 키를 칠 때 튼다. 雨를 누른 거면 그 단추가 알아서 한다
  const EV = ['pointerup', 'touchend', 'click', 'keydown'];
  function wake(e) { if (want && !e.target.closest?.('.rain')) start(true); }
  function disarm() { EV.forEach((t) => document.removeEventListener(t, wake, true)); }
  EV.forEach((t) => document.addEventListener(t, wake, true));
  if (want) start(false);
  draw();
}
