// T21: record the live site at 1920 x 1080 as screencast frames, with scene marks for the cut.
// Usage: node scripts/video/record.mjs <take-dir> [url]   (see README.md)
// Scenes are recorded in the order 1, 2, 3, 4, 5, 7, 8, 6: scene 6 needs its own plot, so it comes last
// and the cut puts it back in place.
import fs from 'node:fs';
// As in tests/live-break-it.mjs: PLAYWRIGHT_MODULE points at Playwright if it is not installed here,
// GM_CHROME at a Chrome binary (Playwright's own Chromium otherwise).
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const OUT = process.argv[2];
const URL = process.argv[3] ?? 'https://arka-dutta-28.github.io/general-machines-build/';
fs.rmSync(`${OUT}/frames`, { recursive: true, force: true });
fs.mkdirSync(`${OUT}/frames`, { recursive: true });
fs.mkdirSync(`${OUT}/callouts`, { recursive: true });

// GPU flags for Linux with an NVIDIA card (60 fps). Without a GPU, GM_GL=swiftshader renders on the CPU at about 20 fps.
const gl = process.env.GM_GL === 'swiftshader' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  : ['--enable-gpu', '--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ executablePath: process.env.GM_CHROME, headless: true, args: gl });
// 2x pixels: the screencast still comes at 1920 x 1080, and the callout crops come out sharp.
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
const page = await context.newPage();
const log = { errors: [], console: [], states: {} };
page.on('pageerror', (e) => log.errors.push(e.message));
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && log.console.push(`${m.type()}: ${m.text().slice(0, 160)}`));

await page.addInitScript(() => {
  localStorage.setItem('gm-guide', 'seen'); // the first-visit guide stays closed
  // Recording aid only: keep a handle on MapLibre's map (the live build does not expose it), for a
  // smooth camera and for turning plot coordinates into screen points.
  Object.defineProperty(Object.prototype, '_container', {
    configurable: true,
    get() { return undefined; },
    set(v) {
      Object.defineProperty(this, '_container', { value: v, writable: true, configurable: true, enumerable: true });
      if (typeof this.easeTo === 'function' && typeof this.project === 'function' && !window.__map) window.__map = this;
    },
  });
  // Headless Chrome draws no pointer: an arrow that follows the mouse, and a ring on each press.
  addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('div');
    c.innerHTML = '<svg width="30" height="30" viewBox="0 0 30 30"><path d="M4 3 L4 24 L9.6 18.6 L13.5 27.4 L17 25.9 L13.2 17.2 L21 17 Z" fill="#fff" stroke="#111" stroke-width="1.7" stroke-linejoin="round"/></svg>';
    Object.assign(c.style, { position: 'fixed', left: 0, top: 0, width: '30px', height: '30px', pointerEvents: 'none', zIndex: 2147483647,
      transform: 'translate(-200px,-200px)', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.35))' });
    document.body.append(c);
    addEventListener('mousemove', (e) => { c.style.transform = `translate(${e.clientX - 4}px, ${e.clientY - 3}px)`; }, true);
    window.__ripple = (x, y) => {
      const r = document.createElement('div');
      Object.assign(r.style, { position: 'fixed', left: `${x - 18}px`, top: `${y - 18}px`, width: '36px', height: '36px', borderRadius: '50%',
        border: '3px solid rgba(11,114,133,.85)', pointerEvents: 'none', zIndex: 2147483646 });
      document.body.append(r);
      r.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 500, easing: 'ease-out' }).onfinish = () => r.remove();
    };
    addEventListener('mousedown', (e) => window.__ripple(e.clientX, e.clientY), true);
    window.__cursor = (on) => { c.style.display = on ? '' : 'none'; };
  });
});

const sleep = (ms) => page.waitForTimeout(ms);
let pos = [960, 540];
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
async function glide(x, y, ms = 700) {
  const [x0, y0] = pos;
  const t0 = Date.now();
  for (;;) {
    const t = Math.min(1, (Date.now() - t0) / ms);
    const k = ease(t);
    await page.mouse.move(x0 + (x - x0) * k, y0 + (y - y0) * k);
    if (t >= 1) break;
    await sleep(10);
  }
  pos = [x, y];
}
async function click(x, y, ms = 700, name) {
  await glide(x, y, ms);
  await sleep(140);
  if (name) mark(name); // an action the narration can start on, at mouse-down (the ripple)
  await page.mouse.down();
  await sleep(70);
  await page.mouse.up();
}
const centre = async (sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const clickEl = async (sel, ms, name) => click(...(await centre(sel)), ms, name);
async function glideTo(loc, ms) {
  if (!(await loc.count())) return void log.errors.push(`missing ${loc}`);
  const b = await loc.first().boundingBox();
  await glide(b.x + b.width / 2, b.y + b.height / 2, ms);
}
const P = (ll) => page.evaluate((ll) => { const m = window.__map, r = m.getContainer().getBoundingClientRect(), q = m.project(ll); return [q.x + r.left, q.y + r.top]; }, ll);
const U = (xy) => page.evaluate(([x, y]) => { const m = window.__map, r = m.getContainer().getBoundingClientRect(), q = m.unproject([x - r.left, y - r.top]); return [q.lng, q.lat]; }, xy);
const idle = () => page.evaluate(() => new Promise((ok) => {
  const m = window.__map;
  if (m.loaded() && m.areTilesLoaded() && !m.isMoving()) return ok();
  m.once('idle', ok);
  setTimeout(ok, 10_000);
}));
const camera = (opts) => page.evaluate((o) => new Promise((ok) => {
  const m = window.__map;
  m.once('moveend', ok);
  m.easeTo({ ...o, easing: (t) => (1 - Math.cos(Math.PI * t)) / 2 });
}), opts);
const settled = () => page.waitForFunction(() => document.getElementById('status').hidden && /m²/.test(document.getElementById('max-gfa').textContent), null, { timeout: 30_000 });
const state = (name) => page.evaluate(() => ({
  gfa: document.getElementById('max-gfa').textContent, height: document.getElementById('env-height').textContent,
  width: document.getElementById('road-width').value, side: document.getElementById('road-edge').value, area: document.getElementById('plot-area').textContent,
  warn: document.getElementById('zone-warn').hidden ? '' : document.getElementById('zone-warn').textContent,
  cap: document.getElementById('gfa-cap').textContent.slice(0, 80), cuts: [...document.querySelectorAll('#cuts [data-rule]')].map((e) => e.dataset.rule).join(','),
  type: document.getElementById('building-type').value,
  open: document.querySelector('#cuts [data-rule="open-space"]')?.innerText.replace(/\s+/g, ' ').slice(0, 40),
  stops: [...document.querySelectorAll('#design p.hint')].map((p) => p.textContent).find((t) => /Stops at FAR/.test(t))?.slice(0, 60),
})).then((s) => { log.states[name] = s; });
const marks = [];
const mark = (name) => marks.push([name, Date.now() / 1000]);
// A zoom-in callout: mark the time, then a sharp screenshot of each panel region it shows.
// part: { sel, text (measure the text, not the box), match (text the element must contain), maxWidth, pad }
const callouts = [];
async function callout(name, parts) {
  mark(name);
  const files = [];
  for (const [i, part] of parts.entries()) {
    const r = await page.evaluate(({ sel, text, match }) => {
      let [L, T, R, B] = [1e9, 1e9, -1e9, -1e9];
      for (const el of document.querySelectorAll(sel)) {
        if (match && !el.textContent.includes(match)) continue;
        let b = el.getBoundingClientRect();
        if (text) { const range = document.createRange(); range.selectNodeContents(el); b = range.getBoundingClientRect(); }
        [L, T, R, B] = [Math.min(L, b.left), Math.min(T, b.top), Math.max(R, b.right), Math.max(B, b.bottom)];
      }
      return L > R ? null : { x: L, y: T, width: R - L, height: B - T };
    }, part);
    if (!r) { log.errors.push(`callout ${name}: nothing at ${part.sel}`); continue; }
    const pad = part.pad ?? 8;
    const clip = { x: r.x - pad, y: r.y - pad, width: Math.min(part.maxWidth ?? 1e9, r.width) + 2 * pad, height: r.height + 2 * pad };
    const file = `callouts/${name}-${i}.png`;
    await page.screenshot({ path: `${OUT}/${file}`, clip });
    files.push(file);
  }
  callouts.push([name, files]);
}
const HEADLINE = { sel: '.stats .lead dt, #max-gfa', text: true };

// Screencast: every frame to disk with its time; only kept while `recording`.
const cdp = await context.newCDPSession(page);
const frames = [];
let recording = false;
const writes = [];
cdp.on('Page.screencastFrame', (f) => {
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  if (!recording) return;
  const file = `frames/${String(frames.length + 1).padStart(6, '0')}.jpg`;
  frames.push([file, f.metadata.timestamp, Date.now() / 1000]);
  writes.push(fs.promises.writeFile(`${OUT}/${file}`, Buffer.from(f.data, 'base64')));
});

// --- Setup, not recorded ---
await page.goto(URL);
await settled();
await idle();
await sleep(1500);
await page.locator('#legend summary').click(); // fold the key: the captions sit where it was
// The new plot (scene 2), planned in screen points of the first view: just inside ย.10-4, south of
// the demo plot's road, with a notch so it is concave.
// Drawn 1.25 times the first sketch about its middle (about 6,800 m²), so open space still takes some
// ground at a 20 m road and lights up in scene 4.
const sketch = [[795, 542], [925, 583], [851, 635], [803, 620], [770, 643], [680, 622]];
const mid = sketch.reduce(([x, y], [a, b]) => [x + a / 6, y + b / 6], [0, 0]);
const plotA = [];
for (const [x, y] of sketch) plotA.push(await U([mid[0] + 1.25 * (x - mid[0]), mid[1] + 1.25 * (y - mid[1])]));
const insideA = await U([810, 580]);
const soi31 = [[100.567373, 13.73975], [100.567450, 13.74020], [100.567866, 13.74020], [100.567789, 13.73975]];
const home = await page.evaluate(() => { const c = window.__map.getCenter(); return [c.lng, c.lat]; });
await page.evaluate(() => window.__cursor(false));
// The hook starts close, the allowed space filling the middle third, and pulls back to the first view.
await camera({ center: home, zoom: 18, bearing: -50, pitch: 58, offset: [0, 140], duration: 0 });
await idle();
await sleep(800);
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
recording = true;
await sleep(500);

// 1. Hook: the demo plot among the real buildings, the camera orbiting slowly back to the first view.
mark('s1');
await camera({ center: home, zoom: 17.3, bearing: -25, pitch: 55, offset: [0, 0], duration: 6000 });
await state('s1');
mark('s1e');

// 2. Draw a concave six-corner plot; the allowed space appears as it closes.
await page.mouse.move(700, 330);
pos = [700, 330];
await page.evaluate(() => window.__cursor(true));
mark('s2');
await clickEl('#draw-new', 900, 's2-new');
await sleep(500);
for (const [i, ll] of plotA.entries()) { await click(...(await P(ll)), 620, `s2-corner${i + 1}`); await sleep(180); }
await click(...(await P(plotA[0])), 620, 's2-close'); // the first corner again closes the plot
await sleep(1300);
await clickEl('#banner-done', 800, 's2-done');
await settled();
mark('s2-space');
await sleep(1400);
await state('s2');
mark('s2e');

// 3. Road width 8 -> 12 -> 20 m: the high-rise cap comes and goes, the height slope moves.
mark('s3');
await clickEl('#road-width', 900, 's3-field');
await page.keyboard.press('Control+a');
await page.keyboard.type('8');
await settled();
await callout('c3-cap', [{ sel: '#cuts [data-rule="class-cap"]', pad: 1 }]);
await sleep(2300);
await state('s3-8');
mark('s3-up12');
for (let i = 0; i < 8; i++) { await page.keyboard.press('ArrowUp'); await sleep(150); }
await settled();
await callout('c3-12', [HEADLINE]);
await sleep(2300);
await state('s3-12');
mark('s3-up20');
for (let i = 0; i < 16; i++) { await page.keyboard.press('ArrowUp'); await sleep(110); }
await settled();
await callout('c3-20', [HEADLINE]);
await sleep(2300);
await state('s3-20');
mark('s3e');

// 4. Point at each rule: what it takes away lights up in 3D.
mark('s4');
for (const rule of ['road-setback', 'side-setback', 'road-height', 'open-space']) {
  const sel = `#cuts [data-rule="${rule}"]`;
  if (!(await page.locator(sel).count())) { log.errors.push(`no row ${rule}`); continue; }
  await glide(...(await centre(sel)), 700);
  mark(`s4-${rule}`);
  await sleep(2200);
}
await glide(1150, 870, 700);
await sleep(300);
mark('s4e');

// 5. Compare designs, then the tower's card: verdict, "Stops at FAR", the floor table.
mark('s5');
await clickEl('#compare', 800, 's5-compare');
await sleep(300);
await callout('c5-badges', [{ sel: 'table.compare tbody tr:first-child .badge', pad: 10 }]);
await sleep(1000);
for (const td of await page.locator('table.compare tbody tr:first-child td').all()) {
  const b = await td.boundingBox();
  await glide(b.x + b.width / 2, b.y + b.height / 2, 650);
  await sleep(500);
}
// The design a rule stops short of the zone's floor area has the "Stops at FAR" line on its card.
const limits = await page.locator('table.compare tbody tr:last-child td').allInnerTexts();
const pick = /^Nothing/.test(limits[1] ?? '') ? 0 : 1;
const kind = ['tower-on-podium', 'slab'][pick];
await glideTo(page.locator('table.compare tbody tr:last-child td').nth(pick), 650);
await sleep(600);
await clickEl(`button[data-show="${kind}"]`, 700, 's5-show');
await sleep(1100);
await clickEl('#compare', 800, 's5-card');
await sleep(300);
await callout('c5-stops', [{ sel: '#design p.hint', match: 'Stops at FAR' }]);
await sleep(400);
await glideTo(page.locator('#design p.hint', { hasText: 'Stops at FAR' }), 700);
await sleep(1000);
mark('s5-scroll');
for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 80); await sleep(60); }
await sleep(400);
await glideTo(page.locator('#design p.hint', { hasText: 'of plot = floor area ratio' }), 700);
mark('s5-ratio');
await sleep(1600);
await state('s5');
mark('s5e');

// Back to the allowed space, unrecorded in the cut.
await page.evaluate(() => { document.getElementById('results').scrollTop = 0; });
await clickEl('#views label:nth-child(1)', 500);
await settled();
await sleep(800);

// 7. Drag the plot out of ย.10-4: the amber warning appears and the figures grey.
mark('s7');
await clickEl('#edit-plot', 800, 's7-edit');
await sleep(900);
await glide(...(await P(insideA)), 700);
await sleep(200);
mark('s7-drag');
await page.mouse.down();
const [ix, iy] = pos;
await glide(ix - 286, iy - 91, 3000);
await sleep(300);
mark('s7-drop');
await page.mouse.up();
await settled();
await sleep(300);
await callout('c7-warn', [{ sel: '#zone-warn', pad: 6 }]);
await sleep(800);
await glide(...(await centre('#zone-warn')), 900);
await sleep(2500);
await state('s7');
mark('s7e');

// Back inside with Undo, show the tower; unrecorded in the cut.
await clickEl('#banner-done', 600);
await sleep(400);
await clickEl('#undo', 600);
await settled();
await clickEl('#views label:nth-child(2)', 600);
await settled();
await sleep(800);
await page.evaluate(() => window.__cursor(false));
const centreA = plotA.reduce(([x, y], [a, b]) => [x + a / plotA.length, y + b / plotA.length], [0, 0]);

// 8. Close on the full view (the live link is a caption in the cut).
mark('s8');
await camera({ center: centreA, zoom: 16.9, bearing: -8, pitch: 58, duration: 6800 });
await sleep(300);
await state('s8');
mark('s8e');

// 6. Soi 31 as an office: 11 m, then the official 12.5 m lifts the 10,000 m² cap.
const centre31 = soi31.reduce(([x, y], [a, b]) => [x + a / 4, y + b / 4], [0, 0]);
await camera({ center: centre31, zoom: 17.6, bearing: -25, pitch: 55, duration: 0 });
await idle();
await sleep(800);
await page.mouse.move(900, 300);
pos = [900, 300];
await page.evaluate(() => window.__cursor(true));
await clickEl('#draw-new', 600);
await sleep(300);
for (const ll of soi31) { await click(...(await P(ll)), 450); await sleep(120); }
await click(...(await P(soi31[0])), 450);
await sleep(900);
await clickEl('#banner-done', 600);
await settled();
if ((await page.locator('#road-edge').inputValue()) !== '0') { await page.selectOption('#road-edge', '0'); await settled(); }
await sleep(800);
await state('s6-condo');
mark('s6');
await sleep(700);
await glide(...(await centre('#building-type')), 800);
await sleep(150);
mark('s6-office');
await page.evaluate(([x, y]) => window.__ripple(x, y), pos);
await page.selectOption('#building-type', 'office');
await settled();
await sleep(1600);
// Click the field's right end, so the pointer stays out of the callout crop (and off the spinner).
const fieldSpot = async () => { const b = await page.locator('#road-width').boundingBox(); return [b.x + b.width - 55, b.y + b.height / 2]; };
await click(...(await fieldSpot()), 800, 's6-field11');
await page.locator('#road-width').fill('11');
await settled();
await callout('c6-11', [{ sel: 'label.field:has(#road-width)', maxWidth: 170 }, HEADLINE]);
await sleep(300);
await glide(...(await centre('#max-gfa')), 800);
await sleep(1900);
await state('s6-11');
await click(...(await fieldSpot()), 800, 's6-field12.5');
await page.locator('#road-width').fill('12.5');
await settled();
await callout('c6-12.5', [{ sel: 'label.field:has(#road-width)', maxWidth: 170 }, HEADLINE]);
await sleep(300);
await glide(...(await centre('#max-gfa')), 800);
await sleep(2300);
await state('s6-12.5');
mark('s6e');

await sleep(300);
recording = false;
await cdp.send('Page.stopScreencast');
await Promise.all(writes);
const end = Date.now() / 1000;
fs.writeFileSync(`${OUT}/take.json`, JSON.stringify({ frames, marks, callouts, end, log }, null, 1));
console.log(JSON.stringify({ frames: frames.length, marks: marks.map(([n, t]) => [n, +(t - frames[0][1]).toFixed(2)]), log }, null, 1));
await browser.close();
