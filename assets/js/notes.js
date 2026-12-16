// 메시지. 가끔 알림이 온다(PC는 오른쪽 위, 휴대폰은 화면 위에서 내려온다). 누르면 그 대화방의, 그 말이 있는 날짜의 첫 대화로 간다.
// 대화는 content/messages.txt 에 있다. 대화방 목록에서 방을 누르면 그 방의 맨 위부터 보인다. 왼쪽 위 화살표는 목록으로.
// 오른쪽 위의 하얀 십자를 누르면 Clover의 단말기(terminal.js)가 열린다. 단말기의 메시지 칸도 여기 대화 화면을 같이 쓴다.
// 파일을 못 읽거나 알림으로 띄울 말(|pop)이 없으면 글 자리만 있는 빈 틀을 보여 준다.
import { $, esc } from './util.js';

const SRC = 'content/messages.txt';
const hk = (o) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Hong_Kong', ...o }).format(new Date());
const hkTime = () => hk({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

// 십자 빛. 알림의 얼굴, 단말기를 여는 단추, 단말기 로고에 같이 쓴다
export const STAR = (cls = 'star') => `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 12 34" aria-hidden="true"><path d="M6 0L6.7 10.6L12 13L6.7 15.4L6 34L5.3 15.4L0 13L5.3 10.6Z"/></svg>`;
const ARROW = '<svg viewBox="0 0 18 16" aria-hidden="true"><path d="M17 8H2.5M8 2.5 2.5 8 8 13.5" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>';
const SEND = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 11 11 3M4.5 3H11v6.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
const SIG = '<span class="n-sig" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
const bar = (w, cls = '') => `<s class="sk ${cls}" style="width:${w}%"></s>`;
const line = (v, w, cls) => (v ? `<span class="${cls}">${esc(v)}</span>` : bar(w, cls));
const X = (label) => `<button type="button" class="n-x" aria-label="${label}"><i></i></button>`;
const TERM = (label = '단말기 열기') => `<button type="button" class="n-term" aria-label="${label}">${STAR('')}</button>`;

// 끝에 붙은 (번역)을 떼어 낸다. 괄호 안에 괄호가 있어도 짝을 맞춘다
function split(body) {
  const s = body.trim();
  if (!s.endsWith(')')) return [s, ''];
  for (let i = s.length - 1, d = 0; i >= 0; i--) {
    if (s[i] === ')') d++;
    else if (s[i] === '(' && --d === 0) return i > 0 ? [s.slice(0, i).trim(), s.slice(i + 1, -1).trim()] : [s, ''];
  }
  return [s, ''];
}

export function readLog(text) {
  const rooms = []; let room = null, date = '';
  for (const raw of String(text).split(/\r?\n/)) {
    const l = raw.trim(); if (!l || l.startsWith('#')) continue;
    const [k, ...p] = l.split('|'), key = k.trim();
    if (key === 'room') { room = { name: p.join('|').trim() || '이름 없음', status: '', list: [] }; rooms.push(room); date = ''; continue; }
    if (!room) continue;
    if (key === 'status') { room.status = p.join('|').trim(); continue; }
    if (key === 'date') { date = p.join('|').trim(); room.list.push({ kind: 'date', text: date }); } else if (key === 'sys') room.list.push({ kind: 'sys', text: p.join('|').trim() });
    else if (key === 'me' || key === 'you') {
      const pop = p.length > 2 && p[p.length - 1].trim() === 'pop'; if (pop) p.pop();
      const time = p.length > 1 ? p.shift().trim() : '', [say, sub] = split(p.join('|'));
      if (say) room.list.push({ kind: key, time, date, text: say, sub, pop });
    }
  }
  return rooms.filter((r) => r.list.length);
}

// 날짜 2080. 12. 15 → 20801215. 목록의 시각은 이 휴대폰의 '지금'(가장 늦은 말) 기준으로 오늘이면 시:분, 하루 전이면 Yesterday, 그 전이면 월.일
export const day = (d) => { const n = String(d || '').match(/\d+/g) || []; return n.length >= 3 ? n[0] + n[1].padStart(2, '0') + n[2].padStart(2, '0') : ''; };
const before = (k) => new Date(Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8) - 1)).toISOString().slice(0, 10).replaceAll('-', '');

// 대화방 목록과 대화 화면. 메시지 창과 단말기가 같이 쓴다. S = { rooms(), unread, clock() }, tools = 오른쪽 위 단추들
export function chatView(host, S, tools = '') {
  host.insertAdjacentHTML('beforeend', `<div class="n-top"></div><ul class="n-rooms"></ul><ol class="n-chat" hidden></ol>
    <div class="n-foot" hidden><span>READ-ONLY CHANNEL · 唯讀頻道 · 읽기 전용</span><button type="button" class="n-send" disabled aria-label="보내기">${SEND}</button></div>`);
  const top = $('.n-top', host), list = $('.n-rooms', host), chat = $('.n-chat', host), foot = $('.n-foot', host);
  let at = -1;
  const when = (m) => { const d = day(m.date), c = S.clock().day; return !d ? '' : d === c ? m.time : d === before(c) ? 'Yesterday' : `${d.slice(4, 6)}.${d.slice(6, 8)}`; };
  const last = (r) => [...r.list].reverse().find((m) => m.text && m.kind !== 'sys' && m.kind !== 'date') || {};

  function showList(back) {
    const rooms = S.rooms(); at = -1; chat.hidden = true; foot.hidden = true; list.hidden = false;
    top.innerHTML = `<span class="n-h"><b>MESSAGES</b><small>訊息 · 메시지 · E2E</small></span>${tools}`;
    list.innerHTML = rooms.length
      ? rooms.map((r, k) => { const m = last(r), u = S.unread.get(k); return `<li><button type="button" class="n-room" data-room="${k}"><span class="n-who"><span class="n-name">${esc(r.name)}</span><span class="n-pre">${esc(m.text)}</span></span><span class="n-when">${esc(when(m))}${u ? `<b class="n-badge" aria-label="안 읽은 메시지 ${u}개">${u}</b>` : ''}</span></button></li>`; }).join('')
      : [46, 34, 58].map((w) => `<li><span class="n-room">${bar(w, 'n-name')}</span></li>`).join('');
    list.scrollTop = 0;
    ($(`.n-room[data-room="${back}"]`, list) || $('.n-room', list))?.focus({ preventScroll: true });
  }
  // 대화방. 목록에서 들어오면(j 없음) 맨 위부터. 알림에서 들어오면(j) 그 말이 있는 날짜의 첫머리부터 보이고, 그 말은 잠깐 표시한다
  function showRoom(k, j) {
    const r = S.rooms()[k]; if (!r) return;
    at = k; S.unread.delete(k); list.hidden = true; chat.hidden = false; foot.hidden = false;
    top.innerHTML = `<button type="button" class="n-back" aria-label="대화방 목록으로">${ARROW}</button><span class="n-title"><b>${esc(r.name)}</b><small>${esc(r.status || 'ENCRYPTED · 암호화')}</small></span>${tools}`;
    let prev = '';
    chat.innerHTML = r.list.map((m, n) => {
      const who = m.kind === 'you' && prev !== 'you'; prev = m.kind;
      return m.kind === 'date' ? `<li class="c-date"><span>${esc(m.text)}</span></li>`
        : m.kind === 'sys' ? `<li class="c-sys">${esc(m.text)}</li>`
          : `<li class="c-msg ${m.kind}" data-n="${n}">${who ? `<b class="c-who">${esc(r.name)}</b>` : ''}<span class="c-row"><span class="c-bub"><span class="c-text">${esc(m.text)}</span>${m.sub ? `<span class="c-sub">(${esc(m.sub)})</span>` : ''}</span>${m.time ? `<time>${esc(m.time)}</time>` : ''}</span></li>`;
    }).join('');
    chat.scrollTop = 0;
    const hit = j == null ? null : chat.children[j];
    if (hit?.classList.contains('c-msg')) {
      let n = j; while (n > 0 && r.list[n].kind !== 'date') n--;
      chat.scrollTop = Math.max(0, chat.children[n].offsetTop - 6);
      hit.classList.add('hit');
    }
    $('.n-back', top).focus({ preventScroll: true });
  }
  host.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('.n-back')) showList(at);
    else { const b = t.closest('button.n-room'); if (b) showRoom(+b.dataset.room); }
  });
  return { list: showList, room: showRoom, at: () => at };
}

// 휴대폰 알림: 십자 빛 아이콘, 보낸 사람, 한 줄
const mini = (m) => `<span class="n-mini"><span class="n-face">${STAR('')}</span><span><b>MESSAGE</b><time>${esc(m.time || 'now')}</time>${line(m.from, 38, 'n-name')}${line(m.text, 82, 'n-text')}</span></span>`;
const card = (m) => `<span class="n-head"><i>↘</i><b>MESSAGE</b><time>${esc(m.time || hkTime())}</time></span>${line(m.from, 40, 'n-name')}${m.text ? `<span class="n-text">${esc(m.text)}</span>` : bar(92, 'n-text') + bar(66, 'n-text')}${m.sub ? `<span class="n-sub">(${esc(m.sub)})</span>` : m.text ? '' : bar(78, 'n-sub')}`;
const BLANK = [{}, {}, {}];

export function createNotes(el) {
  let rooms = [], pops = [], i = 0, timer = 0, shut = 0, now = null, clock = { day: '', time: '' }, term = null;
  const unread = new Map(); // 알림이 왔는데 아직 안 연 방: 방 번호 → 개수
  const S = { rooms: () => rooms, unread, clock: () => clock };
  el.innerHTML = `<div class="note" hidden><button type="button" class="n-card" aria-label="메시지 열기"></button>${TERM()}${X('메시지 닫기')}</div>
    <div class="n-log" role="dialog" aria-label="메시지" hidden><div class="n-bar"><time></time>${SIG}</div></div>`;
  const note = $('.note', el), box = $('.n-card', el), log = $('.n-log', el);
  const view = chatView(log, S, `<span class="n-tools">${TERM()}${X('메시지 닫기')}</span>`);
  const later = (a, b) => { clearTimeout(timer); timer = setTimeout(arrive, (a + Math.random() * (b - a)) * 1000); };
  const termOpen = () => !!term?.isOpen();

  function arrive() {
    // 휴대폰에서 글을 읽는 동안, 메시지 창이나 단말기를 보는 동안에는 덮지 않는다
    const phone = innerWidth < 900, busy = phone && document.body.dataset.view === 'post';
    if (document.hidden || !log.hidden || busy || termOpen()) { later(20, 40); return; }
    now = pops.length ? pops[i++ % pops.length] : { ...BLANK[i++ % BLANK.length] };
    if (now.room != null) unread.set(now.room, (unread.get(now.room) || 0) + 1);
    box.innerHTML = `<span class="n-full">${card(now)}</span>${mini(now)}`;
    box.setAttribute('aria-label', now.from ? `${now.from}의 메시지 열기` : '메시지 열기');
    note.style.translate = ''; note.dataset.type = 'chat'; note.hidden = false; note.classList.remove('bye');
    note.setAttribute('role', pops.length ? 'status' : 'presentation');
    clearTimeout(shut); shut = setTimeout(leave, phone ? 7000 : 11000);
  }
  function leave() {
    if (note.matches(':hover,:focus-within')) { clearTimeout(shut); shut = setTimeout(leave, 3000); return; }
    hide(); later(40, 95);
  }
  function hide() { clearTimeout(shut); note.classList.add('bye'); setTimeout(() => { if (note.classList.contains('bye')) note.hidden = true; }, 320); }

  function open(k, j) {
    hide(); clearTimeout(timer); log.hidden = false;
    $('.n-bar time', log).textContent = clock.time || hkTime();
    if (k != null && rooms[k]) view.room(k, j); else view.list();
  }
  function close() { log.hidden = true; later(40, 95); }
  // 단말기는 처음 열 때 불러온다. k, j가 있으면 그 방 그 날짜로
  async function terminal(k, j) {
    hide(); clearTimeout(timer); log.hidden = true;
    if (!term) { const { createTerminal } = await import('./terminal.js'); term = createTerminal(el, S, () => later(40, 95)); }
    term.open(k, j);
    return term;
  }

  // 휴대폰 알림은 위로 밀어 치운다
  let from = null, moved = 0;
  note.addEventListener('touchstart', (e) => { from = innerWidth < 900 ? e.touches[0].clientY : null; moved = 0; }, { passive: true });
  note.addEventListener('touchmove', (e) => { if (from === null) return; moved = e.touches[0].clientY - from; note.style.translate = `0 ${Math.min(moved, moved * 0.2)}px`; }, { passive: true });
  note.addEventListener('touchend', () => { if (from === null) return; if (moved < -24) { hide(); later(40, 95); } else note.style.translate = ''; from = null; });
  box.onclick = () => { if (Math.abs(moved) > 10) { moved = 0; return; } open(now?.room, now?.n); };
  $('.note .n-x', el).onclick = () => { hide(); later(70, 130); };
  $('.note .n-term', el).onclick = () => terminal(now?.room, now?.n);
  log.addEventListener('click', (e) => {
    if (e.target.closest('.n-x')) close();
    else if (e.target.closest('.n-term')) { const k = view.at(); terminal(k < 0 ? null : k); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !log.hidden) close(); });

  // PC: 메시지 창은 맨 위 줄(시각·신호)이나 머리 줄의 빈 곳을 잡고 끌어 옮긴다. 옮긴 자리는 다시 열어도 그대로
  const pc = () => innerWidth >= 900;
  function place(x, y) {
    if (!pc()) { log.style.left = log.style.top = log.style.right = ''; return; }
    log.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - log.offsetWidth - 8, x)))}px`;
    log.style.top = `${Math.round(Math.max(8, Math.min(innerHeight - 64, y)))}px`;
    log.style.right = 'auto';
  }
  log.addEventListener('pointerdown', (e) => {
    if (!pc() || e.button || !e.target.closest('.n-bar,.n-top') || e.target.closest('button,a,input')) return;
    const r = log.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    log.setPointerCapture(e.pointerId); log.classList.add('drag'); e.preventDefault();
    const move = (ev) => place(ev.clientX - dx, ev.clientY - dy);
    const up = () => { log.classList.remove('drag'); log.removeEventListener('pointermove', move); log.removeEventListener('pointerup', up); log.removeEventListener('pointercancel', up); };
    log.addEventListener('pointermove', move); log.addEventListener('pointerup', up); log.addEventListener('pointercancel', up);
  });
  addEventListener('resize', () => { if (log.style.left || !pc()) { const r = log.getBoundingClientRect(); place(r.left, r.top); } });
  document.addEventListener('pointerdown', (e) => { if (!log.hidden && !e.target.closest('.n-log')) close(); });

  fetch(SRC, { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : '')).catch(() => '').then((t) => {
    rooms = readLog(t);
    for (const m of rooms.flatMap((r) => r.list)) { const d = day(m.date); if (m.time && d && d + m.time > clock.day + clock.time) clock = { day: d, time: m.time }; }
    pops = rooms.flatMap((r, k) => r.list.map((m, n) => (m.pop ? { room: k, n, from: r.name, text: m.text, sub: m.sub, time: m.time } : null)).filter(Boolean));
  });
  later(6, 8);
  return { arrive, open, close, terminal, rooms: () => rooms, pops: () => pops };
}
