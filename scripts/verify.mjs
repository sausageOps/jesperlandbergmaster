// Comprehensive verification suite.
//   node scripts/verify.mjs [--skip-original] [--only=network,offline,functional,responsive,visual]
// Outputs docs/qa/report.json + screenshots. Requires the local server running
// on :3000 (npm start) and Playwright chromium installed.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const qa = path.join(root, 'docs/qa');
fs.mkdirSync(qa, { recursive: true });
const LOCAL = 'http://localhost:3000';
const ORIGINAL = 'https://jesperlandberg.com';
const args = process.argv.slice(2);
const skipOriginal = args.includes('--skip-original');
const only = (args.find(a => a.startsWith('--only=')) || '').split('=')[1]?.split(',');
const want = n => !only || only.includes(n);

const SLUGS = ['nathan-riley', 'casa-di-solare', 'the-lookback', 'book-of-happiness', 'dogelon-mars', 'gil-huybrecht', 'discoveryland', 'griflan'];
const ROUTES = ['/', '/full', '/newsletter', ...SLUGS.map(s => `/projects/${s}`)];
const VIEWPORTS = {
  mobile: [320, 360, 375, 390, 414, 430],
  tablet: [650, 768, 820, 1024],
  desktop: [1280, 1440, 1600, 1920],
};
// Merge into any existing report so partial runs (--only=…) accumulate rather
// than overwrite previously verified sections.
let report = { startedAt: new Date().toISOString(), network: {}, offline: {}, functional: {}, responsive: {}, visual: {}, errors: [] };
try { report = { ...report, ...JSON.parse(fs.readFileSync(path.join(qa, 'report.json'), 'utf8')) }; } catch {}
const isLocal = u => u.startsWith(LOCAL) || u.startsWith('data:') || u.startsWith('blob:') || u.startsWith('about:');
// GL page transitions take ~3-5s to confirm navigation; wait generously.
const NAV_WAIT = 7500;
async function folioVideos(page) {
  return page.evaluate(() => {
    const app = document.querySelector('#__nuxt')?.__vue_app__;
    const f = app?.config?.globalProperties?.$nuxt?.$folio;
    if (!f?.videos) return [];
    return [...f.videos.values()].map(v => ({ src: (v.el?.src || '').slice(-55), readyState: v.el?.readyState, paused: v.el?.paused, currentTime: v.el?.currentTime, playing: v.playing, muted: v.el?.muted, loop: v.el?.loop }));
  });
}
function classifyFailed(failed) {
  const aborted = failed.filter(f => /ERR_ABORTED/.test(f));
  const real = failed.filter(f => !/ERR_ABORTED/.test(f));
  return { aborted: aborted.length, real: real.length, realUrls: real.slice(0, 20) };
}

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });

async function newPage(viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const log = { requests: [], external: [], failed: [], errors: [] };
  page.on('request', r => { const u = r.url(); log.requests.push(u); if (!isLocal(u)) log.external.push(u); });
  page.on('requestfailed', r => { const u = r.url(); if (!u.startsWith('data:')) log.failed.push(u + ' :: ' + (r.failure()?.errorText || '')); });
  page.on('pageerror', e => log.errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') log.errors.push('console: ' + m.text().slice(0, 300)); });
  page._log = log;
  return { ctx, page, log };
}
async function boot(page, url = LOCAL + '/') {
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  // wait for the WebGL canvas + preloader removal
  await page.waitForSelector('.gl canvas', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(6500);
}
const shot = (page, name) => page.screenshot({ path: path.join(qa, name) });

// ---------------------------------------------------------------------------
// 1. NETWORK AUDIT — every route + interactions, zero external requests
// ---------------------------------------------------------------------------
if (want('network')) {
  console.log('== NETWORK AUDIT ==');
  const { ctx, page, log } = await newPage();
  for (const r of ROUTES) {
    const before = log.requests.length;
    await page.goto(LOCAL + r, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(r === '/' ? 6500 : 3500);
    const routeReqs = log.requests.slice(before);
    report.network[r] = { requests: routeReqs.length, external: routeReqs.filter(u => !isLocal(u)), failed: log.failed.length };
    console.log(`  ${r}: ${routeReqs.length} req, ${report.network[r].external.length} external`);
  }
  // interactions on home: scroll, open profile, open newsletter, navigate to project
  await page.goto(LOCAL + '/', { waitUntil: 'load' }); await page.waitForTimeout(6500);
  const iStart = log.requests.length;
  await page.mouse.move(720, 450); await page.mouse.wheel(0, 1200); await page.waitForTimeout(1200);
  await page.mouse.wheel(0, -1200); await page.waitForTimeout(800);
  // click first project card link
  const card = page.locator('[data-gl="card"]').nth(1);
  if (await card.count()) { const box = await card.boundingBox(); if (box) { await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(400); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(NAV_WAIT); } }
  await page.goBack({ waitUntil: 'load' }).catch(() => {}); await page.waitForTimeout(4000);
  // newsletter
  await page.goto(LOCAL + '/newsletter', { waitUntil: 'load' }); await page.waitForTimeout(3500);
  const email = page.locator('input[type="email"]');
  if (await email.count()) {
    await email.fill('verify@example.com');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1500);
  }
  const interactionReqs = log.requests.slice(iStart);
  report.network.interactions = { requests: interactionReqs.length, external: interactionReqs.filter(u => !isLocal(u)) };
  report.network.totalExternal = log.external.length;
  report.network.failedClassification = classifyFailed(log.failed);
  report.network.errors = log.errors;
  console.log(`  interactions: ${interactionReqs.length} req, ${report.network.interactions.external.length} external`);
  console.log(`  TOTAL external: ${log.external.length}, failed: ${JSON.stringify(report.network.failedClassification)}, errors: ${log.errors.length}`);
  if (log.external.length) console.log('  external URLs:', [...new Set(log.external)].slice(0, 20));
  await ctx.close();
}

// ---------------------------------------------------------------------------
// 2. OFFLINE TEST — clean context, block ALL non-local network, full exercise
// ---------------------------------------------------------------------------
if (want('offline')) {
  console.log('== OFFLINE TEST ==');
  const { ctx, page, log } = await newPage();
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (isLocal(u)) return route.continue();
    return route.abort('blockedbyclient');
  });
  const results = {};
  await boot(page);
  results.homeRender = await page.evaluate(() => ({
    canvas: !!document.querySelector('.gl canvas'),
    title: document.title,
    h1: !!document.querySelector('h1'),
    projectLinks: document.querySelectorAll('a[href^="/projects/"]').length,
  }));
  await shot(page, 'offline-home.png');
  // fonts loaded?
  results.fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].map(f => ({ family: f.family, status: f.status, weight: f.weight }));
  });
  // navigate to a project CLIENT-SIDE via a home card (GL transition ~5s)
  const card = page.locator('[data-gl="card"]').nth(1);
  if (await card.count()) { const box = await card.boundingBox(); if (box) { await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(400); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(NAV_WAIT); } }
  results.projectRoute = page.url();
  results.projectCanvas = await page.evaluate(() => !!document.querySelector('.gl canvas'));
  await shot(page, 'offline-project.png');
  // videos are DETACHED texture sources — read the folio's internal video map
  await page.mouse.wheel(0, 700); await page.waitForTimeout(2500);
  results.videos = await folioVideos(page);
  results.mp4Responses = log.requests.filter(u => u.includes('.mp4')).length;
  // reload the project route directly (server must serve it)
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(6000);
  results.reloadWorks = await page.evaluate(() => !!document.querySelector('.gl canvas'));
  // full index
  await page.goto(LOCAL + '/full', { waitUntil: 'load' }); await page.waitForTimeout(4500);
  results.fullIndexRows = await page.evaluate(() => document.querySelectorAll('a[href^="/projects/"], a[target="_blank"]').length);
  await shot(page, 'offline-full.png');
  // back/forward
  await page.goBack({ waitUntil: 'load' }).catch(() => {}); await page.waitForTimeout(4000);
  results.backWorks = page.url();
  results.externalBlocked = log.external.length; // should be 0 attempted (all local)
  results.failedClassification = classifyFailed(log.failed);
  results.errors = log.errors;
  report.offline = results;
  console.log('  home:', JSON.stringify(results.homeRender));
  console.log('  fonts:', JSON.stringify(results.fonts));
  console.log('  project route:', results.projectRoute, 'canvas:', results.projectCanvas);
  console.log('  videos:', JSON.stringify(results.videos), '| mp4 reqs:', results.mp4Responses);
  console.log('  reload:', results.reloadWorks, '| full rows:', results.fullIndexRows, '| back:', results.backWorks);
  console.log('  external attempted:', results.externalBlocked, '| failed:', JSON.stringify(results.failedClassification), '| errors:', results.errors.length);
  await ctx.close();
}

// ---------------------------------------------------------------------------
// 3. FUNCTIONAL PARITY — navigation, history, reloads, newsletter, video
// ---------------------------------------------------------------------------
if (want('functional')) {
  console.log('== FUNCTIONAL ==');
  const { ctx, page, log } = await newPage();
  const f = {};
  await boot(page);
  // direct open of every project route + reload
  f.directRoutes = {};
  for (const s of SLUGS) {
    await page.goto(LOCAL + `/projects/${s}`, { waitUntil: 'load' }); await page.waitForTimeout(2800);
    f.directRoutes[s] = await page.evaluate(() => ({
      canvas: !!document.querySelector('.gl canvas'),
      title: document.title,
      imgs: document.querySelectorAll('[data-gl], img, video').length,
    }));
  }
  // browser history: home -> project (client-side) -> back -> forward
  await page.goto(LOCAL + '/', { waitUntil: 'load' }); await page.waitForTimeout(6500);
  const hCard = page.locator('[data-gl="card"]').nth(2); // The Lookback
  const hb = await hCard.boundingBox();
  if (hb) { await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.waitForTimeout(400); await page.mouse.click(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.waitForTimeout(NAV_WAIT); }
  const afterClick = page.url();
  await page.goBack({ waitUntil: 'load' }); await page.waitForTimeout(5000);
  const afterBack = page.url();
  await page.goForward({ waitUntil: 'load' }); await page.waitForTimeout(5000);
  const afterForward = page.url();
  f.history = { afterClick, afterBack, afterForward, ok: afterClick.includes('/projects/') && afterBack.endsWith(':3000/') && afterForward.includes('/projects/') };
  // newsletter submit (valid + invalid)
  await page.goto(LOCAL + '/newsletter', { waitUntil: 'load' }); await page.waitForTimeout(3500);
  const email = page.locator('input[type="email"]');
  f.newsletter = {};
  if (await email.count()) {
    await email.fill('not-valid'); await page.keyboard.press('Enter'); await page.waitForTimeout(900);
    f.newsletter.invalidStatus = await page.evaluate(() => document.body.innerText.match(/does not look right|On the list|Almost there|Submitting/i)?.[0] || null);
    await email.fill('functional-test@example.com'); await page.keyboard.press('Enter'); await page.waitForTimeout(3500);
    f.newsletter.validStatus = await page.evaluate(() => document.body.innerText.match(/does not look right|On the list|Almost there|Submitting/i)?.[0] || null);
  }
  // video playback on a project with video (detached texture sources). Scroll the
  // media stack and poll until a video is actively playing (folio plays in-view).
  await page.goto(LOCAL + '/projects/the-lookback', { waitUntil: 'load' }); await page.waitForTimeout(6000);
  await page.mouse.move(720, 450);
  f.video = []; f.videoPlaying = false;
  for (let i = 0; i < 6 && !f.videoPlaying; i++) {
    await page.mouse.wheel(0, 500); await page.waitForTimeout(1800);
    f.video = await folioVideos(page);
    f.videoPlaying = f.video.some(v => v.playing && v.readyState >= 2 && v.currentTime > 0);
  }
  f.mp4Requests = log.requests.filter(u => u.includes('.mp4')).length;
  f.errors = log.errors;
  report.functional = f;
  console.log('  history:', JSON.stringify(f.history));
  console.log('  newsletter:', JSON.stringify(f.newsletter));
  console.log('  video playing:', f.videoPlaying, '| mp4 reqs:', f.mp4Requests, '| videos:', JSON.stringify(f.video).slice(0, 300));
  console.log('  direct routes ok:', Object.values(f.directRoutes).every(r => r.canvas));
  console.log('  errors:', log.errors.length);
  await ctx.close();
}

// ---------------------------------------------------------------------------
// 4. RESPONSIVE — all specified widths, overflow + render checks
// ---------------------------------------------------------------------------
if (want('responsive')) {
  console.log('== RESPONSIVE ==');
  const results = {};
  for (const [cls, widths] of Object.entries(VIEWPORTS)) {
    for (const w of widths) {
      const { ctx, page } = await newPage({ width: w, height: Math.round(w * 0.62) + 200 });
      await page.goto(LOCAL + '/', { waitUntil: 'load' }); await page.waitForTimeout(5000);
      const m = await page.evaluate(() => ({
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        canvas: !!document.querySelector('.gl canvas'),
        rootSize: getComputedStyle(document.documentElement).getPropertyValue('--size').trim(),
        htmlFontSize: getComputedStyle(document.documentElement).fontSize,
      }));
      results[`${cls}-${w}`] = m;
      await shot(page, `responsive-${cls}-${w}.png`);
      console.log(`  ${cls} ${w}: overflow=${m.overflowX} canvas=${m.canvas} --size=${m.rootSize} font=${m.htmlFontSize}`);
      await ctx.close();
    }
  }
  report.responsive = results;
}

// ---------------------------------------------------------------------------
// 5. VISUAL PARITY — local vs original at matching viewports/states
// ---------------------------------------------------------------------------
if (want('visual') && !skipOriginal) {
  console.log('== VISUAL PARITY (local vs original) ==');
  const states = [
    { name: 'home', url: '/', wait: 8000, vp: { width: 1440, height: 900 } },
    { name: 'home-mobile', url: '/', wait: 8000, vp: { width: 390, height: 844 } },
    { name: 'full', url: '/full', wait: 6000, vp: { width: 1440, height: 900 } },
    { name: 'project', url: '/projects/casa-di-solare', wait: 6500, vp: { width: 1440, height: 900 } },
    { name: 'newsletter', url: '/newsletter', wait: 5500, vp: { width: 1440, height: 900 } },
  ];
  report.visual.states = {};
  for (const s of states) {
    const L = await newPage(s.vp);
    await L.page.goto(LOCAL + s.url, { waitUntil: 'load' }); await L.page.waitForTimeout(s.wait);
    await shot(L.page, `visual-local-${s.name}.png`);
    const localText = await L.page.evaluate(() => document.body.innerText);
    await L.ctx.close();
    const O = await newPage(s.vp);
    try {
      await O.page.goto(ORIGINAL + s.url, { waitUntil: 'load', timeout: 60000 }); await O.page.waitForTimeout(s.wait);
      await shot(O.page, `visual-original-${s.name}.png`);
      const origText = await O.page.evaluate(() => document.body.innerText);
      report.visual.states[s.name] = {
        localTextLen: localText.length, origTextLen: origText.length,
        textMatch: localText.replace(/\s+/g, ' ').trim() === origText.replace(/\s+/g, ' ').trim(),
        originalExternal: O.log.external.length,
      };
      console.log(`  ${s.name}: textMatch=${report.visual.states[s.name].textMatch} (local ${localText.length} / orig ${origText.length} chars)`);
    } catch (e) {
      report.visual.states[s.name] = { error: String(e).slice(0, 200) };
      console.log(`  ${s.name}: original load error ${String(e).slice(0, 120)}`);
    }
    await O.ctx.close();
  }
}

report.finishedAt = new Date().toISOString();
fs.writeFileSync(path.join(qa, 'report.json'), JSON.stringify(report, null, 2));
console.log('\nReport written to docs/qa/report.json');
await browser.close();
