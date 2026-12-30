// WebKit verschweigt unter file:// den Grund eines Skriptfehlers. Beide WebKit-Proben laden daher
// wie auf GitHub Pages über HTTP, nur von diesem Rechner und aus dem gewählten Spielordner.
import { once } from 'node:events';
import { readFile, realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const ARTEN = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

export async function spielserver(docs) {
  const basis = await realpath(docs);
  const server = createServer(async (req, res) => {
    try {
      const pfad = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const datei = await realpath(resolve(basis, pfad === '/' ? 'index.html' : '.' + pfad));
      if (!datei.startsWith(basis + sep)) throw new Error('außerhalb des Spielordners');
      const body = await readFile(datei);
      res.writeHead(200, { 'content-type': ARTEN[extname(datei)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  server.unref();
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}
