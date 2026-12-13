require('../core.js');
const C = globalThis.ACDF;
const assert = require('assert');
let n = 0; const t = (name, fn) => { fn(); n++; };

t('parsePrice', () => {
  assert.strictEqual(C.parsePrice('C$6.73'), 6.73);
  assert.strictEqual(C.parsePrice('C$6.73|6|73'), 6.73);
  assert.strictEqual(C.parsePrice('Shipping: C$6.38'), 6.38);
  assert.strictEqual(C.parsePrice('CA $1,234.56'), 1234.56);
  assert.strictEqual(C.parsePrice('1.234,56 €'), 1234.56);
  assert.strictEqual(C.parsePrice('12,50 €'), 12.5);
  assert.strictEqual(C.parsePrice('<font color="#606472">Shipping Fee: C$6.38</font>'), 6.38);
  assert.strictEqual(C.parsePrice('Free shipping'), null);
  assert.strictEqual(C.parsePrice(5.6), 5.6);
});

t('tokens/titleSim/buildQuery', () => {
  const a = 'OSS Soldering Solder Iron Tips Tip For HAKKO Quick OSS TEAM T12 T12-X T12-D ST91 ST92 Soldering Station';
  const b = 'OSS T12 Series Soldering Iron Tips Welding Head T12-KU/KUS/SKUS/IS/BJS Universal for T12 Soldering Station';
  const c = 'Women Summer Dress Floral Print Casual Beach';
  assert(C.titleSim(a, b) > 0.25, 'similar titles ' + C.titleSim(a, b));
  assert(C.titleSim(a, c) === 0);
  assert.strictEqual(C.buildQuery(a, 8), 'oss soldering solder iron tips tip hakko quick');
});

t('thumbUrl', () => {
  assert.strictEqual(C.thumbUrl('//ae-pic-a1.aliexpress-media.com/kf/Sabc.png'), 'https://ae-pic-a1.aliexpress-media.com/kf/Sabc.png_120x120.jpg');
  assert.strictEqual(C.thumbUrl('https://ae-pic-a1.aliexpress-media.com/kf/Sabc.jpg_960x960.jpg'), 'https://ae-pic-a1.aliexpress-media.com/kf/Sabc.jpg_120x120.jpg');
  assert.strictEqual(C.thumbUrl('https://ae-pic-a1.aliexpress-media.com/kf/Sabc.jpg_220x220q75.jpg_.avif', 80), 'https://ae-pic-a1.aliexpress-media.com/kf/Sabc.jpg_80x80.jpg');
});

t('dhash + hamming', () => {
  const W = 64, H = 64;
  const img = (f) => { const g = new Float32Array(W*H); for (let y=0;y<H;y++) for (let x=0;x<W;x++) g[y*W+x] = f(x,y); return g; };
  const base = img((x,y) => 128 + 100*Math.sin(x/7) * Math.cos(y/9));
  const brighter = img((x,y) => 150 + 100*Math.sin(x/7) * Math.cos(y/9));       // same picture, brighter
  const noisy = img((x,y) => 128 + 100*Math.sin(x/7) * Math.cos(y/9) + ((x*13+y*7)%5) - 2);
  const other = img((x,y) => 128 + 100*Math.cos(x/3 + y/4));
  const hb = C.dhashFromGray(base, W, H);
  assert.strictEqual(hb.length, 16);
  assert.strictEqual(C.hamming(hb, C.dhashFromGray(brighter, W, H)), 0);
  assert(C.hamming(hb, C.dhashFromGray(noisy, W, H)) <= 6);
  assert(C.hamming(hb, C.dhashFromGray(other, W, H)) > 18, 'different ' + C.hamming(hb, C.dhashFromGray(other, W, H)));
  assert.strictEqual(C.minDistance([hb, 'ffffffffffffffff'], ['0000000000000000', hb]), 0);
  assert.strictEqual(C.minDistance([], [hb]), null);
});

t('parseSearchHtml', () => {
  const html = '<script>window._dida_config_ = {"pageName":"search-pc"};/*!-->init-data-start--*/\nwindow._dida_config_._init_data_= { data: {"data":{"root":{"fields":{"mods":{"itemList":{"content":[{"productId":"1","title":{"displayTitle":"X"},"prices":{"salePrice":{"minPrice":1.5}}}]}},"pageInfo":{"searchResultType":"normal_result","totalResults":5}}}}} }\n/*!-->init-data-end--*/</script>';
  const r = C.parseSearchHtml(html);
  assert.strictEqual(r.items.length, 1); assert.strictEqual(r.resultType, 'normal_result');
  assert.strictEqual(C.parseSearchHtml('<html>punish x5secdata</html>').captcha, true);
  assert.strictEqual(C.parseSearchHtml('<html>nothing</html>').captcha, false);
});

t('skuIndex + matchVariant + skuPrice', () => {
  const result = {
    SKU: {
      selectedSkuIdStr: '101',
      skuProperties: [
        { skuPropertyId: 14, skuPropertyName: 'Color', skuPropertyValues: [
          { propertyValueIdLong: 1, propertyValueDisplayName: 'Black' }, { propertyValueIdLong: 2, propertyValueDisplayName: 'White' }] },
        { skuPropertyId: 5, skuPropertyName: 'Size', skuPropertyValues: [
          { propertyValueIdLong: 10, propertyValueDisplayName: 'XL' }, { propertyValueIdLong: 11, propertyValueDisplayName: 'L' }] },
        { skuPropertyId: 200007763, skuPropertyName: 'Ships From', skuPropertyValues: [
          { propertyValueIdLong: 201336100, propertyValueDisplayName: 'China', skuPropertySendGoodsCountryCode: 'CN' },
          { propertyValueIdLong: 201336106, propertyValueDisplayName: 'United States', skuPropertySendGoodsCountryCode: 'US' }] }
      ],
      skuPaths: [
        { skuIdStr: '101', skuAttr: '14:1;5:10;200007763:201336100', salable: true, skuStock: 5 },
        { skuIdStr: '102', skuAttr: '14:1;5:10;200007763:201336106', salable: true, skuStock: 5 },
        { skuIdStr: '103', skuAttr: '14:2#Snow White;5:10;200007763:201336100', salable: true, skuStock: 5 },
        { skuIdStr: '104', skuAttr: '14:1;5:11;200007763:201336100', salable: true, skuStock: 0 }
      ]
    },
    PRICE: { skuIdStrPriceInfoMap: { '101': { salePriceLocal: 'C$3.10|3|10' }, '102': { salePriceString: 'C$4.20' }, '103': { salePriceLocal: 'C$2.00|2|00' } } }
  };
  const idx = C.skuIndex(result);
  assert.strictEqual(idx.paths.length, 4);
  assert.deepStrictEqual(idx.paths.map(p => p.shipFrom), ['CN', 'US', 'CN', 'CN']);
  assert.strictEqual(idx.paths[2].name, 'Snow White / XL');
  assert.strictEqual(idx.paths[3].salable, false);
  const mv = C.matchVariant('Color: Black, Size: XL, Ships From: China', idx.paths);
  assert.deepStrictEqual(mv.paths.map(p => p.skuIdStr).sort(), ['101', '102']);
  assert.strictEqual(mv.confidence, 'exact');
  const mv2 = C.matchVariant('Black XXL', idx.paths);
  assert.notStrictEqual(mv2.confidence, 'exact');
  assert.strictEqual(C.matchVariant('', idx.paths).confidence, 'unknown');
  assert.strictEqual(C.skuPrice(result, '101'), 3.10);
  assert.strictEqual(C.skuPrice(result, '102'), 4.20);
  // T12 style
  const t12 = C.matchVariant('T12-KU', [{ skuIdStr: 'a', name: 'T12-KU', salable: true }, { skuIdStr: 'b', name: 'T12-KUS', salable: true }, { skuIdStr: 'c', name: 'T12-BL', salable: true }]);
  assert.deepStrictEqual(t12.paths.map(p => p.skuIdStr), ['a']); assert.strictEqual(t12.confidence, 'exact');
});

t('readShipping', () => {
  const ok = { SHIPPING: { selectedDeliveryOptionCode: 'CAINIAO_STANDARD', deliveryLayoutInfo: [{ bizData: { deliveryOptionCode: 'CAINIAO_STANDARD', displayAmount: 5.6, shippingFee: 'charge', shipFrom: 'China', deliveryDayMin: 8, deliveryDayMax: 19, deliveryProviderName: 'AliExpress Standard Shipping' } }] } };
  const r = C.readShipping(ok);
  assert.deepStrictEqual([r.fee, r.from, r.minDays, r.maxDays, r.unreachable], [5.6, 'China', 8, 19, false]);
  const free = { SHIPPING: { deliveryLayoutInfo: [{ bizData: { deliveryOptionCode: 'X', shippingFee: 'free', shipFrom: 'United States' } }] } };
  assert.strictEqual(C.readShipping(free).fee, 0);
  const un = { SHIPPING: { deliveryLayoutInfo: [{ bizData: { shipFrom: 'Russian Federation', unreachable: true, shipFromCode: 'RU' } }] } };
  assert.strictEqual(C.readShipping(un).unreachable, true);
  assert.strictEqual(C.readShipping({}).known, false);
});

t('parseCart', () => {
  const data = { data: {
    app_cart_pagination_container_page: { compName: 'app_cart_pagination_container', hasMore: false },
    app_cart_product_component_group_ahe_product_1: { compName: 'app_cart_product_component_group_ahe', fields: {
      priceViews: [{ priceType: 'showPrice', value: 6.73, formattedAmount: 'C$6.73' }, { priceType: 'crossedPrice', value: 8.53 }],
      itemView: { cartId: 81026808396741, itemId: 1005004347769108, skuId: '12000028849885757', title: 'OSS T12', imageUrl: 'https://x/a.jpg', sku: { skuInfo: 'T12-KU' }, valid: true, status: 'VALID' },
      logisticsView: { freeShipping: false, freightCost: 'Shipping: C$6.38', deliveryDays: 19, deliveryText: '<span>Delivery: Dec 20 - 31</span>' },
      quantityView: { current: 2 }, shopView: { name: 'Phonenix Store' }, checkbox: { selected: true } } },
    app_cart_product_component_group_ahe_product_2: { compName: 'app_cart_product_component_group_ahe', fields: {
      priceViews: [{ priceType: 'showPrice', value: 2 }], itemView: { cartId: 2, itemId: 3, skuId: '4', title: 'Y', imageUrl: '' },
      logisticsView: { freeShipping: true, freightCost: 'Free shipping' }, quantityView: { current: 1 } } }
  } };
  const r = C.parseCart(data);
  assert.strictEqual(r.items.length, 2);
  const a = r.items[0];
  assert.deepStrictEqual([a.itemId, a.skuId, a.unitPrice, a.qty, a.shipFee, a.deliveryDays, a.skuInfo, a.deliveryText], ['1005004347769108', '12000028849885757', 6.73, 2, 6.38, 19, 'T12-KU', 'Delivery: Dec 20 - 31']);
  assert.strictEqual(r.items[1].shipFee, 0);
});

t('npiForSku', () => {
  assert.strictEqual(C.npiForSku('123', 'CAD', 'CA'), '6@dis!CAD!1!1!!!1!1!@0!123!sea!CA!0!ABX!1!0!');
});

console.log('all ' + n + ' core tests passed');

// ---- added: parsing helpers, settings schema, translations ----
require('../settings.js'); require('../i18n.js');
const S = globalThis.ACDF_SETTINGS, I = globalThis.ACDF_I18N;
assert.strictEqual(C.parseSold('1,000+ sold'), 1000);
assert.strictEqual(C.parseSold('10K+ sold'), 10000);
assert.strictEqual(C.parseSold('51 sold'), 51);
assert.strictEqual(C.parseSold(''), null);
assert.strictEqual(C.parseNum('97.8%'), 97.8);
assert.strictEqual(C.parseNum('4,9'), 4.9);
assert.strictEqual(C.normalizeSearchItem({ productId: 1, sellingPoints: [{ sellingPointTagId: 'welcomedeal_test' }] }, 'x').welcome, true);
assert.strictEqual(C.normalizeSearchItem({ productId: 1, sellingPoints: [{ sellingPointTagId: 'choice_atm' }] }, 'x').welcome, false);
assert.strictEqual(S.sanitize('deepCheck', 99), 10);
assert.strictEqual(S.sanitize('deepCheck', 'abc'), 4);
assert.strictEqual(S.sanitize('shipTo', 'ca'), 'CA');
assert.strictEqual(S.sanitize('shipTo', 'canada'), '');
assert.strictEqual(S.sanitize('matchMode', 'weird'), 'balanced');
assert.deepStrictEqual(S.sanitizeAll({}), S.DEFAULTS);
// every UI string and every setting label exists in every language
const langs = Object.keys(I.STR);
for (const l of langs) for (const k of Object.keys(I.STR.en)) assert(k in I.STR[l], l + ' is missing ' + k);
for (const g of S.SCHEMA) {
  assert('group.' + g.group in I.STR.en, 'missing group label ' + g.group);
  for (const it of g.items) {
    assert('set.' + it.key in I.STR.en, 'missing label for setting ' + it.key);
    for (const o of it.options || []) assert('opt.' + it.key + '.' + o in I.STR.en, 'missing option label ' + it.key + '.' + o);
  }
}
const placeholders = s => (s.match(/\{\w+\}/g) || []).sort().join();
for (const k of Object.keys(I.STR.en)) for (const l of langs) assert.strictEqual(placeholders(I.STR[l][k]), placeholders(I.STR.en[k]), l + ' placeholder mismatch in ' + k);
console.log('settings + i18n checks passed (' + langs.join(', ') + ')');

// ---- v1.1: history, fake-sale, bait price, store check ----
{
  const D = 864e5, now = 1e12;
  let pts = [];
  pts = C.appendPoint(pts, { t: now, p: 10, s: 2, c: 'CAD', to: 'CA' });
  pts = C.appendPoint(pts, { t: now + 3600e3, p: 10, s: 2, c: 'CAD', to: 'CA' });
  assert.strictEqual(pts.length, 1, 'same price within 6h is not stored twice');
  pts = C.appendPoint(pts, { t: now + 7 * 3600e3, p: 10, s: 2, c: 'CAD', to: 'CA' });
  assert.strictEqual(pts.length, 2, 'same price after 6h is stored');
  pts = C.appendPoint(pts, { t: now + 8 * 3600e3, p: 9, s: 2, c: 'CAD', to: 'CA' });
  assert.strictEqual(pts.length, 3, 'price change always stored');
  let capped = []; for (let i = 0; i < 30; i++) capped = C.appendPoint(capped, { t: now + i * D, p: i, s: 0, c: 'CAD', to: 'CA' }, 10);
  assert.strictEqual(capped.length, 10); assert.strictEqual(capped[0].p, 20);
  const hist = [{ t: now, p: 8, s: 1, c: 'CAD', to: 'CA', o: 40 }, { t: now + 5 * D, p: 10, s: 1, c: 'CAD', to: 'CA', o: 40 }, { t: now + 10 * D, p: 12, s: 1, c: 'CAD', to: 'CA', o: 40 }, { t: now, p: 1, s: 1, c: 'USD', to: 'US' }];
  const sum = C.summarizeHistory(hist, { c: 'CAD', to: 'CA', p: 12, o: 40 });
  assert.strictEqual(sum.count, 3, 'other currency/ship-to ignored');
  assert.strictEqual(sum.low.p, 8); assert.strictEqual(sum.high.p, 12);
  assert.strictEqual(sum.wasCheaper.p, 8); assert.strictEqual(sum.inflatedOriginal, 40);
  assert(!C.summarizeHistory(hist.slice(0, 2), { c: 'CAD', to: 'CA', p: 10, o: 40 }).inflatedOriginal, 'needs 3+ points over 7+ days');
  assert(!C.summarizeHistory(hist, { c: 'CAD', to: 'CA', p: 12, o: 13 }).inflatedOriginal, 'plausible original is fine');
  const mk = prices => ({ SKU: { skuPaths: Object.keys(prices).map(k => ({ skuIdStr: k, skuAttr: '', salable: true })) }, PRICE: { skuIdStrPriceInfoMap: Object.fromEntries(Object.entries(prices).map(([k, v]) => [k, { salePriceString: 'C$' + v }])) } });
  const bait = C.variantPriceSummary(mk({ a: 1, b: 20, c: 22, d: 24 }));
  assert.strictEqual(bait.bait, true); assert.strictEqual(bait.median, 21); assert.strictEqual(bait.cheapest.skuIdStr, 'a');
  assert.strictEqual(C.variantPriceSummary(mk({ a: 18, b: 20, c: 22 })).bait, false);
  assert.strictEqual(C.variantPriceSummary(mk({ a: 1, b: 20 })).bait, false, 'needs 3+ variants');
  const shop = (years, pos, rating, extra) => ({ SHOP_CARD_PC: Object.assign({ sellerInfo: { openedYear: years }, benefitInfoList: [{ title: 'positive reviews', value: pos }, { title: 'store rating', value: rating }] }, extra || {}), PC_RATING: { rating: '4.8', totalValidNum: 50 } });
  assert.strictEqual(C.storeCheck(shop(6, '98.0%', '4.9')).verdict, 'solid');
  assert.strictEqual(C.storeCheck(shop(0, '85.0%', '4.9')).verdict, 'careful');
  assert.strictEqual(C.storeCheck({}).verdict, 'unknown');
  console.log('history, bait-price and store-check logic passed');
}
assert.strictEqual(C.currencySymbol({ PRICE: { skuIdStrPriceInfoMap: { a: { salePriceLocal: 'C$6.73|6|73' } } } }), 'C$');
assert.strictEqual(C.currencySymbol({ PRICE: { targetSkuPriceInfo: { salePriceString: 'US $12.00' } } }), 'US $');
assert.strictEqual(C.currencySymbol({ PRICE: { targetSkuPriceInfo: { salePriceString: '5,00 €' } } }), '€');
assert.strictEqual(C.currencySymbol({}), null);
console.log('currency symbol detection passed');
