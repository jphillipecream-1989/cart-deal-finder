// Product page helper: listing cost, variant switch, history + fake-sale flag, watch, store check, cheaper copies.
const assert = require('assert');
const { page, until, tick, IMG, searchItem, pdpResult, shipCN, TIP_PROP } = require('./harness');
const DAY = 864e5;
const PROPS = [...TIP_PROP(['T12-KU', 'T12-BL']), { skuPropertyId: 200007763, skuPropertyName: 'Ships From', skuPropertyValues: [{ propertyValueIdLong: 201336100, propertyValueDisplayName: 'China', skuPropertySendGoodsCountryCode: 'CN' }] }];
function item(sku) {
  const sel = sku || 's1';
  return pdpResult({ title: 'OSS T12 tip T12-KU for Hakko', props: PROPS, images: [IMG('main')],
    paths: [{ skuIdStr: 's1', skuAttr: '200231261:100;200007763:201336100', salable: true }, { skuIdStr: 's2', skuAttr: '200231261:101;200007763:201336100', salable: true }],
    prices: { s1: 9.5, s2: 7.0 }, orig: { s1: 30, s2: 30 }, selected: sel, ship: shipCN(sel === 's2' ? 2.0 : 3.0, 15),
    seller: { openedYear: 6, topRatedSeller: false }, store: '4.9', positive: '97.8%' });
}
(async () => {
  let n = 0;
  // history: lowest 8.00 two weeks ago, and the 30.00 "original" price was never seen
  const now = Date.now();
  const local = { 'hist:123:s1': { meta: { id: '123', sku: 's1' }, points: [
    { t: now - 14 * DAY, p: 8.0, s: 3.0, c: 'CAD', to: 'CA', o: 30 }, { t: now - 7 * DAY, p: 9.0, s: 3.0, c: 'CAD', to: 'CA', o: 30 }, { t: now - 2 * DAY, p: 9.5, s: 3.0, c: 'CAD', to: 'CA', o: 30 }] } };
  const p = await page({
    url: 'https://www.aliexpress.com/item/123.html', local, scripts: ['product.js'], hashes: { [IMG('main')]: 'aaaaaaaaaaaaaaaa', [IMG('cp')]: 'aaaaaaaaaaaaaaab' },
    api: {
      pdp: async (ctx, id, sku) => (id === '123' ? item(sku) : pdpResult({ props: TIP_PROP(['T12-KU']), paths: [{ skuIdStr: 'z1', skuAttr: '200231261:100', salable: true }], prices: { z1: 4.0 }, ship: shipCN(2.5, 12), selected: 'z1' })),
      imageSearch: async () => [searchItem('cp', 4.0, 'OSS T12 tip T12-KU for Hakko station')]
    }
  });
  const st = p.w.__ACDF_PRODUCT_STATE__;
  p.shadow('acdf-product').querySelector('.fab').click();
  await until(() => st.res && !st.loading);
  let txt = p.text('acdf-product');
  assert(txt.includes('C$12.50 total'), 'price + shipping = total');
  assert(txt.includes('Was cheaper: C$8.00'), 'was-cheaper flag');
  assert(txt.includes('Suspicious "sale": C$30.00'), 'inflated original price flag');
  assert(txt.includes('Looks solid'), 'store verdict');
  assert(txt.includes('Open for 6 year(s)'));
  assert(txt.includes('Google Lens'));
  assert.strictEqual(p.localData['hist:123:s1'].points.length, 4, 'visit recorded');
  n++;
  // watch with a target
  const watchBtn = [...p.shadow('acdf-product').querySelectorAll('button')].find(b => b.textContent === 'Watch this item');
  watchBtn.click(); await until(() => p.localData.watch && p.localData.watch['123:s1']);
  const w = p.localData.watch['123:s1'];
  assert.strictEqual(w.lastTotal, 12.5); assert.strictEqual(w.currency, 'CAD'); assert.strictEqual(w.title, 'OSS T12 tip T12-KU for Hakko');
  await until(() => p.text('acdf-product').includes('Watching ✓'));
  n++;
  // switch variant
  const sel = p.shadow('acdf-product').querySelector('select.sel');
  sel.value = 's2'; sel.dispatchEvent(new p.w.Event('change'));
  await until(() => st.sku === 's2' && !st.loading);
  assert(p.text('acdf-product').includes('C$9.00 total'));
  n++;
  // find cheaper copies (on variant s1)
  sel.value = 's1'; sel.dispatchEvent(new p.w.Event('change'));
  await until(() => st.sku === 's1' && !st.loading);
  [...p.shadow('acdf-product').querySelectorAll('button')].find(b => b.textContent === 'Find cheaper copies').click();
  await until(() => st.scan && !st.scanning);
  assert.strictEqual(st.scan.deals.length, 1); assert.strictEqual(st.scan.deals[0].cand.id, 'cp');
  assert.strictEqual(st.scan.deals[0].total, 6.5); assert.strictEqual(st.scan.deals[0].cand.match, 'same');
  assert(p.text('acdf-product').includes('save C$6.00'));
  n++;
  // helper can be turned off
  const off = await page({ url: 'https://www.aliexpress.com/item/123.html', settings: { productHelper: false }, scripts: ['product.js'], api: { pdp: async () => item() } });
  assert(!off.w.document.getElementById('acdf-product'));
  n++;
  // no-ship listing
  const ns = await page({ url: 'https://www.aliexpress.com/item/9.html', scripts: ['product.js'], api: { pdp: async () => pdpResult({ paths: [{ skuIdStr: 'q', skuAttr: '', salable: true }], prices: { q: 5 }, ship: { shipFrom: 'Russian Federation', unreachable: true }, selected: 'q' }) } });
  ns.shadow('acdf-product').querySelector('.fab').click();
  await until(() => ns.w.__ACDF_PRODUCT_STATE__.res && !ns.w.__ACDF_PRODUCT_STATE__.loading);
  assert(ns.text('acdf-product').includes("Doesn't ship to CA"));
  n++;
  console.log('product: all ' + n + ' scenarios passed');
})().catch(e => { console.error(e); process.exit(1); });
