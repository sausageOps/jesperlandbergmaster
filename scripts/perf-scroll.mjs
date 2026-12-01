// Home gallery scroll profiling harness.
//
// Measures, per render tick and per second, the work the page actually does
// while the desktop/tablet gallery scrolls:
//   * DOM ancestor walks (closest), layout reads (getBoundingClientRect),
//     computed-style reads and querySelectorAll calls
//   * main-thread script / style-recalc / GC time and long tasks
//   * frame intervals (p50/p95/p99, frames over 33ms and over 50ms)
//   * self time of the shared folio tick and of the home-only hooks
//
// Two modes:
//   --isolate   hide the WebGL scenes so the software rasterizer (headless CI)
//               stops dominating frame intervals. This is the mode that makes
//               main-thread cost visible on a machine without a GPU. It does
//               NOT represent real-GPU frame pacing.
//   (default)   leave the scene visible; use this on a machine with a real GPU.
//
// Usage:
//   npm start &                                  # server on :3000
//   npx playwright install chromium              # once
//   node scripts/perf-scroll.mjs                 # all widths
//   node scripts/perf-scroll.mjs --isolate 1280x800 834x1112
//   BASE=http://127.0.0.1:3000/ node scripts/perf-scroll.mjs
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const isolate = args.includes('--isolate');
const viewports = args.filter(a => /^\d+x\d+$/.test(a)).map(a => a.split('x').map(Number));
const target = (viewports.length ? viewports : [[1280, 800], [1440, 900], [768, 1024], [834, 1112], [390, 844]]).map(([w, h]) => ({ w, h }));
const BASE = process.env.BASE || 'http://127.0.0.1:3000/';
const SCROLL_MS = Number(process.env.SCROLL_MS || 5000);

// Counters are installed before any page script runs and are reset in place
// (never replaced) so the wrappers keep writing to the live object.
const INIT = () => {
  const s = (window.__st = { closest: 0, gbcr: 0, computed: 0, qsa: 0 });
  const wrap = (obj, name, key) => {
    const f = obj[name];
    obj[name] = function (...a) { s[key]++; return f.apply(this, a); };
  };
  wrap(Element.prototype, 'getBoundingClientRect', 'gbcr');
  wrap(Element.prototype, 'closest', 'closest');
  wrap(window, 'getComputedStyle', 'computed');
  wrap(Document.prototype, 'querySelectorAll', 'qsa');
};

const browser = await chromium.launch({ headless: true });
const rows = [];

for (const { w, h } of target) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0, 140)));
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForTimeout(4500);

  // Expose the folio so the shared tick can be timed, and (in isolate mode)
  // take the WebGL scenes out of the frame budget.
  const hooks = await page.evaluate((isolate) => {
    const app = document.querySelector('#__nuxt')?.__vue_app__;
    const root = app?._instance?.subTree;
    let folio = window.__folio || null;
    if (!folio && root) {
      // fall back: search component instances for the injected $folio provide
      const seen = new Set();
      const walk = inst => {
        if (!inst || seen.has(inst) || folio) return;
        seen.add(inst);
        for (const k of Reflect.ownKeys(inst.provides || {})) {
          const v = inst.provides[k];
          if (v && v.cards && v.tick && v.core) { folio = v; return; }
        }
        const visit = v => {
          if (!v || folio) return;
          if (v.component) walk(v.component);
          if (Array.isArray(v.children)) v.children.forEach(visit);
        };
        visit(inst.subTree);
      };
      walk(app._instance);
    }
    if (!folio) return { ok: false };
    window.__folio = folio;
    window.__ticks = 0;
    window.__hook = { pose: 0, titles: 0, pill: 0, env: 0 };
    const ft = folio.tick.bind(folio);
    folio.tick = (...a) => { window.__ticks++; return ft(...a); };
    for (const [key, name] of [['pose', 'cardPose'], ['titles', 'syncTitles'], ['pill', 'syncPill'], ['env', 'syncEnv']]) {
      if (typeof folio[name] !== 'function') continue;
      const f = folio[name].bind(folio);
      folio[name] = (...a) => { const t = performance.now(); const r = f(...a); window.__hook[key] += performance.now() - t; return r; };
    }
    if (isolate) { folio.core.scene.visible = false; folio.core.over.visible = false; }
    return { ok: true, small: !!folio.ctx.$resize.small };
  }, isolate);
  if (!hooks.ok) { console.log(`${w}x${h}: could not reach the folio (page not ready)`); await ctx.close(); continue; }
  await page.waitForTimeout(600);

  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));

  await page.evaluate(() => {
    Object.assign(window.__st, { closest: 0, gbcr: 0, computed: 0, qsa: 0 });
    window.__ticks = 0;
    window.__hook = { pose: 0, titles: 0, pill: 0, env: 0 };
  });
  const m0 = await metrics();
  await cdp.send('Profiler.start');
  const framesP = page.evaluate(ms => new Promise(res => {
    const fr = [], lt = []; let last = performance.now(); const t0 = last;
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) lt.push(e.duration); }).observe({ entryTypes: ['longtask'] }); } catch {}
    const loop = t => { fr.push(t - last); last = t; if (t - t0 < ms) requestAnimationFrame(loop); else res({ fr, lt }); };
    requestAnimationFrame(loop);
  }), SCROLL_MS);

  const t0 = Date.now();
  while (Date.now() - t0 < SCROLL_MS) {
    await page.mouse.wheel(0, 110).catch(() => {});
    await new Promise(r => setTimeout(r, 16));
  }
  const { fr, lt } = await framesP;
  const m1 = await metrics();
  const { profile } = await cdp.send('Profiler.stop');
  const state = await page.evaluate(() => ({ st: { ...window.__st }, ticks: window.__ticks, hook: { ...window.__hook } }));

  const byId = new Map(profile.nodes.map(n => [n.id, n]));
  let gc = 0;
  for (let i = 0; i < profile.samples.length; i++) {
    const n = byId.get(profile.samples[i]);
    if (n && n.callFrame.functionName === '(garbage collector)') gc += Math.max(0, profile.timeDeltas[i] || 0);
  }
  const secs = SCROLL_MS / 1000;
  const intervals = fr.filter(x => x > 0 && x < 2000).sort((a, b) => a - b);
  const q = p => +(intervals[Math.floor(p * (intervals.length - 1))] || 0).toFixed(1);
  const ticks = state.ticks || 1;
  rows.push({
    viewport: `${w}x${h}`,
    path: hooks.small ? 'mobile (<=649px)' : 'desktop/tablet (>=650px)',
    isolated: isolate,
    ticks,
    fps: +(fr.length / secs).toFixed(1),
    frameP50: q(0.5), frameP95: q(0.95), frameP99: q(0.99),
    over33ms: intervals.filter(x => x > 33).length,
    over50ms: intervals.filter(x => x > 50).length,
    longTasks: lt.length,
    longTaskMs: +lt.reduce((a, b) => a + b, 0).toFixed(1),
    scriptMsPerSec: +(((m1.ScriptDuration - m0.ScriptDuration) * 1000) / secs).toFixed(1),
    styleRecalcMsPerSec: +(((m1.RecalcStyleDuration - m0.RecalcStyleDuration) * 1000) / secs).toFixed(1),
    gcMsPerSec: +(gc / 1000 / secs).toFixed(2),
    closestPerTick: +(state.st.closest / ticks).toFixed(2),
    gbcrPerTick: +(state.st.gbcr / ticks).toFixed(2),
    computedPerTick: +(state.st.computed / ticks).toFixed(2),
    qsaPerTick: +(state.st.qsa / ticks).toFixed(2),
    hookMsPose: +(state.hook.pose / ticks).toFixed(3),
    hookMsTitles: +(state.hook.titles / ticks).toFixed(3),
    hookMsPill: +(state.hook.pill / ticks).toFixed(3),
    hookMsEnv: +(state.hook.env / ticks).toFixed(3),
    errors: errors.slice(0, 2),
  });
  await ctx.close();
}

await browser.close();
console.table(rows);
console.log('\nclosest/tick, gBCR/tick and script ms/sec are the numbers a scroll-path');
console.log('change should move. Frame intervals are only meaningful with a real GPU');
console.log('(or with --isolate, where they show main-thread hitches, not GPU pacing).');
