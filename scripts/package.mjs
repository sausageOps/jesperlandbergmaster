// Produces a deployable bundle in dist/.
//   node scripts/package.mjs            Node app bundle (server + public + content)
//   node scripts/package.mjs --static   pure static export (media URLs rewritten to
//                                       real file paths; texture manifest re-keyed)
//
// The Node bundle runs anywhere Node >=18 runs (VPS, Render, Railway, Fly, etc.):
//   cd dist && npm start
// The static export deploys to any static host (Cloudflare Pages, Netlify, S3…).
// In static mode the newsletter API (/api/subscribe) needs a separate backend;
// the GraphQL fallback never fires because all payloads are present.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pub = path.join(root, 'public');
const dist = path.join(root, 'dist');
const staticMode = process.argv.includes('--static');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dest, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

if (!staticMode) {
  copyDir(pub, path.join(dist, 'public'));
  copyDir(path.join(root, 'server'), path.join(dist, 'server'));
  copyDir(path.join(root, 'content'), path.join(dist, 'content'));
  fs.mkdirSync(path.join(dist, 'data'), { recursive: true });
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  fs.writeFileSync(path.join(dist, 'package.json'), JSON.stringify({
    name: pkg.name, version: pkg.version, private: true, type: 'module',
    scripts: { start: 'node server/index.mjs' }, engines: pkg.engines,
  }, null, 2));
  fs.writeFileSync(path.join(dist, 'README.md'), '# Deploy\n\n`npm start` (Node >=18). Serves the full self-contained site + newsletter API on PORT (default 3000).\n');
  console.log('Node app bundle written to dist/ — run: cd dist && npm start');
} else {
  copyDir(pub, dist);
  const manifest = JSON.parse(fs.readFileSync(path.join(pub, '_media/manifest.json'), 'utf8'));
  // Build path+query -> /_media/file map, and a pathname -> file fallback.
  const byKey = new Map(), byPath = new Map();
  for (const [key, v] of Object.entries(manifest)) {
    byKey.set(key, '/' + v.file);
    const p = key.split('?')[0];
    if (!byPath.has(p)) byPath.set(p, '/' + v.file);
  }
  // Rewrite media URLs in HTML + payloads. URLs appear as path+query (host already
  // stripped at build time). Replace longest keys first to avoid partial matches.
  const keys = [...byKey.keys()].sort((a, b) => b.length - a.length);
  function rewrite(text) {
    let out = text;
    for (const k of keys) {
      const local = byKey.get(k);
      // plain form (HTML) and escaped-slash form (payloads) — attempt both
      if (out.includes(k)) out = out.split(k).join(local);
      const ek = k.replace(/\//g, '\\u002F');
      if (out.includes(ek)) out = out.split(ek).join(local.replace(/\//g, '\\u002F'));
    }
    return out;
  }
  const targets = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (/\.(html|json)$/.test(e.name) && !f.includes('_media') && e.name !== 'manifest.json') targets.push(f); } })(dist);
  let rewritten = 0;
  for (const f of targets) {
    const before = fs.readFileSync(f, 'utf8');
    const after = rewrite(before);
    if (after !== before) { fs.writeFileSync(f, after); rewritten++; }
  }
  // Re-key the texture manifest: app looks up new URL(src).pathname. After rewrite,
  // src is /_media/<file>, so keys must become those pathnames.
  const texManPath = path.join(dist, 'textures/manifest.json');
  const texMan = JSON.parse(fs.readFileSync(texManPath, 'utf8'));
  const newTex = {};
  for (const [origPath, ktx] of Object.entries(texMan)) {
    // The app's `src` is the DatoCMS `tile` (fit=max&w=1200) for images, or the
    // Mux thumbnail (no query) for video items. The texture lookup uses
    // new URL(src).pathname, so the re-keyed manifest must use THAT exact file.
    let local;
    if (origPath.startsWith('/223669/')) {
      local = byKey.get(origPath + '?auto=format&fit=max&w=1200') || byPath.get(origPath);
    } else {
      local = byKey.get(origPath) || byPath.get(origPath);
    }
    newTex[local || origPath] = ktx;
  }
  fs.writeFileSync(texManPath, JSON.stringify(newTex, null, 1));
  fs.writeFileSync(path.join(dist, 'STATIC_DEPLOY.md'),
    '# Static deploy\n\nAll media URLs were rewritten to real file paths and the texture manifest re-keyed. Deploy dist/ to any static host.\n\nNote: /api/subscribe (newsletter) requires a backend; point it at the included Node server (../server) or your own endpoint. The /api/graphql fallback never fires because every route payload is present.\n');
  console.log(`Static export written to dist/ — ${rewritten} files rewritten, texture manifest re-keyed (${Object.keys(newTex).length} entries).`);
}
