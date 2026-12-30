import fs from 'node:fs';
import assert from 'node:assert/strict';

// Run from the repository root: node scripts/test-tabletop-pricing.mjs.
globalThis.window = {};
globalThis.document = { querySelector: () => null };
globalThis.fetch = async path => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(path, 'utf8')) });
const { computePrice } = await import('../js/pricing.js');
let checks = 0;
for (const legs of ['leg-none', 'leg-sample-04', 'leg-sample-07']) {
  for (const height of ['standard', 'bar', 'custom']) {
    const state = { selections: {
      model: 'mdl-dining', design: 'des-river',
      options: { legs, dimensions: 'dim-preset-01' },
      dimensionsDetail: { length: 72, width: 36, height, heightCustom: 40, presetId: 'dim-preset-01' }
    } };
    const price = await computePrice(state);
    const heightPrice = legs === 'leg-none' ? 0 : ({ standard: 0, bar: 120, custom: 250 })[height];
    assert.equal(price.base, 4350);
    assert.equal(price.total, 4350 + (legs === 'leg-sample-04' ? 600 : 0) + heightPrice);
    assert.equal(price.breakdown.reduce((sum, item) => sum + item.price, 0), price.total);
    if (legs === 'leg-none') assert(!price.breakdown.find(item => item.type === 'dimensions').label.includes('height'));
    if (legs === 'leg-sample-07') assert.equal(price.breakdown.find(item => item.type === 'legs').priceLabel, 'Quoted Separately');
    checks++;
  }
}
const designs = JSON.parse(fs.readFileSync('data/designs.json', 'utf8'));
for (const design of designs) {
  for (const [model, price] of Object.entries(design.prices)) {
    const expected = model === 'mdl-desk' ? 4250
      : (model === 'mdl-coffee' ? 4450 : 4950) + ({ 'des-slab': 500, 'des-encasement': 1000 }[design.id] || 0);
    assert.equal(price + 600, expected, `${design.id}/${model}: starting price changed`);
    checks++;
  }
}
console.log(`${checks} tabletop/base pricing cases passed.`);
