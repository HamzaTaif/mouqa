import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { POST } from './api/mauqa.js';
import { getDb } from './database/database.mjs';
import { dispatchDueReminders } from './server/reminders.mjs';

const webRoot = resolve(fileURLToPath(new URL('./', import.meta.url)));
const assetsRoot = resolve(webRoot, '../assets');
const presentationFile = resolve(webRoot, '../Mauqa-3D.html');
const vercelHeaders = JSON.parse(
  await readFile(new URL('./vercel.json', import.meta.url), 'utf8')
).headers;
const security = vercelHeaders[0].headers;
const presentationSecurity = vercelHeaders[1].headers;

const mime = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary',
  '.txt': 'text/plain; charset=utf-8',
};

// Strictly allowlist public client paths. Never expose server/, api/, database/, ai/, tests/, .env, or blender/.
const allowedWebFiles = new Set([
  'index.html',
  'styles.css',
  'app.js',
  'viewers.js',
  'opportunities.js',
  'pip.js',
  'points.json',
  'portable.js',
  'feed.js',
  'agents/finder.js',
  'agents/scam.js',
  'agents/agent.js',
]);

function resolveStatic(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded === '/' || decoded === '/web/' || decoded === '/web' || decoded === '/feed') {
    return resolve(webRoot, 'index.html');
  }
  if (decoded === '/presentation' || decoded === '/presentation.html') {
    return presentationFile;
  }
  const clean = decoded.replace(/^\/+/, '');
  if (clean.startsWith('assets/')) {
    const rel = clean.slice('assets/'.length);
    const target = resolve(assetsRoot, rel);
    if (!target.startsWith(assetsRoot + sep) || !mime[extname(target)]) return null;
    return target;
  }
  const webRel = clean.startsWith('web/') ? clean.slice('web/'.length) : clean;
  if (!allowedWebFiles.has(webRel)) return null;
  const target = resolve(webRoot, webRel);
  if (!target.startsWith(webRoot + sep) || !mime[extname(target)]) return null;
  return target;
}

export function makeServer() {
  return createServer(async (req, res) => {
    for (const { key, value } of security) res.setHeader(key, value);
    try {
      const port = req.socket.localPort;
      const hosts = ['localhost:' + port, '127.0.0.1:' + port];
      if (!hosts.includes(req.headers.host)) return res.writeHead(403).end();
      const baseUrl = 'http://' + req.headers.host;
      const url = new URL(req.url, baseUrl);
      if (url.origin !== baseUrl) return res.writeHead(400).end();

      if (url.pathname === '/api/mauqa') {
        if (req.method !== 'POST') return res.writeHead(405).end();
        let len = 0;
        const chunks = [];
        for await (const chunk of req) {
          len += chunk.length;
          if (len > 32768) return res.writeHead(413).end();
          chunks.push(chunk);
        }
        const h = new Headers(req.headers);
        h.set('x-mauqa-ip', req.socket.remoteAddress);
        const result = await POST(
          new Request(url, { method: 'POST', headers: h, body: Buffer.concat(chunks) })
        );
        for (const [k, v] of result.headers) res.setHeader(k, v);
        res.writeHead(result.status).end(Buffer.from(await result.arrayBuffer()));
        return;
      }

      if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
      if (url.pathname === '/feed/') {
        res.writeHead(302, { Location: '/feed' }).end();
        return;
      }
      if (url.pathname === '/presentation/') {
        res.writeHead(302, { Location: '/presentation' }).end();
        return;
      }
      const file = resolveStatic(url.pathname);
      if (!file) return res.writeHead(404).end();
      if (file === presentationFile) {
        for (const { key, value } of presentationSecurity) res.setHeader(key, value);
      }
      const data = await readFile(file);
      res.setHeader('content-type', mime[extname(file)]);
      res.writeHead(200).end(req.method === 'HEAD' ? undefined : data);
    } catch {
      res.writeHead(404).end();
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const app = makeServer();
  app.listen(Number(process.env.PORT || 3000), '127.0.0.1', () => {
    console.log('Mauqa is ready at http://127.0.0.1:' + app.address().port);
  });
  // Dispatch due email reminders every 60s when email credentials are configured.
  if ((process.env.RESEND_API_KEY || '').trim() && (process.env.MAIL_FROM || '').trim()) {
    setInterval(async () => {
      try {
        await dispatchDueReminders(await getDb());
      } catch {
        // Retry on next tick.
      }
    }, 60000).unref();
  }
}
