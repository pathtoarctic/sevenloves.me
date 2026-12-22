// 畫廊: 그림은 줄마다 같은 높이로 늘어놓고(자르지 않는다), 누르면 어두운 바탕에 크게 본다.
// 목록에서는 흑백, 크게 볼 때만 제 색. ←/→ 키, 옆으로 밀기, 양옆 단추로 넘기고 Esc나 바깥을 누르면 닫는다.
// 그림 목록은 content/site.json의 gallery([{ image, title, caption, w, h }]). title은 화면 읽기에만 쓰고 화면에는 내지 않는다.
// caption(설명)을 적은 그림은 크게 볼 때 그림 아래에 나온다. 설명만큼 그림 높이를 줄여 둘 다 한 화면에 들어간다.
import { $ } from './util.js';

export function mountGallery(host, list) {
  const dlg = $('.gv', host); if (!dlg || !list.length) return;
  const img = $('.gv img', host), cnt = $('.gv-c', host), cap = $('.gv-t', host);
  let at = 0, from = null, swiped = false, sx = null;

  // 크기가 적혀 있지 않은 그림은 불러온 뒤에 비율을 맞춘다
  host.querySelectorAll('.gal img').forEach((im) => {
    const li = im.closest('li'); if (li.style.getPropertyValue('--r')) return;
    const fix = () => { if (im.naturalWidth) li.style.setProperty('--r', (im.naturalWidth / im.naturalHeight).toFixed(4)); };
    if (im.complete) fix(); else im.addEventListener('load', fix, { once: true });
  });

  function show(i) {
    at = (i + list.length) % list.length; const g = list[at];
    img.src = g.image; img.alt = g.title || ''; cnt.textContent = `${at + 1} / ${list.length}`;
    const c = String(g.caption || '').trim(); cap.textContent = c; cap.hidden = !c; fit();
    for (const k of [at - 1, at + 1]) new Image().src = list[(k + list.length) % list.length].image; // 옆 그림은 미리 받아 둔다
  }
  // 설명은 스크롤 없이 한 번에 다 보이게 펼치고, 그 높이만큼 그림이 비켜 준다(창 크기나 글꼴이 바뀌어도).
  // 화면의 반을 넘을 만큼 길면 글씨를 조금씩 줄이고, 그래도 넘칠 때만 설명 안에서 내려 읽는다
  function fit() {
    cap.style.fontSize = '';
    if (!cap.hidden) for (const s of [13, 12.5, 12]) { if (cap.scrollHeight <= cap.clientHeight + 1) break; cap.style.fontSize = s + 'px'; }
    dlg.style.setProperty('--cap', cap.hidden ? '0px' : cap.offsetHeight + 16 + 'px');
  }
  addEventListener('resize', () => { if (dlg.open) fit(); });
  new ResizeObserver(() => { if (dlg.open) fit(); }).observe(cap);
  host.addEventListener('click', (e) => {
    const t = e.target.closest('[data-gal]');
    if (t) { from = t; dlg.showModal(); show(+t.dataset.gal); return; }
    if (!dlg.open) return;
    if (swiped) { swiped = false; return; } // 밀어 넘긴 끝에 따라오는 누름은 닫기로 치지 않는다
    if (e.target.closest('.gv-p')) show(at - 1);
    else if (e.target.closest('.gv-n')) show(at + 1);
    else if (e.target.closest('.gv-x') || e.target === dlg) dlg.close();
  });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
  });
  dlg.addEventListener('pointerdown', (e) => { sx = e.isPrimary && !e.target.closest('button') ? [e.clientX, e.clientY] : null; });
  dlg.addEventListener('pointerup', (e) => {
    if (!sx) return; const dx = e.clientX - sx[0], dy = e.clientY - sx[1]; sx = null;
    if (list.length > 1 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; show(at + (dx < 0 ? 1 : -1)); setTimeout(() => { swiped = false; }, 400); }
  });
  dlg.addEventListener('close', () => { img.removeAttribute('src'); if (from?.isConnected) from.focus(); });
}
