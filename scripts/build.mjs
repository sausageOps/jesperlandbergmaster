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
import { inertOutboundAnchors, stripSameAs, applyRules, inertMarkdownLinks, blankPayloadUrls, normalizeGalleryPanels, IDENTITY_RULES, BIO_RULES, PAYLOAD_RULES, TXT_RULES, OUTBOUND_HOSTS } from './rebrand.mjs';
import { tagRewrite, CHUNK_RULES, BUNDLE_RULES } from './rebrand-bundle.mjs';
import { patchHomeChunk, patchHomeHtml } from './gallery-vertical.mjs';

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


// ---- rebrand + link-behaviour cleanup ---------------------------------------
// Runs on served HTML only (after CDN localization, so media URLs are already
// root-relative and are not mistaken for outbound links). Reports per file.
const linkLedger = { byHost: {}, anchors: 0, sameAs: 0 };
function rebrandHtml(html, name) {
  const panels = normalizeGalleryPanels(html);
  if (panels.removed) console.log(`  ${name}: ${panels.removed} gallery panel(s) pinned to master ratio`);
  const links = inertOutboundAnchors(panels.html);
  const sa = stripSameAs(links.html);
  const id = applyRules(sa.html, IDENTITY_RULES, name + ':identity');
  const bio = applyRules(id.text, BIO_RULES, name + ':bio');
  linkLedger.anchors += links.removed;
  linkLedger.sameAs += sa.removed;
  for (const [k, v] of Object.entries(links.byHost)) linkLedger.byHost[k] = (linkLedger.byHost[k] || 0) + v;
  const hits = [...id.report, ...bio.report].filter(r => r.hits);
  if (hits.length) console.log(`  ${name}: ${links.removed} link(s) inert, ${sa.removed} sameAs, ${hits.reduce((a, b) => a + b.hits, 0)} identity/bio`);
  return bio.text;
}

// ---- build -----------------------------------------------------------------
let htmlCount = 0, payloadCount = 0;
for (const r of routes) {
  const htmlSrc = fs.readFileSync(path.join(root, 'vendor/original/pages', r.html), 'utf8');
  let html = rebrandHtml(localizeUrls(htmlSrc), r.html);
  if (r.url === '/') html = patchHomeHtml(html);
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
  const blanked = blankPayloadUrls(payloadText);
  payloadText = applyRules(blanked.text, PAYLOAD_RULES, r.payload + ':identity').text;
  const pPath = path.join(pub, r.payloadOut);
  fs.mkdirSync(path.dirname(pPath), { recursive: true });
  fs.writeFileSync(pPath, payloadText);
  payloadCount++;

  // markdown variant
  const mdSrc = path.join(root, 'vendor/original/pages', r.html.replace('.html', '.md'));
  if (fs.existsSync(mdSrc)) {
    const mdRaw = inertMarkdownLinks(applyRules(fs.readFileSync(mdSrc, 'utf8'), TXT_RULES, r.html + ':md').text);
    if (mdRaw.removed) console.log(`  ${r.html.replace('.html', '.md')}: ${mdRaw.removed} external md link(s) inert`);
    const md = rebrandHtml(mdRaw.text, r.html.replace('.html', '.md'));
    const mdOut = path.join(pub, r.out.replace(/index\.html$/, 'index.md'));
    fs.writeFileSync(mdOut, md);
    // also path.md (e.g. /full.md, /projects/slug.md)
    const mdOut2 = path.join(pub, r.url === '/' ? 'index.md' : r.url.replace(/^\//, '') + '.md');
    fs.mkdirSync(path.dirname(mdOut2), { recursive: true });
    fs.writeFileSync(mdOut2, md);
  }
}

// ---- bundle patch: DatoCMS endpoint -> local shim --------------------------
const bundleName = 'DZyj3ghP.js';
const pristine = fs.readFileSync(path.join(root, 'vendor/original', bundleName), 'utf8');
const PATCH_FROM = 'https://graphql.datocms.com/';
const PATCH_TO = '/api/graphql';
const occurrences = pristine.split(PATCH_FROM).length - 1;
if (occurrences !== 1) throw new Error(`expected exactly 1 DatoCMS endpoint occurrence, found ${occurrences}`);
const patched = tagRewrite(pristine.replace(PATCH_FROM, PATCH_TO)).text;
fs.writeFileSync(path.join(pub, '_nuxt', bundleName), patched);

// Every other bundle is a pristine mirror; run each through the same asserted
// rebrand pass so no outbound destination can hide in a lazy-loaded chunk.
for (const f of fs.readdirSync(path.join(root, 'vendor/original'))) {
  if (!f.endsWith('.js') || f === bundleName) continue;
  const src = path.join(root, 'vendor/original', f);
  const outP = path.join(pub, '_nuxt', f);
  const before = fs.readFileSync(src, 'utf8');
  let after = tagRewrite(before.replace(PATCH_FROM, PATCH_TO), CHUNK_RULES, { strict: false }).text;
  if (f === 'mriNB3Nt.js') after = patchHomeChunk(after);
  if (after !== before) {
    fs.writeFileSync(outP, after);
    console.log(`  patched chunk ${f}`);
  } else if (!fs.existsSync(outP)) {
    fs.writeFileSync(outP, after);
  }
}
{
  const ruleLines = [
    ...BUNDLE_RULES.filter(r => r.count > 0).map(r => `- \`${r.from}\` -> \`${r.to}\` (${r.count} occurrence${r.count > 1 ? 's' : ''})`),
    ...CHUNK_RULES.filter(r => r.count > 0).map(r => `- \`${r.from.slice(0, 90)}\` -> (${r.count} occurrence${r.count > 1 ? 's' : ''})`),
  ].join('\n');
  fs.writeFileSync(path.join(root, 'vendor/PATCHES.md'),
    `# Runtime patches\n\n` +
    `Bundle edits are applied by \`scripts/build.mjs\` through \`scripts/rebrand-bundle.mjs\`\n` +
    `and \`scripts/gallery-vertical.mjs\`. Each patch checks its expected occurrences;\n` +
    `a mismatch aborts the\n` +
    `build rather than shipping a silently half-patched runtime. Pristine originals stay\n` +
    `in \`vendor/original/\`.\n\n` +
    `## ${bundleName}\n` +
    `- \`${PATCH_FROM}\` -> \`${PATCH_TO}\` (1 occurrence)\n` +
    `- Reason: guarantees content fetches never reach the upstream CMS even on a payload cache miss. The local shim serves the identical dataset from content/.\n\n` +
    `## Gallery panel geometry (mriNB3Nt.js + SSR markup)\n` +
    `The home-only patch replaces the Casa aspect with independently sized Siena-reference\n` +
    `viewport boxes in both SSR and runtime. Width breakpoints are 480 and 768px, with a\n` +
    `1920px track cap; the original controller breakpoint remains 650px. The WebGL mirror\n` +
    `reads the box from the DOM and images retain their per-project cover fit. Other route\n` +
    `markup retains its existing normalization.\n\n` +
    `## Desktop/tablet vertical gallery (mriNB3Nt.js + home SSR)\n` +
    `The home-only patch in \`scripts/gallery-vertical.mjs\` replaces the desktop\n` +
    `carousel with a vertical controller and responsive layout at 650px and up.\n` +
    `The mobile column, shared input plugin, folio and shaders remain unchanged.\n` +
    `It also anchors the home floor and clears stale intro-bar clips for this mode.\n\n` +
    `## Flat desktop/tablet gallery panels (home chunk only)\n` +
    `The home patch neutralizes the card ribbon, lean and hover dent uniforms at\n` +
    `650px and above; title and strip-pill poses follow the flat cards. The original\n` +
    `shader, geometry, mobile path, project routes and floor shader are unchanged.\n\n` +
    `## Desktop/tablet continuous ribbon (home chunk only)\n` +
    `The >=650px home controller moves the gallery as one track, the way the mobile\n` +
    `column does: the eased scroll is reduced to a single ribbon period (the whole\n` +
    `sequence plus one row gap, i.e. mobile's scrollHeight + rowGap) and every panel\n` +
    `is placed by adding whole periods to that one value. Panels keep their measured\n` +
    `rects, so their relative spacing is constant by construction; there is no perf-\n` +
    `card scroll animation, momentum or snapping. Panels are plain coplanar planes:\n` +
    `the card sheet/lean terms and the hover dent are held at zero, so no panel\n` +
    `bends, twists or dents. Mobile geometry, controller, shaders and renderer are\n` +
    `untouched.\n\n` +
    `## Desktop/tablet scroll-linked body response (home chunk only)\n` +
    `The mobile sheet answers a gesture through the renderer's smoothed scroll\n` +
    `signal. At 650px and above the same signal drives ONE rigid body transform for\n` +
    `the whole track - a lean about the viewport centre plus a pull-back along Z -\n` +
    `so the ribbon responds to position and velocity without any panel deforming:\n` +
    `all on-screen cards, titles and strip pills receive the identical quaternion\n` +
    `and the identical offset, and every panel stays a flat, coplanar plane. The\n` +
    `lean and pull are advanced in wall-clock time from the pending scroll the\n` +
    `track reports, settle to exactly zero when the gesture eases out, and are\n` +
    `removed with the home component. Nothing is derived per card, so there is no\n` +
    `per-panel lag, drift or momentum.\n\n` +
    `## Desktop/tablet mobile-reference edge\n` +
    `The home patch reuses the mobile WebGL viewport veil: its alpha follows the\n` +
    `same exponential as the mobile column instead of fading out on desktop. The\n` +
    `veil's shader, edge width, draw order and hideHome transition are unchanged.\n` +
    `On desktop home the floor grid and its reflection are disabled while its base\n` +
    `lighting remains; the original grid setting is restored on mobile or when\n` +
    `leaving home.\n\n` +
    `## Rebrand + link-behaviour cleanup (all bundles)\n` +
    `Every outbound destination — the previous owner's social accounts and email, the project\n` +
    `CTA destinations and the credited-studio tag destinations — is removed from both the\n` +
    `SSR markup and the runtime. Elements are kept: an anchor becomes a span with the same\n` +
    `class list, so layout, the \`data-gl\` WebGL registry and hover animations are unchanged,\n` +
    `and clicking does nothing. Internal routes are untouched.\n\n` +
    ruleLines + '\n');
}

// ---- static text routes ----------------------------------------------------
for (const f of ['robots.txt', 'sitemap.xml', 'llms.txt']) {
  // fetched separately into vendor/original
  const src = path.join(root, 'vendor/original', f);
  if (fs.existsSync(src)) {
    let txt = fs.readFileSync(src, 'utf8');
    if (f.endsWith('.txt')) txt = applyRules(txt, TXT_RULES, f).text;
    fs.writeFileSync(path.join(pub, f), rebrandHtml(txt, f));
  }
}

// ---- font + 404 ------------------------------------------------------------
// The web font is taken from vendor like every other asset. 404.html is copied
// through the same URL localization as the routes.
const fontSrc = path.join(root, 'vendor/original', 'GeistVariable.woff2');
if (fs.existsSync(fontSrc)) {
  fs.writeFileSync(path.join(pub, '_nuxt', 'GeistVariable.woff2'), fs.readFileSync(fontSrc));
}
const notFoundSrc = path.join(root, 'vendor/original', '404.html');
if (fs.existsSync(notFoundSrc)) {
  fs.writeFileSync(path.join(pub, '404.html'), rebrandHtml(localizeUrls(fs.readFileSync(notFoundSrc, 'utf8')), '404.html'));
}

// Hard post-condition: no shipped JS may contain an outbound destination.
const FORBIDDEN = ['instagram.com', 'linkedin.com', 'x.com/jesper', 'alpacka.studio',
  'nrly.co', 'casadisolare.com', 'findworkhappiness.com', 'dogelonmars.com',
  'gilhuybrecht.com', 'discoverylandco.com', 'griflan.com', 'dothingsnyc.com',
  'betteroff.studio', 'tlb.betteroff.studio', 'mailto:'];
for (const f of fs.readdirSync(path.join(pub, '_nuxt'))) {
  if (!f.endsWith('.js')) continue;
  const body = fs.readFileSync(path.join(pub, '_nuxt', f), 'utf8');
  for (const bad of FORBIDDEN) {
    if (body.includes(bad)) throw new Error(`post-check: ${f} still contains "${bad}"`);
  }
}
// ---- final gate over the generated tree ------------------------------------
// The bundle post-check above only covers JS. This inspects what actually ships
// and fails the build on any reachable outbound destination or any surviving
// personal identity. Dedicated to structural facts, not heuristics:
//   * the only absolute URL allowed in markup is this site's own domain, which
//     Q1 requires us to keep (canonical, og:url, JSON-LD @id, sitemap);
//   * mailto: is never allowed;
//   * markdown may only link to this site;
//   * payload URL slots must be empty.
{
  const OWN = 'jesperlandberg.com';
  const offenders = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const fp = path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== '_media') walk(fp); continue; }
      const rel = path.relative(pub, fp);
      if (!/\.(html|md|txt|json|js|xml)$/.test(e.name)) continue;
      const body = fs.readFileSync(fp, 'utf8');

      if (/Jesper Landberg/.test(body)) offenders.push(`${rel}: personal name`);

      if (e.name.endsWith('.html')) {
        for (const m of body.matchAll(/href="([^"]*)"/g)) {
          const h = m[1];
          if (h.startsWith('/') || h.startsWith('#')) continue;
          if (h.includes(OWN)) continue;
          offenders.push(`${rel}: href ${h.slice(0, 60)}`);
        }
        if (/target="_blank"/.test(body)) offenders.push(`${rel}: target=_blank`);
      }
      if (e.name.endsWith('.md') || e.name.endsWith('.txt')) {
        for (const m of body.matchAll(/\]\((https?:[^)]+)\)/g)) {
          if (!m[1].includes(OWN)) offenders.push(`${rel}: md link ${m[1].slice(0, 50)}`);
        }
        for (const m of body.matchAll(/<(https?:[^>]+)>/g)) {
          if (!m[1].includes(OWN)) offenders.push(`${rel}: md autolink ${m[1].slice(0, 50)}`);
        }
      }
      // Payloads hold URLs, slugs and asset paths together, so look for any
      // surviving destination host in ANY form. `fivepathways` is allowed: it is
      // a project slug (a local /projects/… path), not a destination.
      for (const host of ['instagram.com', 'x.com/jesper', 'linkedin.com', 'facebook.com',
        'alpacka.studio', 'nrly.co', 'casadisolare.com', 'findworkhappiness', 'dogelonmars.com',
        'gilhuybrecht.com', 'discoverylandco', 'griflan.com', 'dothingsnyc', 'betteroff.studio',
        '53w53.com', 'iamrossmason', 'vucko.co', 'techspeed.com', 'chriswilcock.co',
        'davidlubofsky', 'outpost.design', 'mew.xyz', 'ownprimland', 'unseen.co', '111w57.com',
        'mailto:']) {
        if (body.includes(host)) offenders.push(`${rel}: destination ${host}`);
      }
    }
  };
  walk(pub);
  if (offenders.length) {
    throw new Error(`final gate failed — ${offenders.length} offender(s):\n  ` + offenders.join('\n  '));
  }
  console.log('gate: 0 outbound destinations, 0 personal-identity occurrences in shipped files');
}

console.log(`rebrand: ${linkLedger.anchors} outbound anchor(s) made inert, ${linkLedger.sameAs} sameAs entr(ies) removed`);
console.log(`  by host: ${JSON.stringify(linkLedger.byHost)}`);
console.log(`build: ${htmlCount} HTML routes, ${payloadCount} payloads, bundle patched (1 string), mode=${fromContent ? 'from-content' : 'pristine-localized'}`);
