// Clover의 단말기. 첫 화면 오른쪽 위 건물 위의 하얀 십자(메시지 창·PC 알림의 십자도)를 누르면 열린다.
// 진짜 기기처럼: 위에 상태 표시줄(시각·암호·신호·배터리), 가운데 앱 화면, 아래 뒤로·홈·잠금 단추. 처음 열면 잠겨 있고 십자를 길게 눌러 푼다.
// 홈 화면: 다음 배·추적 위험 위젯, 앱 여섯(訊息, 船期, 密碼, 定位, 收件箱, 金鑰), 아래 快訊. 앱은 누른 자리에서 커지며 열린다.
// 글은 영어와 광둥어, 그 아래 작은 한국어 번역(<t-ko>). 페리 시간표 줄의 출발·도착지는 번역하지 않는다. 시계는 이 휴대폰의 '지금'(메시지의 가장 늦은 말)에서 시작해 실제 시간만큼 흐르고, 페리의 다음 배도 이 시계로 센다.
// PC에서는 위 테두리를 잡고 끌어 옮긴다. 휴대폰에서는 화면을 다 덮는다.
import { $, $$, esc } from './util.js';
import { chatView, STAR, day } from './notes.js';

const FERRY = 'content/ferry.txt';
// 위치: 평소엔 가짜 위치만 보이고, 단추를 누르고 있는 동안만 진짜 위치가 보인다(그동안 추적 위험이 오른다)
const REAL = ['旺角 · 金魚街', 'MONG KOK · GOLDFISH ST', '몽콕 · 금붕어 거리'];
const SPOOF = [['澳門 · 氹仔', 'TAIPA · MACAU', '마카오 · 타이파'], ['澳門 · 路環', 'COLOANE · MACAU', '마카오 · 콜로안'], ['香港 · 長洲', 'CHEUNG CHAU · HK', '홍콩 · 청차우'], ['珠海 · 橫琴', 'HENGQIN · ZHUHAI', '주하이 · 헝친']];
const FLASH = [
  ['Night sailings run from 00:30 · 夜航 00:30 照常開出', '야간 배 00:30부터 정상 운항'],
  ['Session key rotates every 10 min · 金鑰每十分鐘更新一次', '세션 키는 10분마다 교체'],
  ['Unknown device scan blocked ×2 · 已截住陌生裝置掃描兩次', '모르는 기기의 스캔 2회 차단'],
];
const INBOX = [
  ['SYS 系統 · 시스템', 'Session key rotated · 金鑰已更新', 'Old drafts burned on rotation. Nothing left on the device. · 舊草稿已隨金鑰一齊銷毀，機入面冇留低任何嘢。', '세션 키 교체됨', '키를 바꾸면서 옛 초안도 함께 지웠음. 기기에 남은 것 없음.'],
  ['PIER 碼頭 · 부두', 'Berth 3 closed after 22:00 · 三號泊位暫停', 'Sheung Wan berth 3 closes after 22:00. Night sailings board at berth 1. · 上環三號泊位 22:00 後暫停，夜航改喺一號泊位上船。', '3번 선석 22:00 이후 운영 중단', '성완 3번 선석은 22:00 이후 닫힘. 야간 배는 1번 선석에서 승선.'],
  ['???', 'Missed call ×2 · 未接來電兩次', 'Number withheld. Both calls under 4 seconds. Trace bounced. · 隱藏號碼，兩次都唔夠四秒，追蹤已經彈走。', '부재중 전화 2통', '발신 번호 숨김. 두 통 모두 4초 미만. 추적은 튕겨 냄.'],
  ['VAULT 保險箱 · 금고', '4 files sealed · 四個檔案已上鎖', 'Five wrong PINs wipes the vault. · 錯五次密碼，保險箱會全部清除。', '파일 4개 잠금', 'PIN을 다섯 번 틀리면 금고가 통째로 지워짐.'],
];
// 한국어 번역 한 줄. 지명은 아래 표로 옮긴다
const KO = (s) => (s ? `<t-ko>${s}</t-ko>` : '');
const KOP = { 香港: '홍콩', 澳門: '마카오', 上環: '성완', 尖沙咀: '침사추이', 外港: '마카오 외항', 氹仔: '타이파' };
const ko = (s) => String(s).replace(/香港|澳門|上環|尖沙咀|外港|氹仔/g, (m) => KOP[m]);
const KWEEK = ['일', '월', '화', '수', '목', '금', '토'];
const kdur = (m) => (m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간 ${m % 60}분`);
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  msgs: I('<path d="M4 5h16v11H10l-6 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
  ferry: I('<path d="M4 14h16l-2.5 4h-11z"/><path d="M7 14v-4h10v4M10 10V7h4v3"/><path d="M2.5 21c2 0 2-1 4.4-1s2.4 1 4.6 1 2.2-1 4.6-1 2.4 1 4.4 1"/>'),
  cipher: I('<path d="M5.5 10.5h13v9h-13z"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14v2"/>'),
  trace: I('<circle cx="12" cy="12" r="5.5"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>'),
  inbox: I('<path d="M3.5 13 6 5h12l2.5 8v6h-17z"/><path d="M3.5 13H8l1 2.5h6L16 13h4.5"/>'),
  keys: I('<circle cx="8" cy="12" r="3.8"/><path d="M11.8 12H21M18 12v3M20.5 12v2"/>'),
};
const BACK = I('<path d="M15 5l-7 7 7 7"/>');
const HOME = I('<circle cx="12" cy="12" r="6.5"/>');
const LOCKI = I('<path d="M6.5 11h11v8.5h-11z"/><path d="M9 11V8.5a3 3 0 0 1 6 0V11"/>');
const APPS = [['msgs', 'MESSAGES', '訊息', '메시지'], ['ferry', 'FERRY', '船期', '배 시간표'], ['cipher', 'CIPHER', '密碼', '암호'], ['trace', 'LOCATION', '定位', '위치'], ['inbox', 'INBOX', '收件箱', '수신함'], ['keys', 'KEYS', '金鑰', '보안 키']];
const pad = (n) => String(n).padStart(2, '0');
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const svc = (m) => (((m - 420) % 1440) + 1440) % 1440; // 운항일은 07:00에 시작해 다음 날 06:59에 끝난다
const dur = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);
const phone = () => innerWidth < 900;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const buzz = (ms) => { if (matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(ms); };

export function readFerry(text) {
  const dirs = []; let d = null, legend = '';
  for (const raw of String(text).split(/\r?\n/)) {
    const l = raw.trim(); if (!l || l.startsWith('#')) continue;
    const p = l.split('|').map((s) => s.trim());
    if (p[0] === 'legend') legend = p.slice(1).filter(Boolean).join(' · ');
    else if (p[0] === 'dir') { d = { name: p[1] || '', short: p[2] || '', rows: [] }; dirs.push(d); } else if (d && /^\d{1,2}:\d{2}$/.test(p[0])) d.rows.push({ t: p[0].padStart(5, '0'), from: p[1] || '', to: p[2] || '', note: p[3] || '' });
  }
  for (const x of dirs) x.rows.sort((a, b) => svc(toMin(a.t)) - svc(toMin(b.t)));
  return { dirs: dirs.filter((x) => x.rows.length), legend };
}

// 글 잠그기: 열쇠 글자로 만든 수열과 섞은 뒤, 헷갈리는 글자(I O 0 1)를 뺀 32진 문자로 적는다. 놀이용이고 진짜 보안은 아니다
const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true });
const B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function stream(key, n) {
  let h = 2166136261; for (const c of enc.encode(key)) h = Math.imul(h ^ c, 16777619);
  h = h || 1; const s = new Uint8Array(n);
  for (let i = 0; i < n; i++) { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; s[i] = h & 255; }
  return s;
}
export function seal(text, key) {
  const b = enc.encode(text), s = stream(key, b.length); let bits = 0, v = 0, out = '';
  for (let i = 0; i < b.length; i++) { v = ((v << 8) | (b[i] ^ s[i])) & 4095; bits += 8; while (bits >= 5) { out += B32[(v >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits) out += B32[(v << (5 - bits)) & 31];
  return out.match(/.{1,4}/g)?.join(' ') || '';
}
export function unseal(code, key) {
  const c = String(code).toUpperCase().replace(/\s+/g, ''), out = []; let bits = 0, v = 0;
  for (const ch of c) { const x = B32.indexOf(ch); if (x < 0) return null; v = ((v << 5) | x) & 4095; bits += 5; if (bits >= 8) { out.push((v >>> (bits - 8)) & 255); bits -= 8; } }
  if (!out.length) return null;
  const s = stream(key, out.length);
  try { return dec.decode(Uint8Array.from(out, (b, i) => b ^ s[i])); } catch { return null; }
}
const hex = (n) => { let h = (Math.imul(n | 0, 2654435761) ^ 0x9e3779b9) >>> 0 || 1; const g = []; for (let i = 0; i < 4; i++) { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; g.push(((h >>> 0) & 0xffff).toString(16).toUpperCase().padStart(4, '0')); } return g.join(' '); };
const hash = (s) => { let h = 2166136261; for (const c of enc.encode(s)) h = Math.imul(h ^ c, 16777619); return h >>> 0; };

// 글자가 잠깐 뒤섞였다가 제자리를 찾는다(풀기·바꾸기의 손맛)
function scramble(el, final, ms = 480) {
  cancelAnimationFrame(el._s); clearTimeout(el._t); const t0 = performance.now(), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789#%&';
  el._t = setTimeout(() => { cancelAnimationFrame(el._s); el.textContent = final; }, ms + 40);
  const step = () => {
    const p = (performance.now() - t0) / ms;
    if (p >= 1 || calm.matches) { clearTimeout(el._t); el.textContent = final; return; }
    el.textContent = [...final].map((c, i) => (/[\s·→]/.test(c) || i / final.length < p * 1.1 - 0.1 ? c : A[(Math.random() * A.length) | 0])).join('');
    el._s = requestAnimationFrame(step);
  };
  step();
}

export function createTerminal(el, S, onClose) {
  let dirs = [], legend = '', dirAt = 0, timer = 0, risk = 18, reveal = false, mode = 'seal', base = null, lastMin = -1, flashAt = 0, placed = false, back = null;
  let cur = 'home', locked = true, pending = null, spoof = 0, keyShift = 0, slotWas = null, held = 0, holdT = 0, doneT = 0, toastT = 0;
  const bat = { v: 72, at: 0 }, remind = new Set(), told = new Set(), seen = new Set();
  const appBar = (id, en, zh, kr, sub = '') => `<header class="t-ab"><button type="button" class="t-ab-back" data-nav="back" aria-label="뒤로">${BACK}</button><span><b>${en}</b><small>${zh} · ${kr}${sub ? ` · ${sub}` : ''}</small></span><i class="t-ab-ic">${ICON[id]}</i></header>`;
  el.insertAdjacentHTML('beforeend', `<div class="term" role="dialog" aria-label="Clover의 단말기" tabindex="-1" hidden>
  <div class="t-case">
    <div class="t-strip"><i class="t-led"></i><span>CL-08</span><i class="t-ear" aria-hidden="true"></i><b>SEC III</b><button type="button" class="t-x" aria-label="단말기 닫기"><i></i></button></div>
    <div class="t-screen">
      <div class="t-status"><time class="t-time"></time><span class="t-icons"><span class="t-e2e">${LOCKI}E2E</span><span class="t-sig" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="t-bat" aria-hidden="true"><i></i></span><b class="t-batn"></b></span></div>
      <div class="t-apps">
        <section class="t-app t-home" data-app="home">
          <p class="t-hi"><b>CLOVER</b><small></small><t-ko></t-ko></p>
          <div class="t-wids">
            <button type="button" class="t-w" data-open="ferry"><small>NEXT FERRY 下一班船<t-ko>다음 배</t-ko></small><b class="t-wf-t">--:--</b><span class="t-wf-r"></span><em class="t-wf-l"></em></button>
            <button type="button" class="t-w" data-open="trace"><small>TRACE 追蹤風險<t-ko>추적 위험</t-ko></small><b class="t-wt-n">--</b><span class="t-wt-l"></span><i class="t-meter"><u></u></i></button>
          </div>
          <div class="t-grid">${APPS.map(([id, en, zh, kr]) => `<button type="button" class="t-tile" data-open="${id}"><i>${ICON[id]}</i><b>${en}</b><small>${zh}</small><t-ko>${kr}</t-ko><em class="t-tb" hidden></em></button>`).join('')}</div>
          <p class="t-flash"><b>FLASH 快訊 · 속보</b><span></span><t-ko></t-ko></p>
        </section>
        <section class="t-app t-msgs" data-app="msgs" hidden><div class="t-chat"></div></section>
        <section class="t-app" data-app="ferry" hidden>${appBar('ferry', 'FERRY', '船期', '배 시간표', 'HK ⇄ MACAU')}
          <div class="t-pad"><div class="t-seg t-dirs" role="group" aria-label="방향"></div>
            <div class="t-nextc"><small>NEXT 下一班 · 다음 배</small><b class="t-nc-t">--:--</b><span class="t-nc-r"></span><em class="t-nc-cd">--:--:--</em><i class="t-nc-s"></i></div>
            <p class="t-tip">Tap a sailing to set a reminder · 撳一班船設提醒<t-ko>배를 누르면 출항 알림이 걸려요</t-ko></p>
            <ol class="t-rows"></ol><p class="t-legend"></p></div></section>
        <section class="t-app" data-app="cipher" hidden>${appBar('cipher', 'CIPHER', '密碼', '암호', '加密 / 解密')}
          <div class="t-pad t-cipher"><div class="t-seg t-modes" role="group" aria-label="암호 방향"><button type="button" data-mode="seal" aria-pressed="true">ENCRYPT<small>加密</small><t-ko>잠그기</t-ko></button><button type="button" data-mode="open" aria-pressed="false">DECRYPT<small>解密</small><t-ko>풀기</t-ko></button></div>
            <label class="t-field"><span>KEY 密匙 · 키</span><input class="t-keyin" value="clover" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
            <label class="t-field"><span class="t-inlab">TEXT 原文 · 원문</span><textarea class="t-text" rows="4" spellcheck="false" placeholder="Type here · 喺度打字 · 여기에 입력"></textarea></label>
            <output class="t-out" aria-live="polite">—</output>
            <div class="t-row2"><button type="button" class="t-btn t-copy">COPY 複製<t-ko>복사</t-ko></button><button type="button" class="t-btn t-clear">CLEAR 清除<t-ko>지우기</t-ko></button></div></div></section>
        <section class="t-app" data-app="trace" hidden>${appBar('trace', 'LOCATION', '定位', '위치', 'SPOOF 偽裝 · 위장')}
          <div class="t-pad"><div class="t-loc"><small class="t-loc-k"></small><b class="t-where"></b><span class="t-where-en"></span><t-ko class="t-where-ko"></t-ko><span class="t-real"></span></div>
            <button type="button" class="t-hold" aria-pressed="false"><i></i><span>HOLD TO REVEAL · 按住顯示真位置<t-ko>누르는 동안만 진짜 위치 표시</t-ko></span></button>
            <div class="t-risk"><small>TRACE 追蹤風險 · 추적 위험</small><p><b class="t-num"></b><em class="t-lvl"></em></p><i class="t-meter"><u></u></i></div>
            <p class="t-h">ROUTE THROUGH 偽裝去邊 · 위장 위치</p><div class="t-spoof" role="group" aria-label="가짜 위치">${SPOOF.map(([zh, en, kr], k) => `<button type="button" data-spoof="${k}" aria-pressed="${k === 0}"><b>${zh}</b><small>${en}</small><t-ko>${kr}</t-ko></button>`).join('')}</div>
            <p class="t-h">PING LOG 追蹤紀錄 · 추적 기록</p><ol class="t-ping"></ol></div></section>
        <section class="t-app" data-app="inbox" hidden>${appBar('inbox', 'INBOX', '收件箱', '수신함')}
          <ul class="t-pad t-inbox">${INBOX.map(([f, t, d, kt, kd], k) => `<li><button type="button" data-mail="${k}" aria-expanded="false"><i class="t-dot"></i><b>${esc(f)}</b><span>${esc(t)}${KO(kt)}</span><p hidden>${esc(d)}${KO(kd)}</p></button></li>`).join('')}</ul></section>
        <section class="t-app" data-app="keys" hidden>${appBar('keys', 'KEYS', '金鑰', '보안 키', 'E2E')}
          <div class="t-pad"><div class="t-keyc"><small>SESSION KEY 會話金鑰 · 세션 키</small><code class="t-kc"></code><span class="t-kr"></span><button type="button" class="t-btn t-rot">ROTATE NOW 即刻更新<t-ko>지금 교체</t-ko></button></div>
            <p class="t-h">CONTACTS 聯絡人 · FINGERPRINT 指紋 · 연락처 지문</p><ul class="t-fps"></ul></div></section>
      </div>
      <nav class="t-nav" aria-label="단말기 단추"><button type="button" data-nav="back" aria-label="뒤로">${BACK}</button><button type="button" data-nav="home" aria-label="홈">${HOME}</button><button type="button" data-nav="lock" aria-label="잠그기">${LOCKI}</button></nav>
      <p class="t-toast" role="status" hidden></p>
      <div class="t-lock" hidden><small class="t-lk-k">CL-08 · LOCKED 已鎖 · 잠김</small>
        <button type="button" class="t-lk-star" aria-label="길게 눌러 잠금 풀기">${STAR('')}</button>
        <i class="t-lk-bar"><u></u></i><p class="t-lk-hint">HOLD TO UNLOCK · 長按解鎖<t-ko>길게 눌러 잠금 해제</t-ko></p><p class="t-lk-note" hidden></p></div>
      <i class="t-scan" aria-hidden="true"></i>
    </div>
    <div class="t-chin" aria-hidden="true"><i></i></div>
  </div></div>`);
  const term = $('.term', el), strip = $('.t-strip', term), lock = $('.t-lock', term), area = $('.t-apps', term), toastEl = $('.t-toast', term);
  const q = (s) => $(s, term);
  const chat = chatView(q('.t-chat'), S);

  // 시계: 이 휴대폰의 '지금'에서 시작해 흐른다
  function start() {
    const c = S.clock(), k = day(c.day) || c.day;
    if (k && c.time) { const [h, m] = c.time.split(':').map(Number); base = { ms: Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8), h, m), at: performance.now() }; } else {
      const n = new Date(Date.now() + 8 * 3600e3); base = { ms: Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), n.getUTCHours(), n.getUTCMinutes()), at: performance.now() };
    }
    bat.at = performance.now();
  }
  const now = () => new Date(base.ms + (performance.now() - base.at));
  const nowMin = () => { const d = now(); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const hm = (m) => { const x = ((m % 1440) + 1440) % 1440; return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };

  function toast(t, k = '') {
    toastEl.innerHTML = esc(t) + KO(esc(k)); toastEl.hidden = false; toastEl.classList.remove('go'); void toastEl.offsetWidth; toastEl.classList.add('go');
    clearTimeout(toastT); toastT = setTimeout(() => { toastEl.hidden = true; }, 2600);
  }

  // 앱 바꾸기. from(누른 타일)이 있으면 그 자리에서 커지며 열린다
  function show(id, from) {
    const next = q(`.t-app[data-app="${id}"]`); if (!next) return;
    $$('.t-app', term).forEach((a) => { a.hidden = a !== next; a.classList.remove('t-zoom', 't-back'); });
    if (from) { const a = area.getBoundingClientRect(), r = from.getBoundingClientRect(); next.style.setProperty('--ox', `${r.left + r.width / 2 - a.left}px`); next.style.setProperty('--oy', `${r.top + r.height / 2 - a.top}px`); } else { next.style.removeProperty('--ox'); next.style.removeProperty('--oy'); }
    void next.offsetWidth; next.classList.add(id === 'home' ? 't-back' : 't-zoom');
    cur = id; next.scrollTop = 0;
    if (id === 'ferry') ferry(true);
    if (id === 'keys') keys();
    if (id === 'trace') { where(); pings(); }
    if (id === 'msgs' && chat.at() < 0) chat.list();
  }
  function goBack() {
    if (!lock.hidden) return;
    if (cur === 'msgs' && chat.at() >= 0) chat.list();
    else if (cur !== 'home') show('home');
  }

  function ferry(scroll) {
    const d = dirs[dirAt], list = q('.t-rows');
    q('.t-dirs').innerHTML = dirs.map((x, k) => `<button type="button" data-dir="${k}" aria-pressed="${k === dirAt}">${esc(x.name)}<small>${esc(x.short)}</small>${KO(esc(ko(x.name)))}</button>`).join('');
    q('.t-legend').textContent = legend;
    if (!d) { list.innerHTML = `<li class="t-none">Timetable unavailable · 暫時冇船期${KO('시간표를 불러오지 못함')}</li>`; return; }
    const n = svc(nowMin()); let next = d.rows.findIndex((r) => svc(toMin(r.t)) >= n); const wrap = next < 0; if (wrap) next = 0;
    const left = (r) => (svc(toMin(r.t)) - n + 1440) % 1440;
    list.innerHTML = d.rows.map((r, k) => {
      const gone = !wrap && k < next, on = remind.has(`${dirAt}|${r.t}`), st = k === next ? (left(r) <= 15 ? 'BOARDING 登船中 탑승 중' : 'NEXT 下一班 다음') : gone ? 'GONE 已開 출발' : '';
      return `<li class="${k === next ? 'is-next' : gone ? 'is-gone' : ''}"><button type="button" data-row="${k}" aria-pressed="${on}"${gone ? ' disabled' : ''}><time>${r.t}</time><span>${esc(r.from)} → ${esc(r.to)}</span><em>${[st, r.note].filter(Boolean).map(esc).join(' · ')}</em><i class="t-bell">${on ? 'REMIND 提我 알림' : ''}</i></button></li>`;
    }).join('');
    // 떠난 배는 위로 접어 두고, 다음 배가 목록 맨 위에 오게
    if (scroll) { const row = $('.is-next', list); list.scrollTop = row ? row.offsetTop : 0; }
  }
  // 다음 배(홈 위젯과 페리 앱 위 카드). 초까지 센다
  function nextSailing() {
    const d = dirs[dirAt]; if (!d) return null;
    const t = now(), m = t.getUTCHours() * 60 + t.getUTCMinutes(), n = svc(m), s = n * 60 + t.getUTCSeconds();
    const r = d.rows.find((x) => svc(toMin(x.t)) * 60 >= s) || d.rows[0];
    return { r, left: (svc(toMin(r.t)) * 60 - s + 86400) % 86400 };
  }

  function where() {
    const [a, b, c] = reveal ? REAL : SPOOF[spoof];
    q('.t-where').textContent = a; q('.t-where-en').textContent = b; q('.t-where-ko').textContent = c;
    q('.t-loc-k').textContent = reveal ? 'REAL 真位置 · EXPOSED 暴露中 · 노출 중' : 'BROADCAST 對外顯示 · SPOOFED 偽裝中 · 위장 중';
    q('.t-real').textContent = reveal ? '' : 'REAL 真位置 진짜 위치 ████████';
    q('.t-loc').classList.toggle('is-real', reveal);
    q('.t-hold').setAttribute('aria-pressed', reveal);
  }
  function pings() {
    const m = nowMin();
    q('.t-ping').innerHTML = [[7, 'PING · UNKNOWN 未知 · 미확인 신호', 'BLOCKED 已截住 · 차단'], [23, 'CELL SCAN 基站掃描 · 기지국 스캔', `SPOOF HELD 偽裝有效 · 위장 유지 · ${SPOOF[spoof][1]}`], [58, 'HANDSHAKE 握手 · 연결 확인', 'OK · E2E']].map(([ago, a, b]) => `<li><time>${hm(m - ago)}</time><b>${a}</b><span>${esc(b)}</span></li>`).join('');
  }
  function keys(spin) {
    const slot = Math.floor(now().getTime() / 600e3) + keyShift;
    if (spin) scramble(q('.t-kc'), hex(slot), 700); else q('.t-kc').textContent = hex(slot);
    q('.t-fps').innerHTML = S.rooms().map((r) => `<li><b>${esc(r.name)}</b><code>${hex(hash(r.name)).split(' ').slice(0, 3).join(' ')}</code><span>✓ VERIFIED 已核實${KO('확인됨')}</span></li>`).join('') || `<li><span>No contacts · 冇聯絡人${KO('연락처 없음')}</span></li>`;
  }

  function tick() {
    const d = now(), m = d.getUTCHours() * 60 + d.getUTCMinutes();
    q('.t-time').textContent = hm(m);
    q('.t-hi small').textContent = `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)} 星期${WEEK[d.getUTCDay()]} · SECURE NET 加密網絡`;
    q('.t-hi t-ko').textContent = `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${KWEEK[d.getUTCDay()]}요일 · 암호망 연결됨`;
    // 배터리: 3분마다 1씩 준다
    const b = Math.max(9, bat.v - Math.floor((performance.now() - bat.at) / 180e3)); q('.t-batn').textContent = b; q('.t-bat').style.setProperty('--b', b / 100);
    // 추적 위험: 평소엔 낮게 출렁이고, 진짜 위치를 보는 동안 오른다
    const goal = reveal ? 88 : 16 + 5 * Math.sin(performance.now() / 7000);
    risk += (goal - risk) * (reveal ? 0.2 : 0.07);
    const r = Math.round(risk), lvl = r < 30 ? 'LOW 低 낮음' : r < 55 ? 'WATCH 留意 주의' : r < 80 ? 'HIGH 高 높음' : 'BURN 即棄 폐기';
    for (const s of ['.t-num', '.t-wt-n']) q(s).textContent = r;
    for (const s of ['.t-lvl', '.t-wt-l']) q(s).textContent = lvl;
    $$('.t-meter', term).forEach((x) => x.style.setProperty('--r', r));
    term.dataset.risk = r >= 55 ? 'hi' : 'lo';
    // 다음 배
    const nx = nextSailing();
    if (nx) {
      const { r: row, left } = nx;
      q('.t-wf-t').textContent = row.t; q('.t-wf-r').textContent = `${row.from} → ${row.to}`; q('.t-wf-l').textContent = `in ${dur(Math.ceil(left / 60))} · ${kdur(Math.ceil(left / 60))} 뒤`;
      q('.t-nc-t').textContent = row.t; const route = `${row.from} → ${row.to}`; if (q('.t-nc-r').dataset.r !== route) { q('.t-nc-r').dataset.r = route; q('.t-nc-r').innerHTML = esc(route) + KO(esc(ko(route))); }
      q('.t-nc-cd').textContent = `${pad(Math.floor(left / 3600))}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
      q('.t-nc-s').textContent = left <= 900 ? 'BOARDING 登船中 · 탑승 중' : 'ON TIME 準時 · 정시'; q('.t-nextc').classList.toggle('is-board', left <= 900);
    }
    // 알림을 걸어 둔 배가 10분 안으로 들어오면 화면 위에 알린다
    for (const k of remind) {
      const [di, t] = k.split('|'), left = (svc(toMin(t)) - svc(m) + 1440) % 1440;
      if (left <= 10 && !told.has(k)) { told.add(k); const r0 = dirs[+di]?.rows.find((x) => x.t === t); toast(`FERRY ${t}${r0 ? ` ${r0.from} → ${r0.to}` : ''} · in ${left} min 仲有 ${left} 分鐘`, `${left}분 뒤 출항`); buzz([20, 60, 20]); }
    }
    // 열쇠: 10분마다 바뀐다
    const slot = Math.floor(d.getTime() / 600e3), rest = Math.ceil((600e3 - (d.getTime() % 600e3)) / 1000);
    q('.t-kr').textContent = `ROTATES IN 下次更新 · 교체까지 ${pad(Math.floor(rest / 60))}:${pad(rest % 60)}`;
    if (slot !== slotWas) { if (slotWas != null) { keyShift = 0; if (cur === 'keys') keys(true); } slotWas = slot; }
    if (m !== lastMin) { lastMin = m; if (cur === 'ferry') ferry(false); if (cur === 'trace') pings(); }
    if (performance.now() - flashAt > 6000) { flashAt = performance.now(); const f = q('.t-flash span'); f.dataset.i = (+(f.dataset.i ?? -1) + 1) % FLASH.length; scramble(f, FLASH[f.dataset.i][0], 600); q('.t-flash t-ko').textContent = FLASH[f.dataset.i][1]; }
    // 안 읽은 수: 앱 타일과 잠금 화면
    const un = [...S.unread.values()].reduce((a, v) => a + v, 0);
    badge('msgs', un); badge('inbox', INBOX.length - seen.size);
    const note = q('.t-lk-note'); note.hidden = !un; note.innerHTML = un ? `MESSAGES 訊息 · ${un} NEW · 內容已隱藏${KO(`새 메시지 ${un}개 · 내용 숨김`)}` : '';
  }
  function badge(id, n) { const b = q(`.t-tile[data-open="${id}"] .t-tb`); b.hidden = !n; b.textContent = n; }

  const hold = (on) => { if (reveal === on) return; reveal = on; where(); tick(); if (on) buzz(12); };

  // 암호
  const key = () => q('.t-keyin').value || 'clover';
  function cipher() {
    const text = q('.t-text').value, out = q('.t-out');
    if (!text.trim()) { out.textContent = '—'; out.classList.remove('bad'); return; }
    const v = mode === 'seal' ? seal(text, key()) : unseal(text, key());
    out.classList.toggle('bad', v == null);
    scramble(out, v ?? 'CANNOT DECRYPT · 解唔到，條匙啱唔啱？ · 풀 수 없음, 키를 확인하세요', 260);
  }
  function setMode(m) {
    if (m === mode) return;
    const text = q('.t-text').value, keep = text.trim() ? (mode === 'seal' ? seal(text, key()) : unseal(text, key())) : '';
    mode = m; $$('.t-modes button', term).forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
    q('.t-inlab').textContent = m === 'seal' ? 'TEXT 原文 · 원문' : 'CODE 密文 · 암호문';
    if (keep) q('.t-text').value = keep; // 방금 잠근 글을 바로 풀어 볼 수 있게 넘겨 준다
    cipher();
  }

  // 잠금: 별을 0.8초 길게 누르면 풀린다. 일찍 떼면 줄이 되돌아가고 살짝 흔들린다
  const HOLD = 800;
  function lockDown() {
    lock.hidden = false; lock.classList.remove('open', 'nope', 'down'); q('.t-lk-bar u').style.transform = 'scaleX(0)';
    q('.t-lk-hint').innerHTML = `HOLD TO UNLOCK · 長按解鎖${KO('길게 눌러 잠금 해제')}`; locked = true; hold(false); q('.t-lk-star').focus({ preventScroll: true });
  }
  function press() {
    if (held) return; held = performance.now(); lock.classList.add('down'); lock.classList.remove('nope'); buzz(8);
    const bar = q('.t-lk-bar u');
    const step = () => { if (!held) return; bar.style.transform = `scaleX(${Math.min(1, (performance.now() - held) / HOLD)})`; holdT = requestAnimationFrame(step); };
    step();
    clearTimeout(doneT); doneT = setTimeout(() => { if (!held) return; held = 0; cancelAnimationFrame(holdT); bar.style.transform = 'scaleX(1)'; unlock(); }, HOLD);
  }
  function release() {
    if (!held) return;
    // 기기가 버벅여 시계보다 손 뗌이 먼저 처리돼도, 충분히 눌렀으면 풀어 준다
    if (performance.now() - held >= HOLD) { held = 0; cancelAnimationFrame(holdT); clearTimeout(doneT); q('.t-lk-bar u').style.transform = 'scaleX(1)'; unlock(); return; }
    held = 0; cancelAnimationFrame(holdT); clearTimeout(doneT); lock.classList.remove('down');
    q('.t-lk-bar u').style.transform = 'scaleX(0)'; void lock.offsetWidth; lock.classList.add('nope'); q('.t-lk-hint').innerHTML = `KEEP HOLDING · 再撳耐啲${KO('조금 더 길게 누르세요')}`; buzz(30);
  }
  function unlock() {
    locked = false; lock.classList.remove('down'); lock.classList.add('open'); buzz([10, 40, 10]);
    setTimeout(() => {
      lock.hidden = true; lock.classList.remove('open');
      const p = pending; pending = null;
      if (p) { show('msgs'); chat.room(p.k, p.j); } else show(cur);
      term.focus({ preventScroll: true });
    }, calm.matches ? 0 : 420);
  }
  const star = q('.t-lk-star');
  star.addEventListener('pointerdown', (e) => { e.preventDefault(); star.setPointerCapture?.(e.pointerId); press(); });
  for (const k of ['pointerup', 'pointercancel']) star.addEventListener(k, release);
  star.addEventListener('contextmenu', (e) => e.preventDefault());
  star.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } });
  star.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') release(); });

  // PC: 위 테두리를 잡고 끌기. 옆으로는 화면 안, 아래로는 위 테두리가 보이는 데까지. 열 때는 통째로 화면 안
  function place(x, y, drag) {
    if (phone()) { term.style.left = term.style.top = ''; return; }
    const w = term.offsetWidth, h = term.offsetHeight;
    term.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - w - 8, x)))}px`;
    term.style.top = `${Math.round(Math.max(8, Math.min(drag ? innerHeight - 64 : innerHeight - h - 8, y)))}px`;
  }
  strip.addEventListener('pointerdown', (e) => {
    if (phone() || e.button || e.target.closest('button')) return;
    const r = term.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    strip.setPointerCapture(e.pointerId); term.classList.add('drag'); e.preventDefault();
    const move = (ev) => place(ev.clientX - dx, ev.clientY - dy, true);
    const up = () => { term.classList.remove('drag'); strip.removeEventListener('pointermove', move); strip.removeEventListener('pointerup', up); strip.removeEventListener('pointercancel', up); };
    strip.addEventListener('pointermove', move); strip.addEventListener('pointerup', up); strip.addEventListener('pointercancel', up);
  });
  addEventListener('resize', () => { if (!term.hidden) { const r = term.getBoundingClientRect(); place(r.left, r.top, true); } });

  term.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || (!lock.hidden && !b.closest('.t-strip'))) return;
    if (b.classList.contains('t-x')) close();
    else if (b.dataset.nav === 'back') goBack();
    else if (b.dataset.nav === 'home') { if (cur !== 'home') show('home'); else q('.t-home').scrollTop = 0; }
    else if (b.dataset.nav === 'lock') lockDown();
    else if (b.dataset.open) { buzz(8); show(b.dataset.open, b); }
    else if (b.dataset.dir) { dirAt = +b.dataset.dir; ferry(true); tick(); }
    else if (b.dataset.row) {
      const r = dirs[dirAt].rows[+b.dataset.row], k = `${dirAt}|${r.t}`;
      if (remind.has(k)) { remind.delete(k); told.delete(k); toast(`REMINDER OFF · 已取消提醒 ${r.t}`, '알림 해제'); } else { remind.add(k); toast(`REMINDER SET · 已設提醒 ${r.t} ${r.from} → ${r.to}`, `${r.t} 출항 10분 전에 알림`); }
      buzz(10); const top = q('.t-rows').scrollTop; ferry(false); q('.t-rows').scrollTop = top;
    } else if (b.dataset.mode) setMode(b.dataset.mode);
    else if (b.classList.contains('t-copy')) {
      const v = q('.t-out').textContent;
      if (v && v !== '—' && !q('.t-out').classList.contains('bad')) navigator.clipboard?.writeText(v).then(() => toast('COPIED 已複製', '복사됨'), () => toast('COPY FAILED · 複製唔到', '복사 실패'));
    } else if (b.classList.contains('t-clear')) { q('.t-text').value = ''; cipher(); q('.t-text').focus(); }
    else if (b.dataset.spoof) {
      const k = +b.dataset.spoof; if (k === spoof) return; spoof = k;
      $$('.t-spoof button', term).forEach((x) => x.setAttribute('aria-pressed', x === b));
      q('.t-loc').classList.add('busy'); q('.t-loc-k').textContent = 'REROUTING 改道中 · 우회 중…'; q('.t-where-ko').textContent = SPOOF[k][2];
      scramble(q('.t-where'), SPOOF[k][0], 650); scramble(q('.t-where-en'), SPOOF[k][1], 650); buzz(10);
      setTimeout(() => { q('.t-loc').classList.remove('busy'); where(); pings(); toast(`NOW BROADCASTING 而家顯示 · ${SPOOF[k][1]}`, `지금 보이는 위치 · ${SPOOF[k][2]}`); }, calm.matches ? 0 : 700);
    } else if (b.dataset.mail) {
      const k = +b.dataset.mail, open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', open); $('p', b).hidden = !open; if (open) { seen.add(k); b.classList.add('read'); }
      tick();
    } else if (b.classList.contains('t-rot')) { keyShift++; keys(true); toast('KEY ROTATED 金鑰已更新', '키 교체됨'); buzz(12); }
  });
  const H = q('.t-hold');
  H.addEventListener('pointerdown', (e) => { e.preventDefault(); H.setPointerCapture?.(e.pointerId); hold(true); });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) H.addEventListener(k, () => hold(false));
  H.addEventListener('contextmenu', (e) => e.preventDefault());
  H.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hold(true); } });
  H.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') hold(false); });
  H.addEventListener('blur', () => hold(false));
  q('.t-keyin').addEventListener('input', cipher);
  q('.t-text').addEventListener('input', cipher);
  document.addEventListener('keydown', (e) => {
    if (term.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'Backspace' && !e.target.closest('input,textarea') && lock.hidden) { e.preventDefault(); goBack(); }
  });

  fetch(FERRY, { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : '')).catch(() => '').then((t) => { ({ dirs, legend } = readFerry(t)); if (!term.hidden) { if (cur === 'ferry') ferry(true); tick(); } });

  function open(k, j) {
    back = document.activeElement;
    if (!base) start();
    term.hidden = false;
    if (k != null && S.rooms()[k]) pending = { k, j };
    if (locked) lockDown();
    else {
      lock.hidden = true;
      if (pending) { const p = pending; pending = null; show('msgs'); chat.room(p.k, p.j); } else if (cur === 'msgs' && chat.at() < 0) chat.list();
    }
    where(); lastMin = -1; tick();
    // 처음엔 화면 가운데, 그 뒤로는 옮겨 둔 자리(다 그린 뒤 크기로 잰다)
    if (!phone()) { if (!placed) { placed = true; place((innerWidth - term.offsetWidth) / 2, (innerHeight - term.offsetHeight) / 2); } else { const r = term.getBoundingClientRect(); place(r.left, r.top, true); } }
    if (!locked) term.focus({ preventScroll: true });
    clearInterval(timer); timer = setInterval(tick, 250);
  }
  function close() {
    term.hidden = true; clearInterval(timer); hold(false); if (held) { held = 0; cancelAnimationFrame(holdT); clearTimeout(doneT); }
    if (back?.isConnected && back.offsetParent) back.focus({ preventScroll: true });
    onClose?.();
  }
  return { open, close, isOpen: () => !term.hidden, el: term, show, unlock: () => { if (!lock.hidden) unlock(); } };
}
