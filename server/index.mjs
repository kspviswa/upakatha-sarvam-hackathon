// npm run dev: shows web/ on this computer. Nothing else: the site is plain files, and everything happens in the browser.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = fileURLToPath(new URL('../web/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain', '.mp3': 'audio/mpeg', '.json': 'application/json' };

export const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://x'), file = path.join(WEB, path.normalize(pathname === '/' ? '/index.html' : decodeURIComponent(pathname)));
    if (!file.startsWith(WEB)) return res.writeHead(403).end('Forbidden');
    const data = await fs.readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(data);
  } catch (e) {
    const missing = ['ENOENT', 'EISDIR'].includes(e.code);
    if (!missing) console.error(e.message);
    res.writeHead(missing ? 404 : 400).end(missing ? 'Not found' : 'Bad request');
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT || 5173;
  server.listen(port, process.env.HOST, () => console.log(`Upakatha on http://localhost:${port}`));
}
