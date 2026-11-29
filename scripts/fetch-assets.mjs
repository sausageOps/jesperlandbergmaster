// Downloads every authorized runtime media asset from the upstream CDNs into
// public/_media/ and writes public/_media/manifest.json.
// Runtime-essential set: Mux high.mp4 (the rendition the app plays), Mux
// medium.mp4 (spare variant), Mux thumbnails + card crops, DatoCMS image
// variants (tile/small/card/original), favicons, share image.
// NOT downloaded: DatoCMS original .mp4 source uploads (~251 MB) — the app
// never requests them; it plays the Mux high.mp4 rendition. Re-run with
// --include-source-videos to archive them too.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const urls = JSON.parse(fs.readFileSync(path.join(root, 'scripts/asset-urls.json'), 'utf8'));
const includeSource = process.argv.includes('--include-source-videos');
const outDir = path.join(root, 'public/_media');
fs.mkdirSync(outDir + '/dato', { recursive: true });
fs.mkdirSync(outDir + '/mux', { recursive: true });

const ACCEPT = 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8';
const manifest = {};
const tasks = [];

function variantOf(u) {
  const url = new URL(u);
  const q = url.searchParams;
  if (url.hostname === 'image.mux.com') return q.has('width') ? 'card' : 'thumb';
  if (url.hostname === 'stream.mux.com') return path.basename(url.pathname).replace('.mp4', '');
  // datocms
  if (url.pathname.endsWith('.mp4')) return 'source';
  const w = q.get('w'), h = q.get('h'), fit = q.get('fit');
  if (fit === 'crop' && w && h) return `crop${w}x${h}`;
  if (w) return `w${w}`;
  return 'orig';
}
function localName(u) {
  const url = new URL(u);
  const v = variantOf(u);
  if (url.hostname === 'www.datocms-assets.com') {
    const base = url.pathname.replace(/^\//, '').replace(/\//g, '_').replace(/\.[a-z0-9]+$/i, '');
    return { dir: 'dato', base: `${base}__${v}` };
  }
  const id = url.pathname.split('/')[1];
  return { dir: 'mux', base: `${id}__${v}` };
}
function extFor(ct, u) {
  if (ct.includes('webp')) return '.webp';
  if (ct.includes('avif')) return '.avif';
  if (ct.includes('png')) return '.png';
  if (ct.includes('jpeg') || ct.includes('jpg')) return '.jpg';
  if (ct.includes('mp4')) return '.mp4';
  if (ct.includes('svg')) return '.svg';
  return path.extname(new URL(u).pathname) || '.bin';
}

for (const u of urls) {
  const isDatoSourceVideo = u.includes('datocms-assets.com') && new URL(u).pathname.endsWith('.mp4');
  if (isDatoSourceVideo && !includeSource) continue;
  const { dir, base } = localName(u);
  tasks.push({ u, dir, base });
}

async function download(task, retries = 3) {
  const { u, dir, base } = task;
  const url = new URL(u);
  const key = url.pathname + url.search; // local URL keeps path+query, drops host
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(u, { headers: { 'Accept': ACCEPT, 'User-Agent': 'Mozilla/5.0 (migration-asset-fetch)' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ct = res.headers.get('content-type') || 'application/octet-stream';
      const buf = Buffer.from(await res.arrayBuffer());
      const file = `${base}${extFor(ct, u)}`;
      fs.writeFileSync(path.join(outDir, dir, file), buf);
      manifest[key] = { file: `_media/${dir}/${file}`, contentType: ct.split(';')[0], bytes: buf.length, sourceUrl: u };
      return { key, bytes: buf.length, ok: true };
    } catch (e) {
      if (attempt === retries) return { key, ok: false, error: String(e) };
      await new Promise(r => setTimeout(r, 800 * attempt));
    }
  }
}

const CONCURRENCY = 10;
let done = 0, failed = 0, bytes = 0;
const queue = [...tasks];
async function worker() {
  while (queue.length) {
    const t = queue.shift();
    const r = await download(t);
    done++;
    if (r.ok) bytes += r.bytes; else { failed++; console.error('FAILED', r.key, r.error); }
    if (done % 25 === 0 || queue.length === 0) console.log(`${done}/${tasks.length} (${(bytes/1e6).toFixed(1)} MB, ${failed} failed)`);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
// pathname-only fallbacks (original url without query)
for (const [key, v] of Object.entries(manifest)) {
  const p = key.split('?')[0];
  if (!manifest[p] && !Object.keys(manifest).some(k => k.split('?')[0] === p && k !== key)) manifest[p] = v;
}
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log(`DONE: ${done - failed}/${tasks.length} assets, ${(bytes/1e6).toFixed(1)} MB, manifest entries: ${Object.keys(manifest).length}`);
