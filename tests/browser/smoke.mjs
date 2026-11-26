// Browser smoke test. Serves the repo (or uses BASE_URL for a deployed site),
// opens every applet standalone page in both languages and every course route
// in the shell, presses Start, checks for console errors, that the canvas
// changed, that the live-equation panel and the theory rendered. Saves one
// screenshot per applet and of the course. Usage: node tests/browser/smoke.mjs [slug ...]
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
import { readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const PORT = Number(process.env.SMOKE_PORT || 8123);
const BASE = (process.env.BASE_URL || `http://127.0.0.1:${PORT}`).replace(/\/$/, '');
const root = new URL('../../', import.meta.url).pathname;
const slugs = process.argv.slice(2).length ? process.argv.slice(2)
  : readdirSync(`${root}applets`).filter((d) => !d.startsWith('_') && existsSync(`${root}applets/${d}/index.html`));
const { REGISTRY, SECTIONS, PAGES } = await import(`${root}lib/registry.js`);

const server = process.env.BASE_URL ? null
  : spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));

const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: exe, headless: true });
let failures = 0;
const canvasHash = (page) => page.evaluate(() => [...document.querySelectorAll('canvas')].map((c) => c.toDataURL().length + ':' + c.toDataURL().slice(-64)).join('|'));
const md5 = (s) => createHash('md5').update(s).digest('hex');

// Run the standard checks on a page where an applet is visible.
async function exercise(page, label, errors, { screenshot } = {}) {
  await page.waitForSelector('button.primary', { timeout: 15000 });
  await page.waitForTimeout(300);
  const before = await canvasHash(page);
  await page.click('button.primary');
  await page.waitForTimeout(1200);
  const after = await canvasHash(page);
  const changed = md5(before) !== md5(after);
  let theoryText = '';
  const hasSections = await page.$('.theory-sections');
  if (hasSections) {
    await page.waitForSelector('.theory-sections details.sec', { timeout: 15000 }).catch(() => {});
    theoryText = await page.$eval('.theory-sections', (el) => el.textContent.trim().slice(0, 60)).catch(() => '');
  } else {
    await page.click('button[data-tab="theory"]');
    await page.waitForTimeout(1500);
    theoryText = await page.$eval('#theory .theory', (el) => el.textContent.trim().slice(0, 60)).catch(() => '');
  }
  const hasEq = (await page.$('.liveeq')) != null;
  const eqRendered = hasEq ? (await page.$('.liveeq .katex')) != null : true;
  const ok = errors.length === 0 && changed && theoryText.length > 0 && eqRendered;
  if (!ok) failures++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label} canvasChanged=${changed} errors=${errors.length} liveeq=${hasEq ? (eqRendered ? 'katex' : 'fallback') : 'none'} theory="${theoryText.replace(/\s+/g, ' ')}"`);
  for (const e of errors) console.log(`      ${e}`);
  if (screenshot && !process.env.BASE_URL) {
    if (!hasSections) { await page.click('button[data-tab="sim"]'); await page.waitForTimeout(300); }
    await page.screenshot({ path: screenshot, fullPage: true });
  }
}

// Standalone pages.
for (const slug of slugs) {
  for (const lang of ['es', 'en']) {
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    try {
      await page.goto(`${BASE}/applets/${slug}/index.html?lang=${lang}`, { waitUntil: 'networkidle' });
      const title = await page.title();
      await exercise(page, `${slug} [${lang}] title="${title}"`, errors, { screenshot: lang === 'es' ? `${root}docs/screenshots/${slug}.png` : null });
    } catch (e) { failures++; console.log(`FAIL ${slug} [${lang}] ${e.message}`); }
    await page.close();
  }
}

// Course shell: home, then every registered route in one page (tests destroy/mount).
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
  const links = await page.$$eval('#sidebar a[data-slug]', (a) => new Set(a.map((x) => x.dataset.slug)).size);
  await page.waitForTimeout(600);
  const hero = (await page.$('.hero canvas')) != null;
  const homeOk = errors.length === 0 && links === REGISTRY.length && (await page.$('.home')) != null && hero;
  console.log(`${homeOk ? 'OK  ' : 'FAIL'} course home links=${links}/${REGISTRY.length} hero=${hero} errors=${errors.length}`);
  if (!homeOk) failures++;
  for (const p of PAGES) {
    errors.length = 0;
    await page.evaluate((h) => { location.hash = h; }, `#/${p.id}`);
    await page.waitForSelector('article.page h1, article.page h2', { timeout: 20000 }).catch(() => {});
    const txt = await page.$eval('article.page', (el) => el.textContent.trim().length).catch(() => 0);
    const ok = errors.length === 0 && txt > 200;
    console.log(`${ok ? 'OK  ' : 'FAIL'} course page #/${p.id} chars=${txt} errors=${errors.length}`); if (!ok) failures++;
  }
  for (const s of SECTIONS) {
    errors.length = 0;
    await page.evaluate((h) => { location.hash = h; }, `#/s/${s.id}`);
    await page.waitForSelector('.section-index', { timeout: 10000 }).catch(() => {});
    const n = await page.$$eval('.section-index a.card', (a) => a.length).catch(() => -1);
    const ok = errors.length === 0 && n >= 0;
    console.log(`${ok ? 'OK  ' : 'FAIL'} course section #/s/${s.id} cards=${n} errors=${errors.length}`); if (!ok) failures++;
  }
  const routes = REGISTRY.filter((r) => !slugs.length || process.argv.length <= 2 || slugs.includes(r.slug));
  for (const r of routes) {
    errors.length = 0;
    try {
      await page.evaluate((h) => { location.hash = h; }, `#/${r.slug}`);
      await page.waitForSelector(`#sidebar a[data-slug="${r.slug}"][aria-current="page"]`, { timeout: 10000 });
      await exercise(page, `course #/${r.slug}`, errors, { screenshot: r.slug === routes[0].slug ? `${root}docs/screenshots/course.png` : null });
      if (r.slug === routes[0].slug && !process.env.BASE_URL) { await page.evaluate(() => { location.hash = '#/'; }); await page.waitForSelector('.hero canvas'); await page.waitForTimeout(900); await page.screenshot({ path: `${root}docs/screenshots/home.png`, fullPage: true }); }
    } catch (e) { failures++; console.log(`FAIL course #/${r.slug} ${e.message}`); }
  }
  // Mobile layout: sidebar hidden until toggled.
  await page.setViewportSize({ width: 420, height: 800 });
  await page.waitForTimeout(300);
  const hidden = await page.$eval('#sidebar', (el) => getComputedStyle(el).display === 'none');
  await page.click('#nav-toggle');
  const shown = await page.$eval('#sidebar', (el) => getComputedStyle(el).display !== 'none');
  console.log(`${hidden && shown ? 'OK  ' : 'FAIL'} mobile nav hidden=${hidden} toggled=${shown}`);
  if (!(hidden && shown)) failures++;
  await page.click('#nav-toggle');
  // Mobile layout: no horizontal overflow anywhere (home, course pages, sections,
  // every experiment with its theory open). html/body do not clip overflow, so
  // this measures what the reader would actually have to scroll.
  const overflow = () => page.evaluate(() => {
    document.querySelectorAll('details').forEach((d) => { d.open = true; });
    return Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth;
  });
  await page.evaluate(() => { location.hash = '#/'; }); await page.waitForSelector('.hero canvas'); await page.waitForTimeout(600);
  const ovHome = await overflow();
  if (!process.env.BASE_URL) await page.screenshot({ path: `${root}docs/screenshots/mobile-home.png`, fullPage: true });
  const wide = [];
  const mobileRoutes = [...PAGES.map((p) => p.id), ...SECTIONS.map((s) => `s/${s.id}`), ...routes.map((r) => r.slug)];
  for (const h of mobileRoutes) {
    await page.evaluate((x) => { location.hash = x; }, `#/${h}`);
    await page.waitForTimeout(900);
    const ov = await overflow();
    if (h === routes[0].slug && !process.env.BASE_URL) await page.screenshot({ path: `${root}docs/screenshots/mobile-experiment.png`, fullPage: true });
    if (ov > 0) wide.push(`${h}(+${ov}px)`);
  }
  const okOv = ovHome <= 0 && wide.length === 0;
  console.log(`${okOv ? 'OK  ' : 'FAIL'} mobile overflow home=${ovHome}px routes=${mobileRoutes.length} wide=[${wide.join(' ')}]`);
  if (!okOv) failures++;
  await page.close();
}
// Predict-first mode and CSV export, and every type-B/C experiment draws a theory layer.
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  const slugsBC = []; const noTheory = [];
  await page.goto(`${BASE}/index.html#/`, { waitUntil: 'networkidle' });
  const allRoutes = REGISTRY.filter((r) => slugs.includes(r.slug) || !process.argv.slice(2).length);
  const theoryRoutes = allRoutes.length ? allRoutes : REGISTRY.slice(0, 1);
  for (const r of theoryRoutes) {
    await page.evaluate((h) => { location.hash = h; }, `#/${r.slug}`);
    await page.waitForSelector('button.primary', { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => {
      const kind = document.querySelector('.eq-kind')?.className.match(/kind-(\w)/)?.[1] ?? null;
      document.querySelector('.loopctl button.primary')?.click();
      return kind;
    });
    await page.waitForTimeout(900);
    const countCalls = () => page.evaluate(() => [...document.querySelectorAll('canvas.plot')].reduce((a, c) => a + (c.__plot?.theoryCalls ?? 0), 0));
    let calls = await countCalls();
    // Some experiments show their theory in a secondary view: try every option of every selector.
    if (calls === 0) {
      const nsel = await page.evaluate(() => document.querySelectorAll('.params select').length);
      for (let k = 0; k < nsel && calls === 0; k++) {
        const vals = await page.evaluate((k) => [...document.querySelectorAll('.params select')[k].options].map((o) => o.value), k);
        for (const v of vals) {
          await page.evaluate(([k, v]) => { const s = document.querySelectorAll('.params select')[k]; s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]);
          await page.waitForTimeout(500); calls = await countCalls(); if (calls > 0) break;
        }
      }
    }
    if (info === 'b' || info === 'c') { slugsBC.push(r.slug); if (calls === 0) noTheory.push(r.slug); }
  }
  const okT = noTheory.length === 0;
  console.log(`${okT ? 'OK  ' : 'FAIL'} theory layer in B/C experiments ${slugsBC.length - noTheory.length}/${slugsBC.length} missing=[${noTheory.join(' ')}]`);
  if (!okT) failures++;
  // predict-first round trip
  const slug = theoryRoutes[0].slug;
  await page.evaluate(() => localStorage.setItem('predict-first', '1'));
  await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(200);
  await page.evaluate((h) => { location.hash = h; }, `#/${slug}`);
  await page.waitForSelector('.predict-box button.reveal', { timeout: 15000 });
  const hiddenBefore = await page.evaluate(() => document.querySelector('.liveeq')?.classList.contains('theory-hidden'));
  await page.fill('.predict-box textarea', 'Mi predicción de prueba');
  await page.click('.predict-box button.reveal'); await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({ hidden: document.querySelector('.liveeq')?.classList.contains('theory-hidden'), kept: document.querySelector('.predict-box textarea')?.readOnly === true }));
  await page.evaluate(() => localStorage.setItem('predict-first', '0'));
  const okP = hiddenBefore === true && after.hidden === false && after.kept === true;
  console.log(`${okP ? 'OK  ' : 'FAIL'} predict-first hiddenBefore=${hiddenBefore} revealed=${!after.hidden} predictionKept=${after.kept}`);
  if (!okP) failures++;
  // CSV download from the first plot with axes
  await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(200);
  await page.evaluate((h) => { location.hash = h; }, `#/${slug}`);
  await page.waitForSelector('button.csv:not([hidden])', { timeout: 15000 });
  await page.click('.loopctl button.primary'); await page.waitForTimeout(800);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('button.csv:not([hidden])')]);
  const { readFileSync } = await import('node:fs');
  const text = readFileSync(await dl.path(), 'utf8');
  const rows = text.split('\n').filter((l) => /^\d+,(datos|teoria),/.test(l)).length;
  const okC = /serie,capa,tipo,color,x,y/.test(text) && rows > 0 && errors.length === 0;
  console.log(`${okC ? 'OK  ' : 'FAIL'} csv file=${dl.suggestedFilename()} rows=${rows} errors=${errors.length}`);
  if (!okC) failures++;
  await page.close();
}
// Analytics: no request ever reaches GoatCounter from tests; with the ?gctest hook and a stubbed
// count.js, the wiring sends one page view per route and the two events, each once per visit.
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  let real = 0;
  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith('https://gc.zgo.at/count.js')) return route.fulfill({ contentType: 'application/javascript', body: 'window.__gc = []; window.goatcounter.count = (o) => window.__gc.push(o);' });
    if (/goatcounter\.com|gc\.zgo\.at/.test(u)) { real++; return route.abort(); }
    return route.continue();
  });
  const slug = REGISTRY[0].slug;
  await page.goto(`${BASE}/index.html?gctest=1#/`, { waitUntil: 'networkidle' });
  await page.evaluate((h) => { location.hash = h; }, `#/${slug}`);
  await page.waitForSelector('button.primary'); await page.waitForSelector('.theory-sections details.sec summary', { timeout: 15000 });
  await page.click('button.primary'); await page.click('button.primary');
  const q = page.locator('.theory-sections details.sec > summary').nth(3);
  await q.click(); await q.click(); await q.click();
  await page.evaluate(() => { location.hash = '#/s/dc'; }); await page.waitForTimeout(500);
  const calls = await page.evaluate(() => window.__gc || []);
  const paths = calls.map((c) => `${c.event ? 'E ' : 'P '}${c.path}`);
  const want = ['P /curso/', `P /curso/${slug}`, `E iniciar/${slug}`, 'P /curso/s/dc'];
  const theory = calls.filter((c) => c.event && c.path.startsWith(`teoria/${slug}/`));
  const okA = want.every((w) => paths.includes(w)) && paths.filter((p) => p === `E iniciar/${slug}`).length === 1 && theory.length === 1 && real === 0;
  // and the normal (automated) browser sends nothing at all
  const plain = await browser.newPage();
  let sent = 0; plain.on('request', (r) => { if (/goatcounter|gc\.zgo\.at/.test(r.url())) sent++; });
  await plain.goto(`${BASE}/index.html#/${slug}`, { waitUntil: 'networkidle' }); await plain.close();
  const ok = okA && sent === 0;
  console.log(`${ok ? 'OK  ' : 'FAIL'} analytics calls=[${paths.join(', ')}] real=${real} sentByAutomatedBrowser=${sent}`);
  if (!ok) failures++;
  await page.close();
}
await browser.close();
server?.kill();
process.exit(failures ? 1 : 0);
