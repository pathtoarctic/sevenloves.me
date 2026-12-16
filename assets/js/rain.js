// 비 소리: 어느 화면에서나 노래 밑에 깔린다. 雨 단추로 끄고 켜며, 그 선택은 이 브라우저가 기억한다
// 원본(media/sound/rain.mp3)은 4분짜리이고 앞 1초에 들어오고 끝 4초에 빠진다. 그 자리를 빼고 돌려야 4분마다 소리가 꺼지지 않는다
// 원본이 노래보다 30dB쯤 작다. 노래 소리 크기(음악 막대의 소리 크기)를 따라가며, 늘 노래보다 조금 작게 깐다
// 기본 소리 크기(0.6)에서 2배쯤(+6dB). 크기를 끝까지 올려도 봉우리가 1을 넘지 않는다
import { store } from './util.js';

const SRC = 'media/sound/rain.mp3', FROM = 2.5, TO = 236, LEVEL = 3.3, KEY = 'gf-rain';

export function createRain(btn) {
  const a = new Audio(); a.preload = 'auto'; a.src = SRC;
  let want = store.get(KEY, true), ctx = null, gain = null, vol = store.get('gf-player', {}).vol ?? 0.6;
  const level = () => { if (gain) gain.gain.value = LEVEL * vol; else a.volume = Math.min(1, LEVEL * vol); };
  level(); document.addEventListener('gf-volume', (e) => { vol = e.detail; level(); });
  const draw = () => { const on = !a.paused; btn.setAttribute('aria-pressed', on); };
  a.addEventListener('timeupdate', () => { if (a.currentTime > TO) a.currentTime = FROM; });
  a.addEventListener('ended', () => { a.currentTime = FROM; a.play().catch(() => {}); });
  a.addEventListener('play', draw); a.addEventListener('pause', draw);

  // 소리를 키우는 길: 이 페이지에서 처음 누를 때 만든다(그 전엔 브라우저가 소리를 막는다)
  function boost() {
    if (ctx) return;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { ctx = new C(); gain = ctx.createGain(); a.volume = 1; level(); ctx.createMediaElementSource(a).connect(gain).connect(ctx.destination); } catch { ctx = null; gain = null; level(); }
  }
  async function start(touched) {
    if (touched) boost();
    try { if (ctx?.state === 'suspended') await ctx.resume(); await a.play(); } catch { /* 아직 막혀 있다: 다음에 누를 때 다시 */ }
    if (ctx?.state === 'running' && !a.paused) disarm();
    draw();
  }
  const stop = () => { a.pause(); draw(); };

  btn.addEventListener('click', () => {
    if (!a.paused) { want = false; store.set(KEY, false); stop(); return; }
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
