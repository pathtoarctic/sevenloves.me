import { $, $$, esc, dots, store, safeUrl, renderPost } from './util.js';
import { plan, paintStreet, clamp } from './street.js';
import { portrait, FISH, setInk } from './fish.js';
import { createRain } from './rain.js';
import { Water } from './water.js';
import { createShot, SHOT_PAD } from './shot.js';
import { createPlayer } from './player.js';
import { createNotes, STAR } from './notes.js';
import { createSheet } from './sheet.js';
import { neighbours } from './neighbours.js';

// 금붕어와 물 점의 색: 밤에는 밝은 점으로(낮·밤은 assets/js/theme.js가 그리기 전에 정한다)
const COLORS = { day: { fish: '#0b0c0d', dot: '#5c6366' }, night: { fish: '#dcdfde', dot: '#6f777a' } };
const theme = () => (document.documentElement.dataset.theme === 'night' ? 'night' : 'day');
const STREET_NIGHT = '#e3e6e5'; // 밤의 건물과 전봇대: 하얗게
// 금붕어 무늬: 색은 하나이고, 밝은 자리는 점을 작게 찍어 나타낸다
const COATS = { ink: 0, cap: 1, spot: 2, back: 3 };
const view = $('#view'), street = $('#street');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const NAV = [['log', '로그', '網誌'], ['about', '소개', '關於'], ['gallery', '갤러리', '畫廊'], ['banner', '배너', '友站'], ['bottle', '방명록', '漂流瓶']];
let sheet, site, posts, water, shots = [], route = { name: 'home' }, G = {}, filter = { cat: '', q: '' };

/* ── 조각들 ───────────────────────────── */
const fish = (cls = '', coat = 'ink') => `<canvas class="chip ${cls}" data-coat="${coat}" width="${FISH.w * 3}" height="${FISH.h * 3}" aria-hidden="true"></canvas>`;
const mark = () => `<a class="mark" href="#/" aria-label="첫 화면">${fish()}</a>`;
// 화면에는 한자만 보이고, 화면 읽기에는 한국어로 들린다
const cn = (n) => { const d = '〇一二三四五六七八九'; return n < 10 ? d[n] : n < 20 ? '十' + (n % 10 ? d[n % 10] : '') : d[Math.floor(n / 10) % 10] + '十' + (n % 10 ? d[n % 10] : ''); };
const zh = (h) => { const n = NAV.find((x) => x[0] === h); return `<span lang="zh-Hant" aria-hidden="true">${n[2]}</span><span class="sr">${n[1]}</span>`; };
const rail = (cur) => `<header class="rail">${mark()}<nav aria-label="메뉴">${NAV.map(([h]) => `<a href="#/${h}" ${h === cur ? 'aria-current="page"' : ''}>${zh(h)}</a>`).join('')}${store.get('gf-owner', false) ? '<a href="write.html">글쓰기</a>' : ''}</nav></header>`;


/* 꾸밈 글자는 site.json의 words에 있다. 쓰는 글자만 골라 홍콩 글꼴을 받는다 */
const words = () => site.words || {};
// 홍콩 글꼴은 쉼표와 마침표를 칸 가운데에 찍는다. 그 두 글자만 왼쪽 아래에 찍는 글꼴에서 가져온다
const FACES = [['Noto Serif HK', 900], ['Noto Serif HK', 500], ['Noto Sans HK', 300], ['Noto Sans HK', 400], ['Noto Sans HK', 700], ['Noto Sans HK', 900], ['Noto Serif SC', 500, '，。、'], ['Noto Sans SC', 300, '，。、'], ['Noto Sans SC', 400, '，。、'], ['Noto Sans SC', 700, '，。、']];
function handFonts() {
  // 두 번째 병의 편지는 간체 중국어라 그 글자는 Noto Serif SC 하나로만 받는다(홍콩 글꼴 여섯 벌에 싣지 않는다)
  const W = words(), hans = W.bottle?.second, keep = hans ? { ...W, bottle: { ...W.bottle, second: undefined } } : W;
  const t = encodeURIComponent([...new Set(JSON.stringify(keep) + site.name + NAV.map((n) => n[2]).join('') + '（）(一二三四五六七八九十〇)百千零第日＊*，。？本舖街坊空位旺角通菜電燈柱·夜晝雨收藏')].filter((c) => !/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/.test(c)).join(''));
  const nm = encodeURIComponent([...new Set((site.about?.name || '') + 'Lucky Strike')].join(''));
  const s = document.createElement('link'); s.rel = 'stylesheet'; s.href = `https://fonts.googleapis.com/css2?family=Great+Vibes&text=${nm}&display=swap`; document.head.append(s);
  for (const [f, w, only] of FACES) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${f.replace(/ /g, '+')}:wght@${w}&text=${only ? encodeURIComponent(only) : t}&display=swap`; document.head.append(l); }
  if (hans) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500&text=${encodeURIComponent([...new Set(JSON.stringify(hans.lines.map((x) => x[0])) + '，。、：——‘’')].filter((c) => /[^\x00-\x7f]/.test(c)).join(''))}&display=swap`; document.head.append(l); }
}
// 흩어진 글자: 한 자씩 자리를 달리해 비스듬히 흘러내린다
const DRIFT = [[0, 0], [78, -5], [158, 12], [214, 3], [226, 46], [308, 70], [338, 100], [386, 104], [470, 118], [502, 143], [566, 178], [618, 170], [676, 204], [730, 198]];
const drift = (s) => [...(s || '')].slice(0, DRIFT.length).map((c, i) => `<i style="--x:${DRIFT[i][0]};--y:${DRIFT[i][1]};--i:${i}">${esc(c)}</i>`).join('');

/* 읽는 사람이 고르는 자간(글자 크기의 %)과 글씨 크기. 이 브라우저에 기억한다
   글씨 크기 기본은 PC 17, 휴대폰(900px 밑) 14. 휴대폰과 PC는 따로 기억한다 */
const LS = 'gf-ls', lsNow = () => Math.max(-6, Math.min(30, +store.get(LS, 0) || 0));
// 글씨 크기는 본문 통째로 키운다(zoom). 글쓰기에서 px로 정한 크기도 같은 비율로 따라 커진다
const FSS = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24], phone = matchMedia('(max-width: 899.98px)');
const fsKey = () => (phone.matches ? 'gf-fs-m' : 'gf-fs'), fsBase = () => (phone.matches ? 14 : 17);
const fsNow = () => { const v = +store.get(fsKey(), fsBase()); return FSS.includes(v) ? v : fsBase(); };
phone.addEventListener?.('change', () => spread()); // 창 폭이 바뀌어 휴대폰↔PC가 넘어가면 그쪽 크기로
const spacer = () => { const v = lsNow(), f = fsNow(); return `<span class="rd"><span class="ls" role="group" aria-label="자간"><span aria-hidden="true">자간</span><button type="button" data-ls="-2" aria-label="자간 좁히기">−</button><button type="button" data-ls="0" aria-label="자간 기본으로, 지금 ${v}">${v > 0 ? '+' + v : v}</button><button type="button" data-ls="2" aria-label="자간 넓히기">+</button></span><span class="ls fs" role="group" aria-label="글씨 크기"><span aria-hidden="true">크기</span><button type="button" data-fs="-1" aria-label="글씨 작게">−</button><button type="button" data-fs="0" aria-label="글씨 크기 기본으로, 지금 ${f}">${f}</button><button type="button" data-fs="1" aria-label="글씨 크게">+</button></span></span>`; };
function spread() {
  const v = lsNow(), f = fsNow(), h = $('#body');
  if (h) { h.style.setProperty('--ls', v ? v / 100 + 'em' : 'normal'); h.style.zoom = f === 17 ? '' : String(f / 17); } // 본문 글은 17px로 짜여 있다
  const b = $('.ls [data-ls="0"]'); if (b) { b.textContent = v > 0 ? '+' + v : v; b.setAttribute('aria-label', `자간 기본으로, 지금 ${v}`); }
  const s = $('.fs [data-fs="0"]'); if (s) { s.textContent = f; s.setAttribute('aria-label', `글씨 크기 기본으로, 지금 ${f}`); $('.fs [data-fs="-1"]').disabled = f === FSS[0]; $('.fs [data-fs="1"]').disabled = f === FSS.at(-1); }
}

/* ── 화면들 ───────────────────────────── */
const V = {
  home() {
    const w = words(), t = w.title || ['', ''];
    return `<section class="home"><h1 class="sr">${esc(site.name)}</h1>
      <div class="deco" aria-hidden="true" lang="zh-Hant-HK">
        <p class="big"><span class="worn">(<b>${esc(t[0])}</b>)</span><span class="slim">${esc(t[1])}</span><em>*</em></p>
        <p class="lead">${esc(w.lead)}</p><p class="drift">${drift(w.drift)}</p>
        <p class="para">${w.para ? `<b>金魚</b>${esc(w.para)}` : ''}</p></div>
      <canvas class="shot left" aria-hidden="true"></canvas><button class="see left" type="button" data-who="7" aria-haspopup="dialog" aria-label="7 프로필 열기"></button><canvas class="shot right" aria-hidden="true"></canvas><button class="see right" type="button" data-who="clover" aria-haspopup="dialog" aria-label="Clover 프로필 열기"></button>
      <button type="button" class="beacon" aria-haspopup="dialog" aria-label="Clover의 단말기 열기">${STAR('')}</button>
      <nav class="words" aria-label="메뉴">${NAV.map(([h, ko, zh], i) => `<a href="#/${h}"><span class="no" aria-hidden="true">(${'一二三四五六七八'[i]})</span><span class="zh" lang="zh-Hant" aria-hidden="true">${zh}</span><span class="sr">${ko}</span></a>`).join('')}</nav></section>`;
  },
  log() {
    const cats = [...new Set(posts.map((p) => p.category).filter(Boolean))];
    return `<section class="page log">${rail('log')}<div class="col"><h1 tabindex="-1" lang="zh-Hant">${zh('log')}</h1>
      <div class="tools"><div class="cats" role="group" aria-label="카테고리">${['', ...cats].map((c) => `<button type="button" data-cat="${esc(c)}" aria-pressed="${filter.cat === c}">${esc(c || '전체')}<span>${c ? posts.filter((p) => p.category === c).length : posts.length}</span></button>`).join('')}</div>
      <form class="find" role="search"><input type="search" id="q" placeholder="찾기" aria-label="로그 찾기" value="${esc(filter.q)}"></form></div><ol class="index" id="index" aria-live="polite"></ol></div></section>`;
  },
  post(slug) {
    const i = posts.findIndex((p) => p.slug === slug), p = posts[i];
    if (!p) return V.lost();
    const near = (q, t) => (q ? `<a href="#/log/${encodeURIComponent(q.slug)}"><span>${t}</span><b>${esc(q.title)}</b></a>` : '<span></span>');
    return `<section class="page post">${rail('log')}<article class="col"><header><h1 tabindex="-1">${esc(p.title)}</h1>
      <p class="meta"><time datetime="${p.date}">${dots(p.date)}</time>${p.category ? `<button type="button" data-goto-cat="${esc(p.category)}">${esc(p.category)}</button>` : ''}${(p.tags || []).map((t) => `<button type="button" data-tag="${esc(t)}">#${esc(t)}</button>`).join('')}${spacer()}</p></header>
      <div class="body" id="body"><p class="wait">불러오는 중</p></div>
      <nav class="near" aria-label="앞뒤 로그">${near(posts[i + 1], '이전')}${near(posts[i - 1], '다음')}</nav></article></section>`;
  },
  about() {
    // 소개: 이름 하나만 두고, 둘레는 포스터처럼 꾸민다(룩 백, 퍼펙트 블루 포스터). 꾸밈 글은 site.json의 words.poster
    const a = site.about || {}, w = words().poster || {}, zhT = (s) => esc(s || ''), pm = w.poem || {};
    const M = 'media/about/', idx = [...(w.index || '7♣')];
    const print = (f, no = '') => `<span class="print" data-raw="${M}${f}-raw.webp"><img src="${M}${f}.webp" alt="" draggable="false" decoding="async"><i class="lens" aria-hidden="true"></i>${no ? `<span class="mk">${no}</span>` : ''}</span>`;
    const ix = `<b class="ix" aria-hidden="true">${esc(idx[0] || '')}<i>${esc(idx[1] || '')}</i></b>`;
    const face = (f, who) => `<span class="face">${print(f)}${ix}${ix.replace('class="ix"', 'class="ix r"')}<em lang="zh-Hant-HK" aria-hidden="true">${zhT(who)}</em></span>`;
    const card = (cls, f7, fC, n) => `<button type="button" class="card ${cls}" aria-pressed="false" aria-label="${n}번째 카드 뒤집기 (7과 Clover)"><span class="in">${face(f7, w.faces?.[0])}${face(fC, w.faces?.[1]).replace('class="face"', 'class="face back"')}</span></button>`;
    const cr = w.credits, own = cr?.list || (site.tracks || []).filter((x) => /^media\//.test(x.url || '')).slice(0, 4).map((x) => [x.title, (x.artist || '').replace(/ x /g, ' × ')]);
    const cred = cr && own.length ? `<div class="cred" aria-hidden="true"><p class="ct" lang="zh-Hant-HK">${zhT(cr.title)}</p>${own.map(([k, v]) => `<p><b lang="zh-Hant-HK">${zhT(k)}</b><span lang="en">${zhT(v)}</span></p>`).join('')}</div>` : '';
    const nts = w.notes || [], fine = w.fine?.length ? `<div class="fine" lang="zh-Hant-HK" aria-hidden="true">${w.fine.map((l) => `<p>${zhT(l)}</p>`).join('')}</div>` : '';
    const note = (n, tail = '') => n ? `<div class="pt-note"><p class="nt"><b lang="zh-Hant-HK">${zhT(n.t)}</b><span lang="en" aria-hidden="true">${zhT(n.en || '')}</span></p><p class="nk" lang="ko">${zhT(n.ko)}</p>${n.hk ? `<p class="fill" lang="zh-Hant-HK" aria-hidden="true">${zhT(n.hk)}</p>` : ''}${tail}</div>` : tail;
    const d = together(a.since);
    const day = d ? `<div class="dday" data-since="${esc(a.since)}" role="img" aria-label="${d.label}"><p class="dd-top" aria-hidden="true"><span lang="zh-Hant-HK">${zhT(w.together)}</span><span>D+</span></p><p class="dd-n" aria-hidden="true"><b>${d.n}</b></p><p class="dd-bot" aria-hidden="true"><span>${zhT(w.since)} ${esc(String(a.since).replaceAll('-', '.'))}</span><span class="hz" lang="zh-Hant" data-nth="${zhT((w.nth || []).join('|'))}">${zhT(nth(d.n, w.nth))}</span></p></div>` : '';
    const poem = pm.verses ? `<div class="poem" lang="zh-Hant"><h2>${zhT(pm.title)}</h2><p class="from">${zhT(pm.from)}</p>${pm.verses.map((v, i) => `<div class="vs${i === pm.key ? ' key' : ''}">${v.map((l) => `<p>${zhT(l)}</p>`).join('')}</div>`).join('')}</div>` : '';
    return `<section class="page about">${rail('about')}<div class="col"><article class="poster">
      <div class="pt-head">
        <p class="pt-top" lang="zh-Hant-HK" aria-hidden="true"><span>${zhT(w.top?.[0])}</span><span lang="en">${zhT(w.credit)}</span><span>${zhT(w.top?.[1])}</span></p>
        <p class="pt-title" lang="zh-Hant-HK" aria-hidden="true">${[...(w.title || '')].map((c) => `<span>${esc(c)}</span>`).join('')}</p>
        <div class="pt-cols" lang="ko">${(w.cols || []).map((c) => `<div class="who"><p class="nm"><b lang="zh-Hant-HK">${zhT(c.k)}</b><span lang="en">${zhT(c.en)}</span></p><p>${zhT(c.t)}</p>${c.q ? `<p class="q">“${zhT(c.q)}”</p>` : ''}</div>`).join('')}</div>
      </div>
      <div class="pt-hero">${print('a7', '(一)')}${print('aC', '(二)')}</div>
      <h1 class="pt-name" tabindex="-1"><span>${esc(a.name || '소개')}</span></h1>
      <div class="pt-low">
        <div class="pt-story" lang="zh-Hant-HK" aria-hidden="true"><span class="pill">${zhT(w.pill)}</span>${(w.story || []).map((p) => `<p>${zhT(p)}</p>`).join('')}${w.fill ? `<p class="fill">${zhT(w.fill)}</p>` : ''}<p class="hint">${zhT(w.flip)}<span>↻</span></p></div>
        ${card('tall', 'b7', 'bC', 1)}
      </div>
      <div class="pt-row">${card('wide', 'c7', 'cC', 2)}${card('wide', 'd7', 'dC', 3)}</div>
      <div class="pt-foot"><div class="ft-a"><button type="button" class="jig" aria-pressed="false" aria-label="퍼즐 맞추기">${jigsaw(M + 'jig.webp')}</button>${note(nts[0])}<div class="pt-end">${day}<div class="logo" lang="zh-Hant-HK" aria-hidden="true">${ix}<span>${zhT(w.title)}</span>${ix.replace('class="ix"', 'class="ix r"')}</div></div></div>
      <div class="ft-b"><div class="pt-mid">${poem}${cred}</div>${note(nts[1], fine)}</div></div>
    </article></div></section>`;
  },
  banner() {
    const me = site.myBanner || {};
    // 그림 파일이 없으면 이 자리에서 그린다
    const pic = (cls) => (me.image ? `<img class="${cls}" src="${esc(me.image)}" alt="${esc(site.name)} 배너" width="200" height="40">` : `<canvas class="${cls} mybanner" width="${cls === 'bn-art' ? 1200 : 400}" height="${cls === 'bn-art' ? 240 : 80}" role="img" aria-label="${esc(site.name)} 배너"></canvas>`);
    const n = site.banners.length;
    return `<section class="page banner">${rail('banner')}<div class="col"><h1 tabindex="-1" lang="zh-Hant">${zh('banner')}</h1>
      <section class="bn" aria-labelledby="bn-me"><div class="bn-h"><h2 id="bn-me"><span class="bn-k" lang="zh-Hant" aria-hidden="true">本舖</span><span class="sr">내 배너</span></h2><span class="bn-m">200 × 40</span></div>
        <div class="bn-big">${pic('bn-art')}</div></section>
      <section class="bn" aria-labelledby="bn-fr"><div class="bn-h"><h2 id="bn-fr"><span class="bn-k" lang="zh-Hant" aria-hidden="true">街坊</span><span class="sr">걸어 둔 배너</span></h2><span class="bn-m">${n}</span></div>
        ${n ? `<ol class="links">${site.banners.map((b, i) => `<li><p class="bn-cap"><span class="bn-no" lang="zh-Hant" aria-hidden="true">(${cn(i + 1)})</span>${b.title ? `<span class="bn-nm">${esc(b.title)}</span>` : ''}</p><a href="${esc(safeUrl(b.url))}" target="_blank" rel="noopener noreferrer"${b.title && b.image ? '' : ` aria-label="${esc(b.title || b.url)}"`}>${b.image ? `<img src="${esc(b.image)}" alt="${esc(b.title)}">` : `<span>${esc(b.title)}</span>`}</a></li>`).join('')}</ol>` : `<ol class="links empty" aria-hidden="true">${[1, 2, 3].map((i) => `<li><span class="bn-no" lang="zh-Hant">(${cn(i)})</span><span class="bn-slot" lang="zh-Hant">空位</span></li>`).join('')}</ol><p class="none">아직 걸어 둔 배너가 없어요.</p>`}</section></div></section>`;
  },
  // 畫廊: 그림 목록(site.json gallery). 줄마다 같은 높이(--r = 가로/세로), 누르면 크게(assets/js/gallery.js)
  gallery() {
    const g = gallery();
    return `<section class="page gallery">${rail('gallery')}<div class="col"><h1 tabindex="-1" lang="zh-Hant">${zh('gallery')}</h1>
      <section class="bn" aria-labelledby="gl-all"><div class="bn-h"><h2 id="gl-all"><span class="bn-k" lang="zh-Hant" aria-hidden="true">收藏</span><span class="sr">그림</span></h2><span class="bn-m">${g.length}</span></div>
        ${g.length ? `<ul class="gal">${g.map((x, i) => `<li${x.w && x.h ? ` style="--r:${(x.w / x.h).toFixed(4)}"` : ''}><button type="button" data-gal="${i}" aria-label="${esc(x.title || (x.caption || '').split('\n')[0].slice(0, 40) || `${i + 1}번 그림`)} 크게 보기"><img src="${esc(x.image)}" alt="" draggable="false" loading="lazy" decoding="async"${x.w && x.h ? ` width="${+x.w}" height="${+x.h}"` : ''}></button></li>`).join('')}</ul>
        <dialog class="gv" aria-label="그림 크게 보기"><figure class="gv-f"><img alt="" draggable="false"><figcaption class="gv-t" hidden></figcaption></figure><button type="button" class="gv-x" aria-label="닫기" autofocus><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>${g.length > 1 ? `<button type="button" class="gv-p" aria-label="이전 그림"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg></button><button type="button" class="gv-n" aria-label="다음 그림"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg></button>` : ''}<p class="gv-c" aria-live="polite"></p></dialog>` : '<p class="none">아직 걸어 둔 그림이 없어요.</p>'}</section></div></section>`;
  },
  bottle() {
    const w = words().bottle || {};
    return `<section class="page bottle">${rail('bottle')}<div class="col"><h1 tabindex="-1" lang="zh-Hant">${zh('bottle')}</h1>
      <section class="bn" aria-labelledby="bt-sea"><div class="bn-h"><h2 id="bt-sea"><span class="bn-k" lang="zh-Hant-HK">${esc(w.drift || '')}</span></h2><span class="bn-m sea-n">0</span></div>
        <div class="sea"><canvas aria-hidden="true"></canvas><div class="sea-b" role="group" aria-label="떠 있는 병"></div><p class="sea-note" hidden></p></div></section>
      <section class="bn" aria-labelledby="bt-wr"><div class="bn-h"><h2 id="bt-wr"><span class="bn-k" lang="zh-Hant-HK" aria-hidden="true">${esc(w.write || '')}</span><span class="sr">병에 넣을 편지</span></h2><span class="bn-m lt-left">0 / 600</span></div>
        <form id="letter" class="letter" novalidate>
          <label>이름<input type="text" name="name" maxlength="20" autocomplete="off" required></label>
          <label>편지<textarea name="body" maxlength="600" rows="6" required></textarea></label>
          <div class="lt-row"><label class="seal"><input type="checkbox" name="secret"><span><b lang="zh-Hant-HK" aria-hidden="true">${esc(w.seal || '')}</b><span class="sr">봉인하기</span><small>주인만 열어 볼 수 있어요</small></span></label><button type="submit" class="lt-go" aria-label="병에 넣어 던지기"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 11 11 3M4.5 3H11v6.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button></div>
          <p class="lt-msg" role="status" aria-live="polite"></p></form></section>
      <dialog class="found" aria-labelledby="fd-n"><form method="dialog" class="fd-x"><button class="lt-go" aria-label="닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></form><p class="fd-k" lang="zh-Hant-HK" aria-hidden="true">${esc(w.found || '')}</p><h2 class="fd-n" id="fd-n"></h2><p class="fd-d"></p><div class="fd-b"></div></dialog>
    </div></section>`;
  },
  lost: () => `<section class="page lost">${rail('')}<div class="col"><h1 tabindex="-1">없는 글이에요</h1><p>지워졌거나 주소가 바뀌었어요.</p><a class="more" href="#/log">로그 목록으로</a></div></section>`,
};

function drawIndex() {
  const el = $('#index'); if (!el) return;
  const q = filter.q.trim().toLowerCase();
  const list = posts.filter((p) => (!filter.cat || p.category === filter.cat) && (!q || [p.title, p.category, ...(p.tags || [])].join(' ').toLowerCase().includes(q)));
  $$('.cats button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === filter.cat));
  el.innerHTML = list.length ? list.map((p, i) => `<li><a href="#/log/${encodeURIComponent(p.slug)}"><time datetime="${p.date}">${dots(p.date)}</time><b>${esc(p.title)}</b><span>${esc(p.category || '')}</span>${fish('', ['ink', 'cap', 'back', 'ink', 'spot'][i % 5])}</a></li>`).join('')
    : `<li class="none">${posts.length ? `‘${esc(filter.q || filter.cat)}’에 맞는 글이 없어요.` : '아직 올린 글이 없어요.'}</li>`;
  paintChips();
}

/* ── 자리 잡기 ─────────────────────────── */
function measure() {
  const W = document.documentElement.clientWidth, H = innerHeight, wide = W >= 900, home = route.name === 'home';
  const tall = clamp(W / H, 0.4, 2); // 세로 화면일수록 건물을 좁게 세운다
  const o = { noLeft: true, noLamp: true, pole: home ? 'home' : 'page', wide, kr: wide ? clamp(tall * 0.78, 0.85, 1.4) : clamp(tall * 0.96, 0.42, 0.8) };
  if (!home) o.shift = Math.round(H * 0.15);
  const P = plan(W, H, o), k = wide ? clamp(Math.min(W / 1440, H / 900), 0.62, 1.7) : clamp(Math.min(W / 390, H / 844), 0.7, 1.8);
  G = { W, H, wide, home, P, k, edge: P.edge };
  const s = document.documentElement.style; s.setProperty('--H', H + 'px'); s.setProperty('--k', k.toFixed(4)); s.setProperty('--sr', (W - Math.min(...[0, 0.05, 0.1, 0.2, 0.3].map((y) => P.edge(H * y)))).toFixed(1) + 'px');
}
let drawn = '';
function drawStreet() {
  const show = G.home || G.wide; document.body.classList.toggle('plain', !show);
  const key = [G.W, G.H, G.home, show, theme()].join(); if (drawn === key) return; drawn = key;
  if (show) paintStreet(street, G.P, window.devicePixelRatio || 1, theme() === 'night' ? STREET_NIGHT : null);
}

/* 사진 두 장: 왼쪽 위와 오른쪽 아래 */
function hangShots() {
  shots.forEach((s) => s.stop()); shots = [];
  if (!G.home || !site.shots) { $$('.see').forEach((e) => e.remove()); return; }
  const cell = Math.round((G.wide ? 36 : 24) * G.k), cols = G.wide ? 16 : 12, w = words().tiles || {}, still = calm.matches;
  const base = { cell, cols, rows: 6, still };
  const list = G.wide ? [
    { src: site.shots.left, focus: [0.5, 0.2], seed: 4, keep: [5, 1, 8, 3], loose: [0, 0, 1, 1], calm: [3, 14], tiles: [[3, 7, w.left?.[0]], [4, 1, w.left?.[1]], [1, 12, w.left?.[2]]] },
    { src: site.shots.right, focus: [0.5, 0.5], seed: 9, keep: [6, 2, 11, 4], loose: [1, 1, 0, 0], tiles: [[1, 1, w.right?.[0]], [4, 8, w.right?.[1]], [3, 2, w.right?.[2]]] },
  ] : [
    { src: site.shots.left, focus: [0.45, 0.2], zoom: 1.2, seed: 4, keep: [3, 1, 6, 3], loose: [0, 0, 1, 1], calm: [0, 12], tiles: [[3, 5, w.left?.[0]], [5, 0, w.left?.[1]], [1, 8, w.left?.[2]]] },
    { src: site.shots.right, focus: [0.62, 0.55], zoom: 1.2, seed: 9, keep: [3, 1, 9, 4], loose: [0, 1, 0, 0], tiles: [[0, 1, w.right?.[0]], [4, 6, w.right?.[1]], [5, 1, w.right?.[2]]] },
  ];
  $$('.shot').forEach((c, i) => { const o = { ...base, ...list[i] }; o.tiles = o.tiles.filter((t) => t[2]); c.style.width = (o.cols + SHOT_PAD * 2) * cell + 'px'; c.style.height = (o.rows + SHOT_PAD * 2) * cell + 'px'; c.style.margin = `-${SHOT_PAD * cell}px`; shots.push(createShot(c, o));
    Object.assign($$('.see')[i].style, { width: o.cols * cell + 'px', height: o.rows * cell + 'px' }); });
}

/* 선택 영역: ax, ay는 몸 가운데에서 잰 자리, w, h는 크기(모두 몸길이 비율) */
const pick = (n, mosaic, few) => { const l = words().labels || []; return [
  { ax: 0.2, ay: -0.02, w: 0.62, h: 0.62, label: l[0], grip: true },
  { ax: -0.3, ay: 0.1, w: 0.42, h: 0.46, label: l[1], low: true, mosaic },
  { ax: 0.38, ay: 0.24, w: 0.34, h: 0.34, label: few ? '' : l[2], low: true },
].slice(0, n); };
function stockWater() {
  const { W, H, wide, home, k } = G, room = { x0: 0, y0: 14, x1: G.edge(H * 0.3) - 8, y1: H - 14 };
  if (!home) room.x0 = ($('.col')?.getBoundingClientRect().right || 0) + 26;
  const show = home || (wide && route.name !== 'post' && room.x1 - room.x0 > 190);
  water.visible = show; document.body.classList.toggle('dry', !show);
  if (!show) { water.setFish([]); return; }
  water.resize(W, H); water.edge = G.edge; water.zone = room;
  if (!home) water.setFish([{ size: Math.min(190, (room.x1 - room.x0) * 0.72), x: (room.x0 + room.x1) / 2, y: H * 0.42, dir: -1, seed: 8, home: { y0: H * 0.2, y1: H * 0.7 }, boxes: pick(2), coat: COATS.cap }]);
  else if (wide) {
    // 두 사진 사이의 빈 하늘
    Object.assign(room, { x0: 646 * k, y0: 60 * k, x1: G.edge(H * 0.25) - 6, y1: H - 308 * k }); const w = room.x1 - room.x0, h = room.y1 - room.y0;
    water.setFish([
      { size: 306 * k, x: room.x0 + w * 0.48, y: room.y0 + h * 0.36, dir: -1, seed: 3, boxes: pick(3, true), coat: COATS.ink },
      { size: 184 * k, x: room.x0 + w * 0.66, y: room.y0 + h * 0.82, dir: 1, seed: 8, boxes: pick(2), coat: COATS.cap },
      { size: 112 * k, x: room.x0 + w * 0.2, y: room.y0 + h * 0.84, dir: -1, seed: 5, boxes: pick(1).map((b) => ({ ...b, label: '', grip: false })), coat: COATS.back },
    ]);
  } else {
    const a = Math.max($('.big').getBoundingClientRect().bottom, $('.lead').getBoundingClientRect().bottom) + 14, b = H - (66 + 144 * k); Object.assign(room, { x0: -14 * k, x1: G.edge(H * 0.6) + 6 * k, y0: a, y1: Math.max(a + 66, b - 4) }); const h = room.y1 - room.y0;
    const size = clamp(h * 1.05, 92, 196 * k);
    water.setFish([{ size, x: W * 0.44, y: a + h * 0.45, dir: -1, seed: 3, boxes: pick(3, true, size < 165), coat: COATS.ink }, ...(h > 190 ? [{ size: 78 * k, x: W * 0.7, y: a + h * 0.86, dir: 1, seed: 8, boxes: pick(1).map((x) => ({ ...x, label: '', grip: false })), coat: COATS.cap }] : [])]);
  }
  water.raining = !calm.matches;
  calm.matches ? water.still() : water.kick();
}

const veil = () => { if (water.visible && !water.running) water.render(); };

/* ── 금붕어 조각 ───────────────────────── */
function paintChip(c, f) {
  const d = Math.min(devicePixelRatio || 1, 2), w = Math.round((c.clientWidth || 74) * d), h = Math.round((w * FISH.h) / FISH.w); if (c.width !== w) { c.width = w; c.height = h; }
  const x = c.getContext('2d'); x.clearRect(0, 0, w, h); portrait(x, f, { x: w / 2, y: h * 0.49, size: w * 0.93, coat: COATS[c.dataset.coat], dpr: d });
}
/* ── 낮·밤 ─────────────────────────────── */
// 보는 사람이 고르면 이 브라우저가 기억한다. 고른 적이 없으면 기기 설정이 바뀔 때 따라간다
function setTheme(t, save) {
  if (save) store.set('gf-theme', t);
  const night = t === 'night'; document.documentElement.dataset.theme = t;
  $('meta[name="theme-color"]')?.setAttribute('content', night ? '#1b1e20' : '#dfe1e1');
  $('.daynight')?.setAttribute('aria-label', night ? '낮으로 바꾸기' : '밤으로 바꾸기');
  setInk(COLORS[t].fish); water?.setColors(COLORS[t], night); veil(); paintChips(); drawStreet();
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', (e) => { if (!store.get('gf-theme', '')) setTheme(e.matches ? 'night' : 'day', false); });

function paintChips() { $$('.chip').forEach((c, i) => paintChip(c, (c.f = (i * 7) % 20))); }
setInterval(() => { if (document.hidden || calm.matches) return; $$('a:hover .chip,a:focus-visible .chip,.chip.big').forEach((c) => paintChip(c, (c.f = ((c.f || 0) + 0.5) % 20))); }, 50);
// 내 배너 그림은 배너 화면에서만 불러온다(assets/js/banner.js)
const drawBanner = (c) => import('./banner.js').then((m) => m.drawBanner(c, { name: site.name, photo: (site.myBanner || {}).photo }));
function paintMyBanner() { $$('canvas.mybanner').forEach((c) => drawBanner(c)); }

const gallery = () => (Array.isArray(site.gallery) ? site.gallery : []).filter((x) => x && x.image);

/* ── 이동 ─────────────────────────────── */
function parse() {
  const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
  if (!a) return { name: 'home' };
  if (a === 'log' && b) return { name: 'post', slug: decodeURIComponent(b) };
  return ['log', 'about', 'gallery', 'banner', 'bottle'].includes(a) ? { name: a } : { name: 'lost' };
}
async function render(moved) {
  G.unBottle?.(); G.unBottle = null;
  document.body.dataset.view = route.name;
  measure(); drawStreet();
  view.innerHTML = V[route.name](route.slug);
  if (route.name === 'log') drawIndex(); else paintChips();
  hangShots(); stockWater(); veil();
  if (route.name === 'banner') paintMyBanner();
  if (route.name === 'gallery') { const host = view.firstElementChild; import('./gallery.js').then((m) => { if (host.isConnected) m.mountGallery(host, gallery()); }); }
  if (route.name === 'bottle') { const host = view.firstElementChild; import('./bottle.js').then((m) => { if (host.isConnected) G.unBottle = m.mountBottle(host, site.guestbook || {}, words().bottle || {}); }); }
  if (route.name === 'about') { fitName(); fillStory(); dday(); }
  const h = $('h1', view), p = posts.find((x) => x.slug === route.slug);
  document.title = route.name === 'home' ? `${site.name} ${site.nameKo || ''}`.trim() : `${p?.title || h.textContent} | ${site.name}`;
  if (moved) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
  if (route.name === 'post' && p) {
    const slug = p.slug, host = $('#body');
    try {
      const r = await fetch(`content/posts/${encodeURIComponent(slug)}.html`, { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      const html = await r.text();
      if (route.slug === slug && host.isConnected) { host.innerHTML = ''; renderPost(host, html, p.mode); spread(); }
    } catch { if (host.isConnected) host.innerHTML = '<p class="wait">글을 불러오지 못했어요. 새로고침해 주세요.</p>'; }
  }
}

/* 함께한 날: 시작일(site.json의 about.since)을 1일로 세고, 자정이 지나면 저절로 하루 늘어난다 */
function together(since) {
  const [y, m, d] = String(since || '').split('-').map(Number); if (!y || !m || !d) return null;
  const now = new Date(), n = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, m - 1, d)) / 864e5) + 1;
  return n >= 1 ? { n, label: `함께한 지 ${n}일째, ${y}년 ${m}월 ${d}일부터` } : { n: 'D-' + (1 - n), label: `${y}년 ${m}월 ${d}일까지 ${1 - n}일 남음` };
}
/* 퍼즐(퍼펙트 블루 포스터): 사진 한 장을 3×3 조각으로 자르고 몇 조각은 빠져나와 있다. 대거나 누르면 제자리로 들어간다 */
const JIG_T = [[0, 0], [.37, 0], [.43, 0, .43, .07, .4, .11], [.35, .18, .4, .27, .5, .27], [.6, .27, .65, .18, .6, .11], [.57, .07, .57, 0, .63, 0], [1, 0]];
const LOOSE = { 2: [34, -26, 13], 4: [5, -4, 3], 6: [-30, 30, -12], 7: [8, 22, 6] }; // 조각 번호: 옮긴 x, y(100 = 한 칸), 기울기
function jigsaw(src, n = 3, seed = 9) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const S = 100, H = [], V = [];
  for (let j = 0; j <= n; j++) { H[j] = []; V[j] = []; for (let i = 0; i <= n; i++) { H[j][i] = rnd() < .5 ? 1 : -1; V[j][i] = rnd() < .5 ? 1 : -1; } }
  // A→B 한 변의 점들(A 빼고 B까지). s: 혹이 튀어나오는 쪽(0이면 곧은 변)
  const edge = (ax, ay, bx, by, s) => {
    if (!s) return [[bx, by]];
    const dx = bx - ax, dy = by - ay, nx = -dy * s, ny = dx * s, P = (u, v) => [ax + u * dx + v * nx, ay + u * dy + v * ny], out = [];
    let p = [0, 0];
    for (const t of JIG_T.slice(1)) {
      if (t.length === 2) { out.push(P(...t)); p = t; continue; }
      for (let k = 1; k <= 6; k++) { const q = k / 6, a = (1 - q) ** 3, b = 3 * (1 - q) ** 2 * q, c = 3 * (1 - q) * q * q, d = q ** 3; out.push(P(a * p[0] + b * t[0] + c * t[2] + d * t[4], a * p[1] + b * t[1] + c * t[3] + d * t[5])); }
      p = [t[4], t[5]];
    }
    return out;
  };
  const back = (ax, ay, bx, by, s) => [[ax, ay], ...edge(ax, ay, bx, by, s)].reverse().slice(1);
  const f = (v) => +v.toFixed(1), W = n * S, id = 'jg' + seed;
  let defs = '', body = '';
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i * S, y = j * S, k = j * n + i;
    const pts = [[x, y], ...edge(x, y, x + S, y, j ? H[j][i] : 0), ...edge(x + S, y, x + S, y + S, i < n - 1 ? V[j][i + 1] : 0),
      ...back(x, y + S, x + S, y + S, j < n - 1 ? H[j + 1][i] : 0), ...back(x, y, x, y + S, i ? V[j][i] : 0)];
    const d = 'M' + pts.map((q) => f(q[0]) + ' ' + f(q[1])).join('L') + 'Z', l = LOOSE[k];
    defs += `<clipPath id="${id}-${k}"><path d="${d}"/></clipPath>`;
    body += `<g class="pc${l ? ' loose' : ''}"${l ? ` style="--tx:${l[0]}px;--ty:${l[1]}px;--rt:${l[2]}deg"` : ''}><path class="ol" d="${d}"/><image href="${src}" width="${W}" height="${W}" clip-path="url(#${id}-${k})"/><path class="cut" d="${d}"/></g>`;
  }
  return `<svg viewBox="-30 -30 ${W + 60} ${W + 60}" aria-hidden="true" focusable="false"><defs>${defs}</defs>${body}</svg>`;
}
// 한자 셈: 123 → 一百二十三
const HZ = '〇一二三四五六七八九', HU = ['', '十', '百', '千'];
function hanzi(n) {
  const s = String(n); if (!/^\d{1,4}$/.test(s) || n < 1) return s;
  let o = '', zero = false;
  [...s].forEach((c, i) => { const v = +c, p = s.length - 1 - i; if (!v) { zero = true; return; } if (zero && o) o += '零'; zero = false; o += (v === 1 && p === 1 && i === 0 ? '' : HZ[v]) + HU[p]; });
  return o;
}
const nth = (n, w) => typeof n === 'number' ? `${w?.[0] || ''}${hanzi(n)}${w?.[1] || ''}` : '';
let ddT = 0;
function dday() {
  clearTimeout(ddT); const el = $('.poster .dday'); if (!el) return;
  const t = together(el.dataset.since); if (!t) return;
  el.querySelector('b').textContent = t.n; el.setAttribute('aria-label', t.label);
  const hz = el.querySelector('.hz'); if (hz) hz.textContent = nth(t.n, hz.dataset.nth.split('|'));
  const now = new Date(); ddT = setTimeout(dday, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2) - now);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) dday(); });
/* 소개 포스터: 카드를 누르면 뒤집혀 다른 사람이 보이고, 마우스를 사진에 대면 조준경 안에서만 회색 원본이 크게 보인다 */
const LENS = 58, ZOOM = 1.9;
function fitName() {
  const h = $('.pt-name span'); if (!h) return;
  h.style.fontSize = ''; const room = h.parentNode.clientWidth;
  if (h.scrollWidth > room) h.style.fontSize = Math.max(18, parseFloat(getComputedStyle(h).fontSize) * room / h.scrollWidth * 0.98) + 'px';
}
function fillStory() {
  const fs = [...document.querySelectorAll('.poster .fill')]; fs.forEach((f) => { f.style.flex = ''; });
  fs.filter((f) => getComputedStyle(f).flexGrow === '1').map((f) => [f, parseFloat(getComputedStyle(f).lineHeight), f.getBoundingClientRect().height])
    .forEach(([f, lh, h]) => {
      const src = (f.dataset.src ||= f.textContent); f.textContent = src;
      for (let n = 0; n < 8 && f.scrollHeight < h + lh; n++) f.textContent += src;
      f.style.flex = `0 0 ${Math.max(0, Math.floor(h / lh - 0.02)) * lh}px`;
    });
}
document.fonts?.addEventListener?.('loadingdone', () => fillStory());
function aim(e) {
  const p = e.target.closest?.('.poster .print');
  $$('.print.aim').forEach((x) => { if (x !== p) x.classList.remove('aim'); });
  if (!p || e.pointerType !== 'mouse' || p.closest('.card.turning')) return;
  const L = p.querySelector('.lens'), r = p.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (!L.style.backgroundImage) L.style.backgroundImage = `url("${p.dataset.raw}")`;
  L.style.left = x + 'px'; L.style.top = y + 'px';
  L.style.backgroundSize = `${r.width * ZOOM}px ${r.height * ZOOM}px`;
  L.style.backgroundPosition = `${LENS - x * ZOOM}px ${LENS - y * ZOOM}px`;
  p.classList.add('aim');
}
function flip(card) {
  const on = card.getAttribute('aria-pressed') !== 'true';
  card.setAttribute('aria-pressed', on); card.classList.add('turning'); $$('.print.aim', card).forEach((x) => x.classList.remove('aim'));
  clearTimeout(card._t); card._t = setTimeout(() => card.classList.remove('turning'), calm.matches ? 0 : 720);
}
document.addEventListener('pointermove', aim, { passive: true });
document.addEventListener('pointerleave', () => $$('.print.aim').forEach((x) => x.classList.remove('aim')));

/* ── 듣기 ─────────────────────────────── */
// 그림 지키기: 그림 위에서는 오른쪽 단추 메뉴(그림 저장)와 끌어 옮기기를 막는다. 글 본문(그림자 DOM) 속 그림, 크게 보기 창, 첫 화면 그림(캔버스)까지.
// 바탕의 물·거리·비 캔버스는 빼서 빈 곳의 오른쪽 메뉴는 그대로 둔다.
// 배너 화면의 그림(내 배너, 걸어 둔 배너)과 링크가 걸린 그림은 그대로 둬서 저장할 수 있다. 화면을 찍는 것까지 막을 수는 없다
const onPic = (e) => { const t = e.composedPath?.()[0] || e.target; return t instanceof Element && !t.closest('a[href], .page.banner') && !!t.closest('img, .gv, .gal, canvas:not(#water, #street, #rain)'); };
document.addEventListener('contextmenu', (e) => { if (onPic(e)) e.preventDefault(); });
document.addEventListener('dragstart', (e) => { if (onPic(e)) e.preventDefault(); });

document.addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest('.daynight')) { setTheme(theme() === 'night' ? 'day' : 'night', true); return; }
  const see = t.closest('.see'); if (see) { sheet.open(see.dataset.who); return; }
  if (t.closest('.beacon')) { notes.terminal(); return; }
  const cd = t.closest('.poster .card'); if (cd) { flip(cd); return; }
  const jg = t.closest('.poster .jig'); if (jg) { jg.setAttribute('aria-pressed', jg.getAttribute('aria-pressed') !== 'true'); return; }
  const ls = t.closest('[data-ls]'); if (ls) { const k = +ls.dataset.ls; store.set(LS, k ? Math.max(-6, Math.min(30, lsNow() + k)) : 0); spread(); return; }
  const fz = t.closest('[data-fs]'); if (fz) { const k = +fz.dataset.fs, i = FSS.indexOf(fsNow()); store.set(fsKey(), k ? FSS[Math.max(0, Math.min(FSS.length - 1, i + k))] : fsBase()); spread(); return; }
  const cat = t.closest('[data-cat]'); if (cat) { filter.cat = cat.dataset.cat; drawIndex(); return; }
  const gc = t.closest('[data-goto-cat]'); if (gc) { filter = { cat: gc.dataset.gotoCat, q: '' }; location.hash = '#/log'; return; }
  const tg = t.closest('[data-tag]'); if (tg) { filter = { cat: '', q: tg.dataset.tag }; location.hash = '#/log'; return; }
  // 물을 누르면 밥이 떨어지고 파문이 인다
  if (!water?.visible || t.closest('a,button,input,label,.player,.notes,.col')) return;
  if (e.clientX < G.edge(e.clientY) || t.closest('.shot')) water.feed(e.clientX, e.clientY);
});
addEventListener('pointermove', (e) => {
  if (!water?.visible || e.pointerType === 'touch') return;
  const p = water.pointer || { x: e.clientX, y: e.clientY, fast: 0 }, d = Math.hypot(e.clientX - p.x, e.clientY - p.y);
  water.pointer = { x: e.clientX, y: e.clientY, fast: Math.min(1, p.fast + d / 260) };
  if (G.home) shots.forEach((s) => s.touch(e.clientX, e.clientY));
}, { passive: true });
document.addEventListener('input', (e) => { if (e.target.id === 'q') { filter.q = e.target.value; drawIndex(); } });
document.addEventListener('submit', (e) => { if (e.target.matches('.find')) e.preventDefault(); });
for (const ev of ['pointerover', 'focusin']) document.addEventListener(ev, (e) => { const s = e.target.closest?.('.see'); if (s) sheet.warm(s.dataset.who); }, { passive: true });
addEventListener('hashchange', () => { sheet.close(); if (!/^#\/|^$/.test(location.hash)) return; route = parse(); render(true); });
$('.skip').addEventListener('click', (e) => { e.preventDefault(); view.focus(); });
calm.addEventListener('change', () => { hangShots(); stockWater(); });
let rz = 0, lastW = 0;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => {
  if (innerWidth < 900 && innerWidth === lastW && Math.abs(innerHeight - G.H) < 130) return; // 휴대폰 주소창이 접힐 때
  lastW = innerWidth; const q = document.activeElement?.id === 'q'; render(false).then(() => q && $('#q')?.focus());
}, 160); });

/* ── 시작 ─────────────────────────────── */
const load = (u) => fetch(u, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
try {
  [site, posts] = await Promise.all([load('content/site.json'), load('content/posts.json')]);
} catch {
  view.innerHTML = `<section class="page lost"><div class="col"><h1>홈을 열지 못했어요</h1><p>${location.protocol === 'file:' ? '파일을 직접 열면 내용을 읽을 수 없어요. README의 ‘내 컴퓨터에서 미리 보기’대로 열어 주세요.' : '인터넷 연결을 확인하고 새로고침해 주세요.'}</p></div></section>`;
  throw new Error('content');
}
posts.sort((a, b) => (b.date + b.slug).localeCompare(a.date + a.slug));
handFonts();
setInk(COLORS[theme()].fish);
water = new Water($('#water'), $('#fish'), $('#rain'), COLORS[theme()]); water.night = theme() === 'night';
$('.daynight').setAttribute('aria-label', theme() === 'night' ? '낮으로 바꾸기' : '밤으로 바꾸기');
createPlayer($('#player'), site.tracks);
createRain($('.rain'));
sheet = createSheet({ 7: { src: 'content/profile-7.html', label: '7 프로필' }, clover: { src: 'content/profile-clover.html', label: 'Clover 프로필' } });
const notes = createNotes($('#notes'));
neighbours('lucky', site).then((l) => { if (l === site.banners) return; site.banners = l; if (route.name === 'banner') render(false); });
route = parse(); lastW = innerWidth;
await render(false);
const dress = () => { paintMyBanner(); fitName(); fillStory(); shots.forEach((s) => s.draw()); veil(); };
document.fonts?.ready.then(dress);
Promise.all(FACES.map(([f, w, only]) => document.fonts?.load(`${w} 20px "${f}"`, only || '落雨金魚'))).then(dress, () => {});
document.fonts?.addEventListener?.('loadingdone', dress);
window.__home = { water, notes, shots: () => shots, G: () => G, drawBanner };
