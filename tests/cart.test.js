// Cart page: full scan scenarios through the real cart.js + engine.js with a fake AliExpress.
const assert = require('assert');
const { page, until, IMG, searchItem, pdpResult, shipCN, TIP_PROP } = require('./harness');

const H_ORIG = '3f2f87a7a7274747';
const flip = (hex, bits) => { let b = BigInt('0x' + hex); for (let i = 0; i < bits; i++) b ^= (1n << BigInt(i * 3)); return b.toString(16).padStart(16, '0'); };
const HASHES = { [IMG('orig')]: H_ORIG, [IMG('c1')]: flip(H_ORIG, 25), [IMG('c2')]: flip(H_ORIG, 3), [IMG('c3')]: flip(H_ORIG, 30), [IMG('c4')]: flip(H_ORIG, 28), [IMG('c5')]: flip(H_ORIG, 14), [IMG('origB')]: 'ffffffff00000000' };
const SHIP_PROP = [{ skuPropertyId: 200007763, skuPropertyName: 'Ships From', skuPropertyValues: [
  { propertyValueIdLong: 201336100, propertyValueDisplayName: 'China', skuPropertySendGoodsCountryCode: 'CN' },
  { propertyValueIdLong: 201336106, propertyValueDisplayName: 'United States', skuPropertySendGoodsCountryCode: 'US' }] }];
const PDP = {
  A: pdpResult({ props: TIP_PROP(['T12-KU', 'T12-BL']), paths: [{ skuIdStr: 'a1', skuAttr: '200231261:100', salable: true }], prices: { a1: 6.73 }, ship: shipCN(5.6), selected: 'a1', images: [IMG('orig')] }),
  c1: pdpResult({ props: TIP_PROP(['T12-KU', 'T12-BL']), paths: [{ skuIdStr: 'k1', skuAttr: '200231261:100', salable: true }, { skuIdStr: 'k2', skuAttr: '200231261:101', salable: true }], prices: { k1: 5.72, k2: 5.0 }, ship: shipCN(7.95), selected: 'k1' }),
  c2: pdpResult({ props: TIP_PROP(['T12-KU']), paths: [{ skuIdStr: 'm1', skuAttr: '200231261:100', salable: true }], prices: { m1: 3.0 }, ship: shipCN(2.93, 20), selected: 'm1', store: '4.5' }),
  c3: pdpResult({ props: TIP_PROP(['T12-BL']), paths: [{ skuIdStr: 'n1', skuAttr: '200231261:100', salable: true }], prices: { n1: 2.0 }, ship: shipCN(1.0), selected: 'n1' }),
  c4: pdpResult({ props: TIP_PROP(['T12-KU']), paths: [{ skuIdStr: 'p1', skuAttr: '200231261:100', salable: true }], prices: { p1: 1.0 }, ship: { shipFrom: 'Russian Federation', unreachable: true }, selected: 'p1' }),
  B: pdpResult({ paths: [{ skuIdStr: 'b1', skuAttr: '', salable: true }], prices: { b1: 1.75 }, ship: shipCN(3.2, 14), selected: 'b1', images: [IMG('origB')] })
};
const pdpC5 = sku => { const sel = sku || 'w1'; return pdpResult({ props: [...TIP_PROP(['T12-KU']), ...SHIP_PROP],
  paths: [{ skuIdStr: 'w1', skuAttr: '200231261:100;200007763:201336100', salable: true }, { skuIdStr: 'w2', skuAttr: '200231261:100;200007763:201336106', salable: true }],
  prices: { w1: 4.0, w2: 4.5 }, selected: sel,
  ship: sel === 'w2' ? { deliveryOptionCode: 'US', displayAmount: 1.0, shippingFee: 'charge', shipFrom: 'United States', shipFromCode: 'US', deliveryDayMin: 3, deliveryDayMax: 7 } : shipCN(9.0) }); };
const CART = [
  { cartId: '1', itemId: 'A', skuId: 'a1', title: 'OSS T12 soldering iron tip for Hakko station', image: IMG('orig'), skuInfo: 'T12-KU', url: 'u', valid: true, selected: true, unitPrice: 6.73, priceLabel: 'C$6.73', qty: 2, shipFee: 6.38, shipKnown: true, deliveryDays: 19 },
  { cartId: '2', itemId: 'B', skuId: 'b1', title: 'Kapton tape 20mm', image: IMG('origB'), skuInfo: '', url: 'u', valid: true, selected: false, unitPrice: 1.75, priceLabel: 'C$1.75', qty: 1, shipFee: null, shipKnown: false, deliveryDays: 14 }
];
const PHOTO = { A: [searchItem('c1', 5.72, 'OSS T12 soldering iron tip for Hakko station T12-KU'), searchItem('c2', 3.0, 'Generic heating tip', { sellingPoints: [{ sellingPointTagId: 'welcomedeal_test', materials: [] }] }),
  searchItem('c3', 2.0, 'Brass sponge cleaner'), searchItem('c4', 1.0, 'Tip T12 replacement'), searchItem('c5', 4.0, 'Quicko tip'), searchItem('cX', 25.0, 'Too expensive anyway')],
  B: [searchItem('kb', 1.75, 'Kapton tape 20mm 33m')] };

const ids = deals => Array.from(deals, d => d.cand.id);
async function run(settings, lang) {
  const p = await page({
    url: 'https://www.aliexpress.com/p/shoppingcart/index.html', settings, lang, hashes: HASHES, scripts: ['cart.js'],
    api: {
      fetchCart: async () => ({ items: JSON.parse(JSON.stringify(CART)), hasMore: false }),
      pdp: async (ctx, id, sku) => (id === 'c5' ? pdpC5(sku) : JSON.parse(JSON.stringify(PDP[id] || PDP.B))),
      imageSearch: async (ctx, a) => JSON.parse(JSON.stringify(PHOTO[a.productId] || []))
    }
  });
  p.shadow('acdf-root').querySelector('.fab').click();
  const st = p.w.__ACDF_STATE__;
  await until(() => !st.running && st.results.size === 2);
  return Object.assign(p, { st });
}

(async () => {
  let n = 0;
  { const { st, text, calls, shadow, downloads, localData } = await run({ deepCheck: 5 });
    const A = st.results.get('1'), B = st.results.get('2');
    assert.strictEqual(st.status, 'Done.');
    assert.deepStrictEqual(ids(A.deals), ['c2', 'c5']);
    assert.strictEqual(A.deals[0].cand.match, 'same');
    assert.strictEqual(A.deals[0].total.toFixed(2), '8.93');
    assert.strictEqual(A.deals[1].fromCode, 'US', 'cheapest landed warehouse wins');
    assert.strictEqual(A.deals[1].total.toFixed(2), '10.00');
    assert.strictEqual(A.rejected, 3);
    assert(!calls.some(c => c[0] === 'pdp' && c[1] === 'cX'));
    assert.strictEqual(B.orig.shipSource, 'listing');
    assert.strictEqual(B.orig.total.toFixed(2), '4.95');
    const txt = text('acdf-root');
    assert(txt.includes('Potential savings: C$10.91'));
    assert(txt.includes('New-shopper price'));
    [...shadow('acdf-root').querySelectorAll('button')].find(b => b.textContent === 'Download CSV').click();
    assert(/^aliexpress-cart-deals-\d{4}-\d{2}-\d{2}\.csv$/.test(downloads[0]));
    // price history recorded for your cart item and the priced candidates
    assert(localData['hist:A:a1'] && localData['hist:A:a1'].points[0].p === 6.73 && localData['hist:A:a1'].points[0].s === 5.6, 'cart item history uses 1-unit shipping');
    assert(localData['hist:c5:w2'], 'candidate history');
    n++; }
  { const { st } = await run({ deepCheck: 5, matchMode: 'strict' }); assert.deepStrictEqual(ids(st.results.get('1').deals), ['c2']); n++; }
  { const { st } = await run({ deepCheck: 5, matchMode: 'loose' }); assert(ids(st.results.get('1').deals).includes('c3')); n++; }
  { const { st } = await run({ deepCheck: 5, minStoreRating: 4.8 }); assert.deepStrictEqual(ids(st.results.get('1').deals), ['c5']); assert.strictEqual(st.results.get('1').filtered, 1); n++; }
  { const { st, calls } = await run({ deepCheck: 5, excludeNewShopperPrices: true }); assert(!ids(st.results.get('1').deals).includes('c2')); assert(!calls.some(c => c[1] === 'c2')); n++; }
  { const { st } = await run({ deepCheck: 5, sortBy: 'delivery' }); assert.strictEqual(st.results.get('1').deals[0].cand.id, 'c5'); n++; }
  { const { st } = await run({ deepCheck: 5, maxDeliveryDays: 10 }); assert.deepStrictEqual(ids(st.results.get('1').deals), ['c5']); n++; }
  { const p = await page({ url: 'https://www.aliexpress.com/p/shoppingcart/index.html', settings: { onlyChecked: true }, scripts: ['cart.js'], api: { fetchCart: async () => ({ items: JSON.parse(JSON.stringify(CART)), hasMore: false }), pdp: async (c, id) => PDP[id] || PDP.B } });
    p.shadow('acdf-root').querySelector('.fab').click(); await until(() => !p.w.__ACDF_STATE__.running && p.w.__ACDF_STATE__.results.size === 1); assert.strictEqual(p.w.__ACDF_STATE__.items.length, 1); n++; }
  { const r1 = await run({}); assert(!r1.calls.some(c => c[0] === 'textSearch' && c[2])); const r2 = await run({ shipFromSearch: 'ca, us' }); assert.deepStrictEqual(Array.from(r2.calls.filter(c => c[0] === 'textSearch' && c[2]).map(c => c[2]).slice(0, 2)), ['CA', 'US']); n++; }
  { const { st } = await run({ deepCheck: 5, minSavingPct: 52 }); assert.deepStrictEqual(ids(st.results.get('1').deals), ['c2']); n++; }
  { const { text } = await run({ deepCheck: 5, language: 'fr' }); assert(text('acdf-root').includes('Économies possibles')); n++; }
  { const { st } = await run({ deepCheck: 5, maxDealsPerItem: 1 }); assert.strictEqual(st.results.get('1').deals.length, 1); n++; }
  { const { localData } = await run({ deepCheck: 5, recordHistory: false }); assert(!Object.keys(localData).some(k => k.startsWith('hist:')), 'no history when disabled'); n++; }
  // offers: coupon + bulk tier on your listing, the item's AliExpress group, coupon on a cheaper copy
  { const cart = JSON.parse(JSON.stringify(CART));
    cart[0].group = { id: 'group_nn', title: 'Bundle deals', promo: ['C$3.00 saved. Add 2 for C$5.00 off.'], kind: 'bundle' };
    const A = JSON.parse(JSON.stringify(PDP.A));
    A.COUPON_BLOCK_PC = { upperCouponBlockViewList: [{ text: 'C$2.00 off on C$15.00' }] };
    A.LADDER_PRICE = { ladderPriceViewMap: { a1: [{ bulkQuantity: 3, formattedBulkPrice: 'C$6.10', bulkQuantityInfo: '≥ 3 pieces' }] } };
    const C2 = JSON.parse(JSON.stringify(PDP.c2)); C2.COUPON_BLOCK_PC = { upperCouponBlockViewList: [{ text: 'C$1.00 off on C$5.00' }] };
    const p = await page({ url: 'https://www.aliexpress.com/p/shoppingcart/index.html', settings: { deepCheck: 5 }, hashes: HASHES, scripts: ['cart.js'],
      api: { fetchCart: async () => ({ items: cart, hasMore: false }),
        pdp: async (ctx, id, sku) => (id === 'A' ? JSON.parse(JSON.stringify(A)) : id === 'c2' ? JSON.parse(JSON.stringify(C2)) : id === 'c5' ? pdpC5(sku) : JSON.parse(JSON.stringify(PDP[id] || PDP.B))),
        imageSearch: async (ctx, a) => JSON.parse(JSON.stringify(PHOTO[a.productId] || [])) } });
    p.shadow('acdf-root').querySelector('.fab').click();
    await until(() => !p.w.__ACDF_STATE__.running && p.w.__ACDF_STATE__.results.size === 2);
    const txt = p.text('acdf-root');
    assert(txt.includes('AliExpress offers in your cart') && txt.includes('Bundle deals: C$3.00 saved. Add 2 for C$5.00 off.'));
    assert(txt.includes('Coupon: C$2.00 off on C$15.00') && txt.includes('Buy 3+: C$6.10 each'), 'your listing offers (qty 2 < 3)');
    assert(txt.includes('In “Bundle deals”: replacing it may change that offer'));
    assert(txt.includes('Coupon: C$1.00 off on C$5.00'), 'coupon on the cheaper copy');
    n++; }
  { const { text } = await run({ deepCheck: 5, showOffers: false }); assert(!text('acdf-root').includes('Coupon:')); n++; }
  console.log('cart: all ' + n + ' scenarios passed');
})().catch(e => { console.error(e); process.exit(1); });
