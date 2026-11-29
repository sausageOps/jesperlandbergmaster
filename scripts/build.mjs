// Assembles the self-contained site into public/.
//
// Sources:
//   vendor/original/pages/*.html      pristine SSR HTML (reference + rebuild base)
//   vendor/original/payloads/*.json   pristine Nuxt payloads (reference + rebuild base)
//   content/app-data.json             editable, resolved application data
//   public/_media/manifest.json       downloaded media (path+query -> local file)
//
// What it does:
//   1. Localizes every CDN asset URL in HTML + payloads by stripping the host
//      (path+query preserved, so the WebGL texture-manifest pathname lookup
//      keeps working). The local server resolves path+query via the manifest.
//   2. Patches exactly ONE string in the main bundle: the DatoCMS GraphQL
//      endpoint -> /api/graphql (local shim). Pristine bundle stays in vendor/.
//   3. Writes route HTML, payloads, markdown variants, robots/sitemap/llms.
//
// Flags:
//   --from-content   regenerate payloads from content/app-data.json instead of
//                    localizing the pristine payloads (content-editing path).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pub = path.join(root, 'public');
const fromContent = process.argv.includes('--from-content');

const CDN_HOSTS = ['https://www.datocms-assets.com', 'https://image.mux.com', 'https://stream.mux.com'];
// Nuxt's devalue serializer escapes "/" as \u002F inside payload JSON strings.
// Handle both the plain and the escaped host prefix so stripping the host
// leaves a valid root-relative URL in either representation.
const ESCAPED_HOSTS = CDN_HOSTS.map(h => h.replace(/\//g, '\\u002F'));
function localizeUrls(text) {
  let out = text;
  for (const h of CDN_HOSTS) out = out.split(h).join('');
  for (const h of ESCAPED_HOSTS) out = out.split(h).join('');
  return out;
}

// ---- route map -------------------------------------------------------------
const routes = [
  { url: '/', html: 'home.html', payload: 'home.json', out: 'index.html', payloadOut: '_payload.json' },
  { url: '/full', html: 'full.html', payload: 'full.json', out: 'full/index.html', payloadOut: 'full/_payload.json' },
  { url: '/newsletter', html: 'newsletter.html', payload: 'newsletter.json', out: 'newsletter/index.html', payloadOut: 'newsletter/_payload.json' },
];
const slugs = ['nathan-riley', 'casa-di-solare', 'the-lookback', 'book-of-happiness', 'dogelon-mars', 'gil-huybrecht', 'discoveryland', 'griflan'];
for (const s of slugs) routes.push({
  url: `/projects/${s}`, html: `${s}.html`, payload: `${s}.json`,
  out: `projects/${s}/index.html`, payloadOut: `projects/${s}/_payload.json`,
});

// ---- devalue-style serializer (content-editing path) -----------------------
const SHALLOW = Symbol('ShallowReactive');
function shallow(v) { return { [SHALLOW]: v }; }
function serializePayload(rootValue) {
  const flat = [];
  const objSeen = new Map();
  const primSeen = new Map();
  function add(v) {
    if (v && typeof v === 'object' && SHALLOW in v) {
      const idx = flat.length; flat.push(null);
      flat[idx] = ['ShallowReactive', add(v[SHALLOW])];
      return idx;
    }
    if (v === null || typeof v !== 'object') {
      const key = typeof v + ':' + String(v);
      if (primSeen.has(key)) return primSeen.get(key);
      const idx = flat.length; flat.push(v); primSeen.set(key, idx); return idx;
    }
    if (objSeen.has(v)) return objSeen.get(v);
    const idx = flat.length; flat.push(null); objSeen.set(v, idx);
    if (Array.isArray(v)) flat[idx] = v.map(add);
    else { const o = {}; for (const k of Object.keys(v)) o[k] = add(v[k]); flat[idx] = o; }
    return idx;
  }
  add(rootValue);
  return flat;
}

// ---- build -----------------------------------------------------------------
let htmlCount = 0, payloadCount = 0;
for (const r of routes) {
  const htmlSrc = fs.readFileSync(path.join(root, 'vendor/original/pages', r.html), 'utf8');
  const html = localizeUrls(htmlSrc);
  const outPath = path.join(pub, r.out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html);
  htmlCount++;

  let payloadText;
  if (fromContent) {
    const appData = JSON.parse(fs.readFileSync(path.join(root, 'content/app-data.json'), 'utf8'));
    const localized = JSON.parse(localizeUrls(JSON.stringify(appData.data)));
    const flat = serializePayload({ data: shallow(localized), prerenderedAt: appData.prerenderedAt || Date.now() });
    payloadText = JSON.stringify(flat);
  } else {
    payloadText = localizeUrls(fs.readFileSync(path.join(root, 'vendor/original/payloads', r.payload), 'utf8'));
  }
  const pPath = path.join(pub, r.payloadOut);
  fs.mkdirSync(path.dirname(pPath), { recursive: true });
  fs.writeFileSync(pPath, payloadText);
  payloadCount++;

  // markdown variant
  const mdSrc = path.join(root, 'vendor/original/pages', r.html.replace('.html', '.md'));
  if (fs.existsSync(mdSrc)) {
    const mdOut = path.join(pub, r.out.replace(/index\.html$/, 'index.md'));
    fs.writeFileSync(mdOut, fs.readFileSync(mdSrc));
    // also path.md (e.g. /full.md, /projects/slug.md)
    const mdOut2 = path.join(pub, r.url === '/' ? 'index.md' : r.url.replace(/^\//, '') + '.md');
    fs.mkdirSync(path.dirname(mdOut2), { recursive: true });
    fs.writeFileSync(mdOut2, fs.readFileSync(mdSrc));
  }
}

// ---- bundle patch: DatoCMS endpoint -> local shim --------------------------
const bundleName = 'DZyj3ghP.js';
const pristine = fs.readFileSync(path.join(root, 'vendor/original', bundleName), 'utf8');
const PATCH_FROM = 'https://graphql.datocms.com/';
const PATCH_TO = '/api/graphql';
const occurrences = pristine.split(PATCH_FROM).length - 1;
if (occurrences !== 1) throw new Error(`expected exactly 1 DatoCMS endpoint occurrence, found ${occurrences}`);
const patched = pristine.replace(PATCH_FROM, PATCH_TO);
fs.writeFileSync(path.join(pub, '_nuxt', bundleName), patched);
fs.writeFileSync(path.join(root, 'vendor/PATCHES.md'),
  `# Runtime patches\n\n## ${bundleName}\n- \`${PATCH_FROM}\` -> \`${PATCH_TO}\` (1 occurrence)\n- Reason: guarantees content fetches never reach the upstream CMS even on a payload cache miss. The local shim serves the identical dataset from content/.\n- Pristine original preserved at vendor/original/${bundleName}\n`);

// ---- static text routes ----------------------------------------------------
for (const f of ['robots.txt', 'sitemap.xml', 'llms.txt']) {
  // fetched separately into vendor/original
  const src = path.join(root, 'vendor/original', f);
  if (fs.existsSync(src)) fs.writeFileSync(path.join(pub, f), fs.readFileSync(src));
}

console.log(`build: ${htmlCount} HTML routes, ${payloadCount} payloads, bundle patched (1 string), mode=${fromContent ? 'from-content' : 'pristine-localized'}`);
