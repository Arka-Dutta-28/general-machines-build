import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

// Run with Playwright installed, or set PLAYWRIGHT_MODULE to its entry point.
// GM_BASE_URL targets a local build. GM_CHROME selects an installed Chromium executable.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const url = process.env.GM_BASE_URL ?? 'https://arka-dutta-28.github.io/general-machines-build/';
const viewport = { width: 1440, height: 950 };
let browser;

before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.GM_CHROME,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
});
after(() => browser?.close());

async function openPage(t, intercept) {
  const page = await browser.newPage({ viewport });
  t.after(() => page.close());
  if (intercept) await intercept(page);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.locator('#max-gfa').filter({ hasText: /m²/ }).waitFor({ timeout: 15_000 });
  return page;
}

async function draw(page, corners) {
  await page.locator('#draw-new').click();
  for (const [x, y] of [...corners, corners[0]]) {
    await page.mouse.move(x, y, { steps: 2 });
    await page.mouse.click(x, y);
  }
  await page.locator('#max-gfa').filter({ hasText: /m²/ }).waitFor({ timeout: 5_000 });
}

const numberFrom = text => Number(text.replace(/[ ,]|m²?$/g, ''));

test('a road-width error clears when 0 m is replaced by 100 m', async t => {
  const page = await openPage(t);
  const width = page.locator('#road-width');
  const error = page.locator('#errors');
  await width.fill('0');
  await error.filter({ hasText: /road width/i }).waitFor({ timeout: 5_000 });
  await width.fill('100');
  await error.waitFor({ state: 'hidden', timeout: 5_000 });
  assert.ok(numberFrom(await page.locator('#env-height').innerText()) > 200);
});

test('a sub-23 m envelope is displayed below the high-rise trigger', async t => {
  const page = await openPage(t);
  await page.locator('#road-width').fill('8');
  const assumptions = page.locator('#env-class').filter({ hasText: /up to [\d.]+ m tall/ });
  await assumptions.waitFor({ timeout: 5_000 });
  const height = numberFrom(await page.locator('#env-height').innerText());
  assert.ok(height > 0 && height < 23, `displayed envelope height is ${height} m`);
});

test('a narrow four-corner plot keeps all four corners', async t => {
  const page = await openPage(t);
  await draw(page, [[650, 471], [780, 471], [780, 484], [650, 484]]);
  assert.equal(await page.locator('#plot-corners').innerText(), '4');
});

test('the maximum shown on a huge plot respects its 12 m access road', async t => {
  const page = await openPage(t);
  await draw(page, [[540, 400], [1000, 400], [1000, 680], [540, 680]]);
  const area = numberFrom(await page.locator('#plot-area').innerText());
  const maximum = numberFrom(await page.locator('#max-gfa').innerText());
  assert.ok(area > 3_750, `fixture needs a zoning allowance above 30,000 m², area was ${area}`);
  assert.ok(maximum <= 30_000, `displayed maximum was ${maximum} m²`);
});

test('switching to office and back during a corner drag renders the latest analysis', async t => {
  const page = await openPage(t, page => page.addInitScript(() => {
    const WorkerBase = window.Worker;
    window.Worker = class extends WorkerBase {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', ({ data }) => {
          if (data?.result) window.breakItResponse = data;
        });
      }
      postMessage(data, ...args) {
        if (data?.site?.plot) window.breakItRequest = data;
        super.postMessage(data, ...args);
      }
    };
  }));
  await draw(page, [[620, 460], [810, 460], [810, 485], [720, 485], [720, 545], [620, 545]]);
  const area = page.locator('#plot-area');
  const beforeDrag = await area.innerText();
  const type = page.locator('#building-type');
  const latest = async expectedType => {
    await page.waitForFunction(expected => {
      const request = window.breakItRequest;
      return request?.type === expected && request.id === window.breakItResponse?.id;
    }, expectedType, { timeout: 5_000 });
    return page.evaluate(() => window.breakItResponse.result);
  };

  await page.mouse.move(620, 460);
  await page.mouse.down();
  let office;
  let condo;
  let officeArea;
  try {
    await page.mouse.move(608, 448, { steps: 3 });
    await type.selectOption('office');
    await page.mouse.move(600, 443, { steps: 3 });
    office = await latest('office');
    officeArea = await area.innerText();
    await type.selectOption('condo');
    await page.mouse.move(598, 441, { steps: 3 });
    condo = await latest('condo');
  } finally {
    await page.mouse.up();
  }
  assert.notEqual(officeArea, beforeDrag, 'the plot should have changed while editing');
  assert.ok(!('errors' in condo), JSON.stringify(condo.errors));
  assert.notEqual(await area.innerText(), officeArea, 'condo should use the last corner position');
  assert.ok(!('errors' in office), JSON.stringify(office.errors));
});

test('the bundled map snapshot loads when OpenFreeMap TileJSON fails', async t => {
  let metadataRequests = 0;
  const page = await openPage(t, async page => {
    await page.route('https://tiles.openfreemap.org/planet', route => {
      metadataRequests++;
      return route.abort();
    });
  });
  assert.ok(metadataRequests > 0, 'fixture must block the TileJSON request');
  await page.locator('#map-notice').filter({ hasText: /offline copy/i }).waitFor({ timeout: 6_000 });
  await page.locator('.maplibregl-ctrl-attrib').filter({ hasText: /offline copy/i }).waitFor({ timeout: 5_000 });
});
