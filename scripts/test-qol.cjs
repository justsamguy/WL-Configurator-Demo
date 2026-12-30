// Requires the operator's existing Playwright installation and a local HTTP server.
// WL_TEST_URL defaults to http://127.0.0.1:8765; no app dependency is added.
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || '/home/sam/.npm-global/lib/node_modules/openclaw/node_modules/playwright-core');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const baseUrl = process.env.WL_TEST_URL || 'http://127.0.0.1:8765';
let passed = 0;
async function check(label, run) {
  await run();
  passed++;
  console.log(`PASS ${label}`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 850 }, colorScheme: width === 390 ? 'dark' : 'light' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const go = async index => {
        await page.evaluate(async index => (await import('./js/stageManager.js')).default.setStage(index, { allowSkip: true, skipConfirm: true }), index);
        await page.waitForTimeout(650);
      };
      await page.goto(`${baseUrl}/?c=1&m=4&d=1&leg=9&size=72x36xstandard`);
      await page.waitForTimeout(2500);
      await go(4);
      for (const [axis, valid] of [['length', '72'], ['width', '36']]) {
        await check(`${width}: ${axis} invalid input stays visible and accessible`, async () => {
          const input = page.locator(`#dim-${axis}-input`);
          const message = page.locator(`#dim-${axis}-validation`);
          for (const invalid of [String(Number(await input.getAttribute('min')) - 1), String(Number(await input.getAttribute('max')) + 1)]) {
            await input.fill(invalid);
            await input.blur();
            assert.equal(await input.inputValue(), invalid);
            assert((await message.innerText()).includes('Must be between'));
            assert.equal(await input.getAttribute('aria-invalid'), 'true');
            assert.equal(await input.getAttribute('aria-describedby'), `dim-${axis}-validation`);
            await page.evaluate(() => window.__wlStage.nextStage());
            assert.equal(await page.evaluate(() => window.__wlStage.state.current), 4);
          }
          await input.fill('');
          assert.equal(await message.innerText(), 'Enter a valid number.');
          await input.fill(valid);
          assert.equal(await message.innerText(), '');
        });
      }
      await go(5);
      await check(`${width}: Sit-Stand tooltip copy and size`, async () => {
        const tooltip = page.locator('[data-id="leg-finish-03"]');
        assert.equal(await tooltip.getAttribute('data-tooltip'), 'Sit-Stand base is only in black. For other colors, choose custom.');
        const font = await page.locator('#inline-disabled-tooltip').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
        assert(Math.abs(font - 16.1333) < 0.1);
      });
      // Use a dining configuration for add-on selection, scroll, and freight checks.
      await page.goto(`${baseUrl}/?c=1&m=2&d=1&leg=3&tube=4&lf=1&size=72x36xstandard`);
      await page.waitForTimeout(2000);
      await go(6);
      await check(`${width}: Custom River first; chevrons expose expansion state`, async () => {
        assert.equal(await page.locator('.addons-dropdown-tile').first().getAttribute('data-id'), 'Custom River Design');
        assert.equal(await page.locator('.addons-dropdown-indicator').count(), 0);
        const header = page.locator('.addons-dropdown-header').first();
        const content = page.locator('.addons-dropdown-content').first();
        assert.equal(await header.getAttribute('aria-expanded'), 'false');
        assert(await content.evaluate(el => el.inert));
        await header.focus();
        await page.keyboard.press('Enter');
        assert.equal(await header.getAttribute('aria-expanded'), 'true');
        assert(!(await content.evaluate(el => el.inert)));
        assert.equal(await header.getAttribute('aria-controls'), await content.getAttribute('id'));
      });
      await check(`${width}: header retains selected group price`, async () => {
        const option = page.locator('.addons-dropdown-option-checkbox[data-addon-id="addon-live-edge"]');
        const tile = page.locator('.addons-dropdown-tile').filter({ has: option });
        await tile.locator('.addons-dropdown-header').click();
        await option.check();
        const price = tile.locator('.addons-dropdown-price');
        assert(await price.isVisible());
        assert((await price.innerText()).includes(Number(await option.getAttribute('data-price')).toLocaleString()));
        await option.uncheck();
      });
      await go(2);
      await check(`${width}: info buttons are bold`, async () => {
        const weight = await page.locator('.option-card-info-trigger').first().evaluate(el => Number(getComputedStyle(el).fontWeight));
        assert(weight >= 700);
      });
      await check(`${width}: immediate-return scroll preserved; other visits start at top`, async () => {
        const selector = width === 390 ? '#app-sidebar .sidebar-scroll' : '#app-sidebar';
        const scroller = page.locator(selector).last();
        await scroller.evaluate(el => { el.scrollTop = 250; });
        assert.equal(await scroller.evaluate(el => el.scrollTop), 250);
        await go(3);
        await go(2);
        assert.equal(await scroller.evaluate(el => Math.round(el.scrollTop)), 250);
        await go(3);
        await go(4);
        await go(2);
        assert.equal(await scroller.evaluate(el => el.scrollTop), 0);
      });
      await go(7);
      await check(`${width}: shipping modes control address visibility and retain ZIP`, async () => {
        await page.locator('#shipping-zip').fill('90210');
        for (const id of ['shipping-quote-separately', 'shipping-international', 'shipping-local-delivery']) {
          await page.locator(`#${id}`).check();
          assert(await page.locator('#summary-shipping-fields').isHidden());
          assert(!(await page.locator('#shipping-standard').isChecked()));
          if (id === 'shipping-quote-separately') {
            await page.waitForTimeout(150);
            const expected = await page.evaluate(async () => (await (await import('./js/pricing.js')).computePrice((await import('./js/state.js')).state)).total);
            assert.equal(Number((await page.locator('#summary-total-price').innerText()).replace(/[^0-9.]/g, '')), expected);
          }
          await page.locator('#shipping-standard').check();
          assert(await page.locator('#summary-shipping-fields').isVisible());
          assert.equal(await page.locator('#shipping-zip').inputValue(), '90210');
        }
        await page.locator('#shipping-standard').uncheck();
        assert(await page.locator('#shipping-quote-separately').isChecked());
        assert(await page.locator('#summary-shipping-fields').isHidden());
        await page.locator('#shipping-standard').check();
      });
      await check(`${width}: table and crate estimates visible without horizontal overflow`, async () => {
        const weights = page.locator('#summary-shipping-weights');
        assert(await weights.isVisible());
        assert((await weights.innerText()).includes('Estimated loaded crate weight'));
        assert.equal(await weights.locator('dd').count(), 4);
        await weights.scrollIntoViewIfNeeded();
        assert(await weights.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      });
      await page.screenshot({ path: `/tmp/wl-qol-${width}.png`, fullPage: true });
      if (width === 1440) {
        await check('PDF retains the displayed crate estimates and selected shipping mode', async () => {
          const values = await page.locator('#summary-shipping-weights dd').allTextContents();
          const download = page.waitForEvent('download');
          await page.locator('#export-pdf').click();
          await (await download).saveAs('/tmp/wl-qol-summary.pdf');
          const text = execFileSync('pdftotext', ['-layout', '/tmp/wl-qol-summary.pdf', '-'], { encoding: 'utf8' });
          values.forEach(value => assert(text.includes(value)));
          assert(text.includes('Standard shipping'));
        });
      }
      await check(`${width}: no runtime exceptions`, async () => assert.deepEqual(errors, []));
      await page.close();
    }
    console.log(`${passed} QoL browser checks passed.`);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
