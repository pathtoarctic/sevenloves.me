// 미리보기: 이 폴더에서 `node preview.mjs`를 실행하면 http://localhost:4173 에서 열려요.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 4173;
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
http.createServer(async (q, s) => {
  try {
    const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^([/\\]|\.\.)+/, '');
    const f = join(root, p || 'index.html');
    const b = await readFile(f);
    const t = type[extname(f).toLowerCase()] || 'application/octet-stream';
    s.writeHead(200, { 'content-type': /text|json|javascript|svg/.test(t) ? t + ';charset=utf-8' : t, 'cache-control': 'no-store' }); s.end(b);
  } catch { s.writeHead(404, { 'content-type': 'text/plain;charset=utf-8' }); s.end('없는 파일이에요'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
