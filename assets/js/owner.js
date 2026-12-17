// 방명록 주인 로그인(Supabase 주인 계정). 관리 화면 방명록 탭에서 들어온다.
// 깃허브와 이어진 브라우저에서는 이 브라우저에 기억해 두고, 바다(漂流瓶)에서 봉인한 병도 열어 본다.
// 이어지지 않은 브라우저에서는 그 탭을 닫으면 잊는다. 깃허브 토큰은 여기서 쓰지 않는다.
const KEY = 'gf-sea';
export const linked = () => { try { return !!JSON.parse(localStorage.getItem('gf-owner')); } catch { return false; } };

export function seaGet() {
  for (const s of [sessionStorage, localStorage]) { try { const v = JSON.parse(s.getItem(KEY)); if (v && v.token) return v; } catch { /* 깨진 값 */ } }
  return null;
}
export function seaDrop() { try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch { /* 사생활 보호 모드 */ } }
export function seaSet(v) { seaDrop(); try { (linked() ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(v)); } catch { /* 사생활 보호 모드 */ } }
export const seaFrom = (j, email = '') => ({ token: j.access_token, refresh: j.refresh_token || '', email: j.user?.email || email, exp: Date.now() + (j.expires_in || 3600) * 1000 - 60e3 });

// 지금 쓸 수 있는 로그인. 시간이 다 됐으면 refresh 토큰으로 새로 받고, 안 되면 나간다
export async function seaToken(url, key) {
  const s = seaGet(); if (!s) return null;
  if (s.exp > Date.now()) return s;
  if (!s.refresh) { seaDrop(); return null; }
  let r;
  try { r = await fetch(url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh }) }); } catch { return null; }
  if (!r.ok) { seaDrop(); return null; }
  const n = seaFrom(await r.json(), s.email); seaSet(n); return n;
}
