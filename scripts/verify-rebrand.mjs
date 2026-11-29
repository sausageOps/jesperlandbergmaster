// Post-hydration verification for the rebrand.
//
// Static HTML proves nothing here: Vue re-renders the pill, the tag list and the
// contact list from JS, so this drives a real browser, waits for hydration, and
// inspects the live DOM. Every assertion is a fact about the rendered page.

import { chromium } from 'playwright';

const EXEC = '/tmp/chrome/chromium';
const BASE = 'http://127.0.0.1:3000';
const NO_GL = ['--no-sandbox'];

const results = [];
const check = (ok, label, detail = '') => {
  results.push({ ok, label, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  — ${detail}` : ''}`);
};

const browser = await chromium.launch({
  executablePath: EXEC,
  args: NO_GL,
  env: { ...process.env, LD_LIBRARY_PATH: ['/tmp/chrome/libs/lib', '/tmp/chrome/fonts/fonts', process.env.LD_LIBRARY_PATH || ''].filter(Boolean).join(':') },
});

const EXTERNAL = (href) =>
  /^https?:\/\//i.test(href) && !href.includes('127.0.0.1') && !href.includes('localhost')
  || href.startsWith('mailto:');

async function auditPage(path, { pills = 0, tags = 0 } = {}) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const navigations = [];
  page.on('popup', (p) => navigations.push('popup:' + p.url()));
  page.on('framenavigated', (f) => {
    if (f === page.mainFrame()) navigations.push('nav:' + f.url());
  });
  // Fail fast if anything tries to leave the origin.
  let blocked = [];
  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (EXTERNAL(u)) { blocked.push(u); return route.abort(); }
    return route.continue();
  });

  await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 45000 });
  // hydration: wait for the runtime to mount
  await page.waitForFunction(() => !!window.__NUXT__ || !!document.querySelector('#__nuxt'), null, { timeout: 20000 })
    .catch(() => {});
  await page.waitForTimeout(2500);

  // A blank-WebGL environment makes the app throw into its error boundary, which
  // would make every DOM assertion below vacuously pass. Refuse to report on a
  // page whose real markup never mounted.
  const mounted = await page.evaluate(() => ({
    error: document.body.innerText.startsWith('Something went wrong'),
    roots: document.querySelectorAll('[data-gl]').length,
  }));
  if (mounted.error || mounted.roots === 0) {
    check(false, `${path} runtime mounted (hydration observable)`,
      `error-boundary=${mounted.error} data-gl-nodes=${mounted.roots}`);
    await ctx.close();
    return { title: '' , skipped: true };
  }

  const title = await page.title();

  // 1. live outbound anchors anywhere in the hydrated DOM
  const outbound = await page.$$eval('a[href]', (as) =>
    as.map((a) => a.getAttribute('href')).filter((h) => h && !h.startsWith('/') && !h.startsWith('#')));
  check(outbound.length === 0, `${path} no external hrefs after hydration`,
    outbound.length ? outbound.slice(0, 4).join(', ') : '');

  // 2. pills: present, styled, inert
  if (pills) {
    const pillInfo = await page.$$eval('[data-gl="pill"]', (els) =>
      els.map((el) => ({
        tag: el.tagName,
        cls: el.className,
        href: el.getAttribute('href'),
        disabled: el.getAttribute('aria-disabled'),
        rect: (() => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })(),
        pe: getComputedStyle(el).pointerEvents,
        bg: getComputedStyle(el).backgroundColor,
      })));
    const bad = pillInfo.filter((p) => p.tag === 'A' || p.href);
    check(bad.length === 0, `${path} all ${pillInfo.length} pills are non-anchors`, JSON.stringify(bad.slice(0, 2)));
    const zero = pillInfo.filter((p) => p.rect.w === 0 && p.rect.h === 0);
    check(zero.length === 0, `${path} pills have non-zero box`, JSON.stringify(pillInfo.map((p) => p.rect)));
  }

  // 3. click the CTA pill and prove nothing happens
  if (pills) {
    const before = page.url();
    const beforeN = navigations.length;
    const pill = page.locator('[data-gl="pill"]').last();
    await pill.click({ force: true, timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const after = page.url();
    check(after === before && navigations.length === beforeN, `${path} pill click is inert`,
      `url ${before} -> ${after}, navs +${navigations.length - beforeN}`);
  }

  // 4. /full tags
  if (tags) {
    const tagInfo = await page.$$eval('a,span', (els) =>
      els.filter((el) => /text-18 s:text-30/.test(el.className))
        .map((el) => ({ tag: el.tagName, href: el.getAttribute('href'), text: el.textContent.trim() })));
    const live = tagInfo.filter((t) => t.tag === 'A' && t.href && !t.href.startsWith('/'));
    check(live.length === 0, `${path} ${tagInfo.length} tags, none externally linked`, JSON.stringify(live));
    const internal = tagInfo.filter((t) => t.tag === 'A' && t.href && t.href.startsWith('/'));
    check(internal.length > 0, `${path} internal project tags still navigate`, `${internal.length} anchors`);
  }

  // 5. no outbound requests escaped
  check(blocked.length === 0, `${path} made no external request`, blocked.slice(0, 3).join(', '));

  // 6. identity
  check(!/Jesper Landberg/.test(await page.content()), `${path} no personal name in DOM`, title);

  await ctx.close();
  return { title };
}

await auditPage('/', { pills: 0 });
await auditPage('/newsletter');
await auditPage('/full', { tags: 23, pills: 0 });

const projects = ['nathan-riley', 'casa-di-solare', 'the-lookback', 'book-of-happiness',
  'dogelon-mars', 'gil-huybrecht', 'discoveryland', 'griflan'];
for (const p of projects) await auditPage(`/projects/${p}`, { pills: 1 });

// Socials + email interaction specifically on the home page.
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  const socials = await page.$$eval('span, a', (els) =>
    els.filter((el) => ['Instagram', 'X', 'LinkedIn', 'Contact', 'Email'].includes(el.textContent.trim()))
      .map((el) => ({ tag: el.tagName, href: el.getAttribute('href'), text: el.textContent.trim() })));
  const live = socials.filter((s) => s.tag === 'A' || s.href);
  check(live.length === 0, 'socials/email have no live destination after hydration', JSON.stringify(live));
  check(socials.length > 0, 'socials/email controls are still rendered', `${socials.length} nodes`);

  // clicking Email must not open a mail client or copy silently fail loudly
  const before = page.url();
  await page.locator('text=Email').first().click({ force: true }).catch(() => {});
  await page.waitForTimeout(800);
  check(page.url() === before, 'email click does not navigate', page.url());
  await ctx.close();
}

await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) {
  console.log('\nFAILURES:');
  for (const f of failed) console.log(' -', f.label, f.detail);
  process.exit(1);
}
