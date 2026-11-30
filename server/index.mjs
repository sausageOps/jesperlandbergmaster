// Self-contained site server. Zero runtime dependencies (Node built-ins only).
// Serves public/ (localized SSR HTML, Nuxt runtime, payloads, media) plus the
// independently implemented backend:
//   POST /api/subscribe   newsletter signup (local storage, double opt-in)
//   GET  /api/confirm     double opt-in confirmation
//   POST /api/graphql     local DatoCMS-compatible content shim (fallback path)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { handleSubscribe, handleConfirm } from './subscribe.mjs';
import { handleGraphql } from './graphql-shim.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pub = path.join(root, 'public');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.wasm': 'application/wasm', '.ktx2': 'image/ktx2', '.glb': 'model/gltf-binary',
  '.bin': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.ico': 'image/x-icon',
};

// media manifest: URL path+query -> local file
const mediaManifest = JSON.parse(fs.readFileSync(path.join(pub, '_media/manifest.json'), 'utf8'));

const SLUGS = ['nathan-riley', 'casa-di-solare', 'the-lookback', 'book-of-happiness', 'dogelon-mars', 'gil-huybrecht', 'discoveryland', 'griflan'];
const ROUTES = new Map([
  ['/', 'index.html'], ['/full', 'full/index.html'], ['/newsletter', 'newsletter/index.html'],
  ...SLUGS.map(s => [`/projects/${s}`, `projects/${s}/index.html`]),
]);

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Cache-Control': 'no-cache', ...headers });
  res.end(body);
}
function sendFile(res, filePath, status = 200, extraHeaders = {}, range) {
  const ext = path.extname(filePath).toLowerCase();
  const ct = MIME[ext] || 'application/octet-stream';
  const stat = fs.statSync(filePath);
  const headers = {
    'Content-Type': ct,
    'Accept-Ranges': 'bytes',
    // The home chunk is rebuilt in place under its original upstream filename.
    // Revalidate it on every navigation so a previously cached version cannot
    // keep serving an outdated gallery after a build or deployment.
    'Cache-Control': ext === '.html' || filePath === path.join(pub, '_nuxt/mriNB3Nt.js')
      ? 'no-cache' : 'public, max-age=3600',
    ...extraHeaders,
  };
  if (range && (ext === '.mp4' || ext === '.webm')) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    if (m) {
      let start = m[1] === '' ? 0 : parseInt(m[1], 10);
      let end = m[2] === '' ? stat.size - 1 : parseInt(m[2], 10);
      if (m[1] === '' && m[2] !== '') { start = stat.size - parseInt(m[2], 10); end = stat.size - 1; }
      if (start >= stat.size) { res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }); return res.end(); }
      end = Math.min(end, stat.size - 1);
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Content-Length': end - start + 1 });
      return fs.createReadStream(filePath, { start, end }).pipe(res);
    }
  }
  res.writeHead(status, { ...headers, 'Content-Length': stat.size });
  fs.createReadStream(filePath).pipe(res);
}

function notFound(res, accept) {
  if (accept && accept.includes('text/markdown')) {
    return send(res, 404, '# Page not found (404)\n\nNothing is published at this address.\n', { 'Content-Type': 'text/markdown; charset=utf-8' });
  }
  const f = path.join(pub, '404.html');
  if (fs.existsSync(f)) return sendFile(res, f, 404);
  send(res, 404, 'Not found', { 'Content-Type': 'text/plain' });
}

function safeJoin(base, urlPath) {
  const p = path.normalize(path.join(base, urlPath));
  if (!p.startsWith(base)) return null;
  return p;
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(u.pathname);
  const accept = req.headers.accept || '';

  try {
    // ---- API ---------------------------------------------------------------
    if (pathname === '/api/subscribe' && req.method === 'POST') return await handleSubscribe(req, res);
    if (pathname === '/api/confirm' && req.method === 'GET') return await handleConfirm(req, res, u);
    if (pathname === '/api/graphql' && req.method === 'POST') return await handleGraphql(req, res);
    if (pathname.startsWith('/api/')) return send(res, 404, JSON.stringify({ message: 'Not found' }), { 'Content-Type': 'application/json' });

    // ---- markdown content negotiation --------------------------------------
    if (accept.includes('text/markdown') && !pathname.startsWith('/_nuxt') && !pathname.startsWith('/api')) {
      const mdPath = pathname === '/' ? '/index.md' : pathname.replace(/\/$/, '') + '.md';
      const f = safeJoin(pub, mdPath);
      if (f && fs.existsSync(f) && fs.statSync(f).isFile()) return sendFile(res, f);
    }

    // ---- payloads (ignore ?_b build id) ------------------------------------
    if (pathname.endsWith('/_payload.json') || pathname === '/_payload.json') {
      const f = safeJoin(pub, pathname);
      if (f && fs.existsSync(f)) return sendFile(res, f, 200, { 'Content-Type': 'application/json; charset=utf-8' });
      return notFound(res, accept);
    }

    // ---- media via manifest (path+query, then pathname fallback) -----------
    const key = pathname + u.search;
    const entry = mediaManifest[key] || mediaManifest[pathname];
    if (entry) {
      const f = path.join(pub, entry.file);
      if (fs.existsSync(f)) return sendFile(res, f, 200, { 'Content-Type': entry.contentType }, req.headers.range);
    }

    // ---- clean routes -------------------------------------------------------
    const clean = pathname.replace(/\/$/, '') || '/';
    if (ROUTES.has(clean)) {
      const f = path.join(pub, ROUTES.get(clean));
      if (req.method === 'HEAD') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(); }
      return sendFile(res, f);
    }
    // .md route variants
    if (pathname.endsWith('.md')) {
      const f = safeJoin(pub, pathname);
      if (f && fs.existsSync(f)) return sendFile(res, f);
    }

    // ---- static files -------------------------------------------------------
    const f = safeJoin(pub, pathname);
    if (f && fs.existsSync(f) && fs.statSync(f).isFile()) return sendFile(res, f, 200, {}, req.headers.range);
    // directory index
    if (f && fs.existsSync(f) && fs.statSync(f).isDirectory()) {
      const idx = path.join(f, 'index.html');
      if (fs.existsSync(idx)) return sendFile(res, idx);
    }

    return notFound(res, accept);
  } catch (e) {
    console.error('[server]', e);
    return send(res, 500, JSON.stringify({ message: 'Internal server error' }), { 'Content-Type': 'application/json' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`jesperlandberg-migration local server: http://${HOST}:${PORT}`);
  console.log(`serving: ${pub}`);
});
