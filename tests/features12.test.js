// v1.2: coupons & bulk prices, review insights, cart groups (pure logic) + the Deal check sections in a page.
const assert = require('assert');
const { page, until, IMG, pdpResult, shipCN } = require('./harness');
global.window = global;
require('../core.js');
const C = global.ACDF;
const DAY = 864e5;

// ---------- coupons ----------
assert.deepStrictEqual(C.parseCouponText('<span style="color:#F00633;">C$2.00 off on C$15.00</span>'), { off: 2, min: 15 });
assert.deepStrictEqual(C.parseCouponText('US $3 off orders over US $29'), { off: 3, min: 29 });
assert.deepStrictEqual(C.parseCouponText('5% off on C$20.00'), { pct: 5, min: 20 });
assert.deepStrictEqual(C.parseCouponText('2,00 C$ de réduction dès 15,00 C$'), { off: 2, min: 15 });
assert.deepStrictEqual(C.parseCouponText('Free shipping'), {});
assert.deepStrictEqual(C.couponProgress({ off: 2, min: 15 }, 14.58).qualifies, false);
assert(Math.abs(C.couponProgress({ off: 2, min: 15 }, 14.58).short - 0.42) < 1e-9);
assert.strictEqual(C.couponProgress({ off: 2, min: 15 }, 16).after, 14);
assert.strictEqual(C.couponProgress({ pct: 10, min: 20 }, 30).after, 27);
assert.strictEqual(C.couponProgress({}, 30), null);

// ---------- readOffers (shape seen live, Dec 2026) ----------
const offersRes = {
  SKU: { selectedSkuIdStr: 's1' },
  COUPON_BLOCK_PC: { hideCouponBlock: false, upperCouponBlockViewList: [{ text: '<span>C$2.00 off on C$15.00</span>' }, { text: '<span>C$2.00 off on C$15.00</span>' }] },
  LADDER_PRICE: { ladderPriceViewMap: { s1: [{ bulkQuantity: 2, bulkPrice: 'C$10.81|10|81', formattedBulkPrice: 'C$10.81', bulkQuantityInfo: '≥ 2 pieces' }] }, selectedSkuLadderPriceViewList: [] },
  PRICE_BANNER: { skuBannerMap: { s1: { endTimer: { endTime: Date.now() + 5 * DAY, showCountdown: 'true' } } } },
  DELIVERY_GUARANTEE_SERVICE: { hideDeliveryGuaranteeService: false, title: 'Fast delivery', subContents: [{ content: 'C$1.00 coupon code if delayed' }, { content: 'Refund if package lost' }] }
};
const of = C.readOffers(offersRes, 's1');
assert.strictEqual(of.coupons.length, 1, 'duplicate coupon texts collapse');
assert.deepStrictEqual(Object.assign({}, of.coupons[0]), { text: 'C$2.00 off on C$15.00', off: 2, min: 15 });
assert.deepStrictEqual(of.bulk.map(b => [b.qty, b.price, b.label]), [[2, 10.81, '≥ 2 pieces']]);
assert(of.saleEnds > Date.now());
assert.deepStrictEqual(Object.assign({}, of.guarantee, { items: Array.from(of.guarantee.items) }), { title: 'Fast delivery', items: ['C$1.00 coupon code if delayed', 'Refund if package lost'] });
assert.deepStrictEqual(C.readOffers(offersRes, 's2').bulk, [], 'other variant: no bulk tiers');
assert.deepStrictEqual(C.readOffers(null, 's1'), { coupons: [], bulk: [], saleEnds: null, guarantee: null });

// ---------- cart groups ----------
const cartData = { data: {
  app_cart_group_title_component_ahe_group_nn: { compName: 'app_cart_group_title_component_ahe', fields: { id: 'group_nn', title: '<strong>Bundle deals</strong>', cartLineIds: [111, 222], groupPromotion: { promotionTexts: [{ text: ' C$3.00 saved. Add 2 for C$5.00 off.' }] } } },
  p1: { compName: 'app_cart_product_component_group_ahe', fields: { itemView: { cartId: 111, itemId: 5, title: 'A' }, priceViews: [{ priceType: 'showPrice', value: 3 }], logisticsView: { freeShipping: true } } },
  p2: { compName: 'app_cart_product_component_group_ahe', fields: { itemView: { cartId: 333, itemId: 6, title: 'B' }, priceViews: [{ priceType: 'showPrice', value: 4 }], logisticsView: { freeShipping: true } } }
} };
const pc = C.parseCart(cartData);
assert.strictEqual(pc.items[0].group.title, 'Bundle deals');
assert.strictEqual(pc.items[0].group.kind, 'bundle');
assert.deepStrictEqual(Array.from(pc.items[0].group.promo), ['C$3.00 saved. Add 2 for C$5.00 off.']);
assert.strictEqual(pc.items[1].group, null);
assert(pc.groups['222'], 'group known for lines on other pages');

// ---------- reviews ----------
const rv = (id, ev, date, text, extra) => Object.assign({ evaluationIdStr: String(id), buyerEval: ev, evalDate: date, buyerTranslationFeedback: text, buyerCountry: 'US', skuInfo: 'Color:5pcs' }, extra || {});
const stat = { evarageStar: 4.6, positiveRate: 92, fiveStarNum: 30, fiveStarRate: 75, fourStarNum: 6, fourStarRate: 15, threeStarNum: 1, threeStarRate: 2.5, twoStarNum: 1, twoStarRate: 2.5, oneStarNum: 2, oneStarRate: 5 };
const main = {
  totalNum: 40, productEvaluationStatistic: stat,
  filterInfo: { filterStatistic: [{ filterCode: 'all', filterCount: 40 }, { filterCode: 'local', filterCount: 2 }, { filterCode: 'image', filterCount: 3 }] },
  impressionDTOList: [{ content: 'works well', num: 4, emotion: 1 }, { content: 'timely delivery', num: 9, emotion: 1 }],
  reviewStructuredLabelDTOList: [{ translateContent: 'Usability : Good', count: 5 }],
  evaViewList: [
    rv(1, 100, '10 Dec 2026', 'Great, works on PS5', { images: ['https://x/a.jpg'], thumbnails: ['https://x/a.jpg_220x220.jpg'] }),
    rv(2, 20, '08 Dec 2026', 'Broken on arrival', { skuInfo: 'Color:10pcs' }),
    ...Array.from({ length: 10 }, (_, i) => rv(10 + i, 100, '01 Dec 2026', 'Very good product thank you seller')),
    ...Array.from({ length: 4 }, (_, i) => rv(30 + i, 80, '0' + (i + 1) + ' Nov 2026', ''))
  ]
};
const local = { evaViewList: [rv(50, 100, '06 Dec 2026', 'Arrived in Montreal in 9 days', { buyerCountry: 'CA' }), rv(51, 60, '01 Dec 2026', 'ok', { buyerCountry: 'CA' })] };
const photos = { evaViewList: [rv(60, 100, '02 Dec 2026', 'pic', { images: ['https://x/b.jpg', 'https://x/a.jpg'], thumbnails: ['https://x/b.jpg_220x220.jpg', 'https://x/a.jpg_220x220.jpg'] })] };
const ins = C.reviewInsights(main, local, photos, { variantName: '5pcs' });
assert.strictEqual(ins.total, 40); assert.strictEqual(ins.avg, 4.6); assert.strictEqual(ins.positiveRate, 92);
assert.deepStrictEqual(ins.dist.map(d => d.n), [30, 6, 1, 1, 2]);
assert.strictEqual(ins.mentions[0].text, 'timely delivery', 'mentions sorted by count');
assert(ins.mentions.some(m => m.label && m.text === 'Usability : Good'));
assert.strictEqual(ins.localCount, 2); assert.strictEqual(ins.local[0].country, 'CA');
assert.strictEqual(ins.photoCount, 3);
assert.deepStrictEqual(ins.photos.map(p => p.full), ['https://x/b.jpg', 'https://x/a.jpg'], 'photos de-duplicated');
assert.deepStrictEqual(ins.low.map(r => r.stars), [1, 3], 'low ratings, newest first');
assert.strictEqual(ins.variant.n, 15, 'reviews of your variant'); 
assert.strictEqual(ins.sampled, 16);
const codes = ins.warnings.map(w => w.code);
assert(codes.includes('dupes'), 'ten identical texts flagged');
assert(codes.includes('burst'), '10 of 16 on one day flagged');
assert(!codes.includes('few') && !codes.includes('noText'));
const quiet = C.reviewInsights({ totalNum: 3, productEvaluationStatistic: { evarageStar: 5 }, evaViewList: [rv(1, 100, '1 Dec 2026', 'nice')] }, null, null, {});
assert.deepStrictEqual(quiet.warnings.map(w => w.code), ['few']);
assert.strictEqual(C.reviewInsights(null, null, null, {}).total, 0);
let n = 6;

// ---------- Deal check: coupons and reviews sections in a page ----------
(async () => {
  const res = Object.assign(pdpResult({ title: 'HDMI port', paths: [{ skuIdStr: 's1', skuAttr: '', salable: true }], prices: { s1: 11.38 }, ship: shipCN(3.2, 17), selected: 's1', images: [IMG('m')] }), offersRes);
  const p = await page({ url: 'https://www.aliexpress.com/item/777.html', scripts: ['product.js'],
    api: { pdp: async () => res, reviews: async (ctx, id, o) => (o.filter === 'local' ? local : o.filter === 'image' ? photos : main) } });
  const st = p.w.__ACDF_PRODUCT_STATE__;
  p.shadow('acdf-product').querySelector('.fab').click();
  await until(() => st.reviews && st.reviews.raw);
  await until(() => p.text('acdf-product').includes('Buyer photos'));
  const txt = p.text('acdf-product');
  assert(txt.includes('Coupons & bulk prices'));
  assert(txt.includes('C$2.00 off on C$15.00') && txt.includes('Add C$0.42 more to the same order to use it.'), 'coupon vs C$14.58 total');
  assert(txt.includes('≥ 2 pieces: C$10.81 each (save C$0.57 each)'), 'bulk price');
  assert(/Sale price ends .* \(in 5 day\(s\)\)/.test(txt), 'sale end');
  assert(txt.includes('Fast delivery: C$1.00 coupon code if delayed · Refund if package lost'));
  assert(txt.includes('★ 4.6 · 40 review(s) · 92% positive'));
  assert(txt.includes('near-identical review texts'));
  assert(txt.includes('Buyers in your country (CA): 2 review(s)') && txt.includes('Arrived in Montreal'));
  assert(txt.includes('Recent low ratings') && txt.includes('Broken on arrival'));
  assert.strictEqual(p.shadow('acdf-product').querySelectorAll('.photos img').length, 2);
  const revCalls = p.calls.filter(c => c[0] === 'reviews');
  assert.strictEqual(revCalls.length, 3, 'all + local + photos requested once each');
  n++;
  // settings off: no sections, no review requests
  const p2 = await page({ url: 'https://www.aliexpress.com/item/777.html', scripts: ['product.js'], settings: { reviewInsights: false, showOffers: false },
    api: { pdp: async () => res, reviews: async () => main } });
  const st2 = p2.w.__ACDF_PRODUCT_STATE__;
  p2.shadow('acdf-product').querySelector('.fab').click();
  await until(() => st2.res && !st2.loading);
  await new Promise(r => setTimeout(r, 50));
  const t2 = p2.text('acdf-product');
  assert(!t2.includes('Coupons & bulk prices') && !t2.includes('Reviews'));
  assert.strictEqual(p2.calls.filter(c => c[0] === 'reviews').length, 0);
  n++;
  console.log('v1.2 features: all ' + n + ' groups passed');
})().catch(e => { console.error(e); process.exit(1); });
