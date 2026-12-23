import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('../dist/', import.meta.url)), port = +(process.env.PORT ?? 4173);
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
createServer(async (q, r) => {
  const send = (c, b, t) => { r.writeHead(c, { 'content-type': t, 'x-content-type-options': 'nosniff' }); r.end(b); };
  try {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(dir, p)); if (!f.startsWith(dir.endsWith(sep) ? dir : dir + sep)) throw 0;
    if (!extname(f)) { r.writeHead(301, { location: p + '/' }); return r.end(); }
    send(200, await readFile(f), TYPE[extname(f)] ?? 'application/octet-stream');
  } catch { send(404, await readFile(join(dir, '404.html')).catch(() => '404'), TYPE['.html']); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
