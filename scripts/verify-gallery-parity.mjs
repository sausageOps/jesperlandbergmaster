// Controlled runtime comparison of the mobile depth field and desktop rigid
// tangent planes. Run after `npm start`: npm run build && node scripts/verify-gallery-parity.mjs
// Set CHROMIUM_PATH when using a non-Playwright browser executable.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.GALLERY_URL || 'http://127.0.0.1:3000';
const launch = { headless: true };
if (process.env.CHROMIUM_PATH) {
  launch.executablePath = process.env.CHROMIUM_PATH;
  launch.args = ['--no-sandbox', '--no-zygote', '--in-process-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
}
const browser = await chromium.launch(launch);
try {
  async function open(width, height) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.goto(base, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$folio?.cards?.length === 8, null, { timeout: 60000 });
    return page;
  }
  const mobile = await open(390, 844);
  // Read the actual mobile controller's folio response, rather than duplicating
  // its velocity constants in the desktop assertion.
  const mobileReference = await mobile.evaluate(() => {
    const folio = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$folio;
    const saved = [folio.bulge, folio.bulgeH, folio.scrollV];
    const result = [-300, 0, 300].map(delta => {
      folio.setScroll(delta);
      return { delta, amplitude: folio.bulge * 1.3, halfHeight: folio.sheet().H };
    });
    [folio.bulge, folio.bulgeH, folio.scrollV] = saved;
    return result;
  });
  await mobile.close();
  const all = [];
  for (const width of [768, 834, 1024, 1280, 1440, 1920]) {
    const page = await open(width, 900);
    const result = await page.evaluate(() => {
      const folio = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$folio;
      const probes = [];
      for (const slug of ['nathan-riley', 'dogelon-mars', 'griflan']) {
        const card = folio.cards.find(item => item.slug === slug);
        const element = card.el, original = element._vrect;
        const actual = element.getBoundingClientRect();
        try {
          for (const normalizedY of [-0.6, 0, 0.6]) {
            const top = (1 - normalizedY) * innerHeight / 2 - actual.height / 2;
            element._vrect = { left: actual.left, top, width: actual.width, height: actual.height, right: actual.right, bottom: top + actual.height };
            for (const delta of [-300, 0, 300]) {
              folio.desktopColumnDelta(delta);
              const pose = folio.cardPose(element);
              const angle = 2 * Math.atan2(pose.quat.x, pose.quat.w);
              probes.push({ slug, normalizedY, delta, depth: pose.pos.z, angle, flat: pose.sheet === null, dent: card.mesh.material.uniforms.u_dent.value });
            }
          }
        } finally {
          element._vrect = original;
        }
      }
      folio.desktopColumnDelta(0);
      return { halfHeight: folio.sheet().H, probes };
    });
    for (const sample of result.probes) {
      const reference = mobileReference.find(x => x.delta === sample.delta);
      assert.ok(Math.abs(result.halfHeight - reference.halfHeight) < 1e-9, 'camera half-height differs');
      const expectedDepth = reference.amplitude * (1 - sample.normalizedY ** 2);
      const expectedAngle = Math.atan(-2 * reference.amplitude * sample.normalizedY / reference.halfHeight);
      assert.ok(Math.abs(sample.depth - expectedDepth) < 1e-8, `${width}/${sample.slug}: depth mismatch`);
      assert.ok(Math.abs(sample.angle - expectedAngle) < 1e-8, `${width}/${sample.slug}: angle mismatch`);
      assert.ok(sample.flat && sample.dent === 0, `${width}/${sample.slug}: card deformation enabled`);
    }
    all.push({ width, checked: result.probes.length });
    await page.close();
  }
  console.log(JSON.stringify({ mobileReference, desktop: all }, null, 2));
} finally {
  await browser.close();
}
