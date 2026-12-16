// 첫 화면 사진을 누르면 뜨는 프로필 창. 사진마다 내용 파일이 따로 있다
const FAIL = '<p class="sheet-err">프로필을 불러오지 못했어요. 새로고침한 뒤 다시 눌러 주세요.</p>';

export function createSheet(who) {
  const box = document.createElement('dialog'), x = document.createElement('button'), body = document.createElement('div');
  box.className = 'sheet';
  x.className = 'sheet-x'; x.type = 'button'; x.setAttribute('aria-label', '닫기');
  x.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1l10 10M11 1 1 11"/></svg>';
  body.className = 'sheet-body'; box.append(x, body); document.body.append(box);

  const wait = {}, warmed = {}; let shown = null, downOut = false;
  const load = (k) => (wait[k] ||= fetch(who[k].src, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(who[k].src); return r.text(); }).catch((e) => { delete wait[k]; throw e; }));
  // 마우스를 올리면 미리 읽어 두어서, 누르자마자 그림까지 뜨게 한다
  const warm = (k) => { if (!who[k]) return; load(k).then((t) => { if (warmed[k]) return; warmed[k] = true; for (const [u] of t.matchAll(/(?:https:\/\/|media\/)[^"'&\s)]+\.(?:png|jpe?g|webp|gif)/g)) new Image().src = u; }, () => {}); };
  const close = () => { if (box.open) box.close(); };
  const open = async (k) => {
    if (box.open || !who[k]) return;
    // 미리 읽어 두었든 아니든, 다른 사람의 것이 들어 있으면 바꿔 넣는다. 못 읽었으면 다음에 다시 읽는다
    if (shown !== k) { const t = await load(k).catch(() => null); body.innerHTML = t ?? FAIL; shown = t == null ? null : k; }
    box.setAttribute('aria-label', who[k].label); box.dataset.who = k;
    box.showModal(); box.scrollTop = 0;
  };
  x.addEventListener('click', close);
  // 창 바깥(어두운 곳)을 누르면 닫힌다. 글을 고르다 바깥에서 손을 떼는 것은 빼고
  box.addEventListener('pointerdown', (e) => { downOut = e.target === box; });
  box.addEventListener('click', (e) => { if (e.target === box && downOut) close(); });
  return { open, close, warm };
}
