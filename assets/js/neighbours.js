// 이웃 배너: 인포(seventhxmas.com)의 이웃 목록을 그대로 읽어 온다. 인포 편집 페이지에서 배너를 올리거나 빼면 이 홈도 저절로 따라간다.
// 인포 목록의 배너에 "except": ["홈 이름"]이 있으면 그 홈에는 안 걸린다(lucky 칠복, arctic 양지, chronic 쌍린, radio 디어).
// site.json의 ownBanners는 이 홈에만 거는 배너(맨 뒤에 붙는다), banners는 인포를 못 읽었을 때만 대신 나오는 목록이다. 네 홈이 같은 파일을 쓴다.
const FROM = ['https://seventhxmas.com/', 'https://raw.githubusercontent.com/pathtoarctic/seventhxmas.com/main/']; // 주소가 막히면 저장소에서 바로
const web = (u, base) => { try { const x = new URL(String(u || '').trim(), base); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
const key = (u) => web(u).replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '').toLowerCase();
const late = (ms) => new Promise((_, no) => setTimeout(no, ms, new Error('늦음')));

async function read(base) {
  const r = await fetch(`${base}content/hub.json`, { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status);
  const l = (await r.json()).banner.neighbours.list; if (!Array.isArray(l) || !l.length) throw new Error('빈 목록');
  return l.map((b) => ({ title: String(b.name || '').trim(), url: String(b.url || '').trim(), image: b.image ? web(b.image, base) : '', except: [].concat(b.except || []) }));
}
const file = (u) => String(u || '').split(/[?#]/)[0].split('/').pop();
const same = (a, b) => a.length === b.length && a.every((x, i) => key(x.url) === key(b[i].url) && String(x.title || '').trim() === String(b[i].title || '').trim() && file(x.image) === file(b[i].image));
// 걸 배너 [{ title, url, image }]. 이미 들고 있는 목록과 같으면 site.banners를 그대로 돌려주니, 그때는 화면을 다시 그릴 일이 없다
export async function neighbours(home, site) {
  const own = [].concat(site.ownBanners || []), spare = [].concat(site.banners || []); let list = null;
  for (const b of FROM) { try { list = await Promise.race([read(b), late(6000)]); break; } catch { /* 다음 곳에서 */ } }
  const all = (list || spare).filter((b) => b && web(b.url) && !(b.except || []).includes(home)).map(({ except, ...b }) => b), seen = new Set(all.map((b) => key(b.url)));
  const out = [...all, ...own.filter((b) => b && !seen.has(key(b.url)))];
  return same(out, spare) ? site.banners : out;
}
