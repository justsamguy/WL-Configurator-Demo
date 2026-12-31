// Requires the existing operator Playwright installation and local HTTP server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || '/home/sam/.npm-global/lib/node_modules/openclaw/node_modules/playwright-core');
const base = process.env.WL_TEST_URL || 'http://127.0.0.1:8765';
const bytes = fs.readFileSync('assets/models/contract/tabletop-slab-wood-36in.glb');
assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)).trim());
assert.equal(gltf.meshes.length, 1);
assert(gltf.images.every(image => Number.isInteger(image.bufferView)));
assert(gltf.meshes[0].primitives.every(p => p.attributes.TEXCOORD_0 !== undefined));
assert(!gltf.cameras?.length);
console.log('PASS single UV-mapped mesh with embedded texture');

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const [model, length, width] of [[2, 90, 36], [3, 120, 48], [1, 48, 24], [4, 72, 36]]) {
      await page.goto(`${base}/?c=1&m=${model}&d=2&mat=1&leg=3&size=${length}x${width}xstandard`);
      await page.waitForFunction(() => window.WLViewerDebug?.getPartBounds().some(p => p.name === 'tabletop' && p.size));
      const parts = await page.evaluate(() => window.WLViewerDebug.getPartBounds());
      const top = parts.find(p => p.name === 'tabletop');
      assert(Math.abs(top.size.width / 0.0254 - width) < 0.01);
      assert(Math.abs(top.size.length / 0.0254 - length) < 0.01);
      assert(Math.abs(top.size.height / 0.0254 - 2) < 0.01);
      assert.equal(top.textureRotation, 0);
      assert(!parts.some(p => p.name === 'tabletop-epoxy'));
      assert.deepEqual(await page.evaluate(() => window.WLViewerDebug.auditModelContract()), []);
      console.log(`PASS model ${model}: Slab ${length} × ${width} × 2, no epoxy, valid contract`);
    }
    // Exercise the real selection/event path without reloading the page.
    await page.evaluate(async () => (await import('./js/stageManager.js')).default.setStage(1, { allowSkip: true, skipConfirm: true }));
    await page.locator('[data-id="des-river"]').first().click();
    await page.waitForFunction(() => window.WLViewerDebug.getPartBounds().some(p => p.name === 'tabletop-epoxy'));
    // Design changes intentionally clear the material selection; retain embedded UVs.
    await page.locator('[data-id="des-slab"]').first().click();
    await page.waitForFunction(() => !window.WLViewerDebug.getPartBounds().some(p => p.name === 'tabletop-epoxy') && window.WLViewerDebug.getPartBounds().find(p => p.name === 'tabletop')?.textureRotation === 0);
    console.log('PASS River ↔ Slab design switching restores the correct parts');
    const mobile = await browser.newPage({ viewport: { width: 390, height: 850 } });
    const slabRequests = [];
    mobile.on('request', request => { if (request.url().includes('tabletop-slab-wood-36in.glb')) slabRequests.push(request.url()); });
    mobile.on('pageerror', error => errors.push(error.message));
    await mobile.goto(`${base}/?c=1&m=2&d=2&mat=1&leg=3&size=90x36xstandard`);
    await mobile.waitForTimeout(1800);
    assert.equal(slabRequests.length, 0, 'Mobile must not load the GLB before opening preview');
    await mobile.evaluate(() => document.dispatchEvent(new CustomEvent('request-mobile-viewer-preview')));
    await mobile.waitForFunction(() => window.WLViewerDebug?.getPartBounds().find(p => p.name === 'tabletop')?.size?.width > 0);
    assert.equal(slabRequests.length, 1);
    console.log('PASS mobile Slab asset remains lazy until preview opens');
    await mobile.close();
    assert.deepEqual(errors, []);
    console.log('PASS no browser runtime errors');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
