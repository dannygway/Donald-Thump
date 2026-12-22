// Tiny static server for hosts like Railway. No dependencies; Node 18+.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('.', import.meta.url));
// only these are public
const PUBLIC = [/^\/(index\.html)?$/, /^\/(sw\.js|manifest\.webmanifest)$/, /^\/(js|css|fonts|icons|vendor)\/[\w.-]+$/];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const port = process.env.PORT || 3000;
http.createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (!PUBLIC.some(r => r.test(path))) { res.writeHead(404); return res.end('Not found'); }
    if (path === '/') path = '/index.html';
    const file = normalize(join(ROOT, path)); if (!file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) { res.writeHead(403); return res.end(); }
    const info = await stat(file).catch(() => null); if (!info?.isFile()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'x-content-type-options': 'nosniff', 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'content-length': info.size, 'cache-control': /\.(woff2|png)$/.test(file) ? 'public, max-age=604800' : 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : await readFile(file));
  } catch { res.writeHead(500); res.end('Server error'); }
}).listen(port, () => console.log(`Hollowbell on :${port}`));
