import { $, $$, esc, store } from './util.js';
import { synth } from './sounds.js';

const YT = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/;
export const ytId = (u) => (String(u || '').match(YT) || [])[1] || null;
const mmss = (s) => (Number.isFinite(s) && s >= 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
const I = {
  play: '<svg viewBox="0 0 20 20"><path d="M5 2.5v15L17.5 10z"/></svg>',
  pause: '<svg viewBox="0 0 20 20"><path d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>',
  prev: '<svg viewBox="0 0 20 20"><path d="M16.5 3v14L6.5 10zM3 3h2.2v14H3z"/></svg>',
  next: '<svg viewBox="0 0 20 20"><path d="M3.5 3v14l10-7zM14.8 3H17v14h-2.2z"/></svg>',
  list: '<svg viewBox="0 0 20 20"><path d="M3 6h14v1.5H3zM3 12.5h14V14H3z"/></svg>',
  vol: '<svg viewBox="0 0 20 20"><path d="M2 7h3.5L10 3v14l-4.5-4H2z"/><path d="M12.5 7a4 4 0 0 1 0 6M14.8 4.5a7.6 7.6 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
};

export function createPlayer(el, tracks) {
  if (!tracks?.length) { el.hidden = true; document.body.classList.add('no-player'); return; }
  const saved = store.get('gf-player', {});
  let i = Math.min(saved.i || 0, tracks.length - 1), vol = saved.vol ?? 0.6, playing = false, loaded = -1, yt = null, seeking = false, fails = 0;
  const audio = new Audio(); audio.preload = 'metadata'; audio.volume = vol;

  el.innerHTML = `
    <button class="p-play" aria-label="재생">${I.play}</button>
    <div class="p-now"><b></b><span></span></div>
    <span class="p-clock">0:00</span>
    <button class="p-list" aria-label="노래 목록" aria-expanded="false" aria-controls="p-menu">${I.list}</button>
    <input class="p-seek" type="range" min="0" max="1000" value="0" aria-label="재생 위치">
    <div class="p-menu" id="p-menu" hidden><div class="p-more"><button class="p-prev" aria-label="이전 곡">${I.prev}</button><button class="p-next" aria-label="다음 곡">${I.next}</button><div class="p-time"><span>0:00</span></div>
      <label class="p-vol"><span class="i">${I.vol}</span><input type="range" min="0" max="100" value="${vol * 100}" aria-label="소리 크기"></label></div><ol></ol></div>
    <div class="p-tv" hidden inert aria-hidden="true"><div id="yt"></div></div>`;
  const seek = $('.p-seek', el), time = $('.p-time span', el), clock = $('.p-clock', el), play = $('.p-play', el), menu = $('.p-menu', el), tv = $('.p-tv', el), listBtn = $('.p-list', el);
  $('ol', menu).innerHTML = tracks.map((x, k) => `<li><button data-k="${k}"><b>${esc(x.title)}</b><span>${esc(x.artist || '')}</span></button></li>`).join('');
  const save = () => store.set('gf-player', { i, vol });
  const isYt = () => !!ytId(tracks[i].url);

  function draw() {
    const t = tracks[i];
    $('.p-now b', el).textContent = t.title; $('.p-now span', el).textContent = t.artist || '';
    play.innerHTML = playing ? I.pause : I.play; play.setAttribute('aria-label', playing ? '멈춤' : '재생');
    el.classList.toggle('on', playing);
    // 목록은 한 번만 만들고 지금 곡 표시만 옮긴다(재생 상태가 바뀔 때마다 새로 그리면 누르던 곡이 바뀌어 클릭이 먹히지 않는다)
    $$('[data-k]', menu).forEach((b) => { if (+b.dataset.k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist || '' });
  }
  function progress(cur, dur) {
    if (seeking) return;
    const p = dur ? cur / dur : 0;
    seek.value = p * 1000; el.style.setProperty('--p', p); clock.textContent = mmss(cur); time.textContent = mmss(cur) + (dur ? ' / ' + mmss(dur) : '');
    seek.setAttribute('aria-valuetext', mmss(cur));
  }
  let ytReady;
  const loadYt = () => (ytReady ??= new Promise((ok) => {
    window.onYouTubeIframeAPIReady = () => ok(window.YT);
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s);
  }));
  async function load(k) {
    i = (k + tracks.length) % tracks.length; loaded = i; save(); progress(0, 0);
    const id = ytId(tracks[i].url);
    audio.pause(); tv.hidden = !id; toggle(false);
    if (id) {
      const Y = await loadYt();
      if (yt) yt.loadVideoById(id);
      else await new Promise((ok) => {
        yt = new Y.Player('yt', { host: 'https://www.youtube-nocookie.com', videoId: id, playerVars: { playsinline: 1, rel: 0 },
          events: { onReady: () => { yt.setVolume(vol * 100); ok(); }, onStateChange: (e) => { if (!isYt()) return; if (e.data === 0) go(i + 1); else if (e.data === 1 || e.data === 2) { playing = e.data === 1; draw(); if (playing) disarm(); } }, onError: () => skip() } });
      });
    } else {
      yt?.stopVideo?.();
      const u = tracks[i].url || '';
      audio.src = u.startsWith('synth:') ? synth(u.slice(6)) : u;
    }
    draw();
  }
  async function start() {
    if (loaded !== i) await load(i);
    if (isYt()) { yt.playVideo(); return; }
    try { await audio.play(); } catch (e) { if (e.name === 'NotSupportedError') skip(); else { playing = false; draw(); } }
  }
  const stop = () => { if (isYt()) yt?.pauseVideo?.(); else audio.pause(); };
  async function go(k) { await load(k); await start(); }
  function skip() { // 못 트는 곡은 건너뛰되, 전부 안 되면 멈춘다
    playing = false; if (++fails >= tracks.length) { fails = 0; $('.p-now b', el).textContent = '지금 틀 수 없어요'; play.innerHTML = I.play; return; }
    go(i + 1);
  }
  audio.addEventListener('play', () => { playing = true; fails = 0; draw(); disarm(); });
  audio.addEventListener('pause', () => { if (!isYt()) { playing = false; draw(); } });
  audio.addEventListener('ended', () => go(i + 1));
  audio.addEventListener('timeupdate', () => { if (!isYt()) progress(audio.currentTime, audio.duration); });
  audio.addEventListener('loadedmetadata', () => { if (!isYt()) progress(audio.currentTime, audio.duration); });
  setInterval(() => { if (isYt() && playing && yt?.getCurrentTime) progress(yt.getCurrentTime(), yt.getDuration()); }, 500);

  play.onclick = () => (playing ? stop() : start());
  $('.p-prev', el).onclick = () => go(i - 1);
  $('.p-next', el).onclick = () => go(i + 1);
  seek.addEventListener('input', () => { seeking = true; el.style.setProperty('--p', seek.value / 1000); });
  seek.addEventListener('change', () => {
    seeking = false; const p = seek.value / 1000;
    if (isYt()) yt?.seekTo?.(p * yt.getDuration(), true);
    else if (Number.isFinite(audio.duration)) audio.currentTime = p * audio.duration;
    else { seek.value = 0; el.style.setProperty('--p', 0); }
  });
  $('.p-vol input', el).addEventListener('input', (e) => { vol = e.target.value / 100; audio.volume = vol; yt?.setVolume?.(vol * 100); e.target.style.setProperty('--v', vol); save(); document.dispatchEvent(new CustomEvent('gf-volume', { detail: vol })); });
  $('.p-vol input', el).style.setProperty('--v', vol);
  function toggle(on) { menu.hidden = !on; listBtn.setAttribute('aria-expanded', on); }
  listBtn.onclick = () => toggle(menu.hidden);
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { toggle(false); listBtn.focus(); go(+b.dataset.k); } });
  document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !e.target.closest('.p-menu,.p-list')) toggle(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { toggle(false); listBtn.focus(); } });
  if ('mediaSession' in navigator) { const m = navigator.mediaSession; m.setActionHandler('previoustrack', () => go(i - 1)); m.setActionHandler('nexttrack', () => go(i + 1)); }
  draw();
  // 들어오자마자 튼다. 브라우저가 소리를 막으면 처음 누르거나(손을 뗄 때) 키를 칠 때 튼다. 한 번 나오면 그만 듣는다
  // 재생 단추나 곡 목록을 누른 거면 그쪽이 알아서 한다
  arm(() => { if (!playing) start(); }); start();
}
const EV = ['pointerup', 'touchend', 'click', 'keydown'];
let wake = null;
function arm(fn) { wake = (e) => { if (!e.target.closest?.('.p-play,.p-menu,.p-seek')) fn(); }; EV.forEach((t) => document.addEventListener(t, wake, true)); }
function disarm() { if (wake) EV.forEach((t) => document.removeEventListener(t, wake, true)); wake = null; }
