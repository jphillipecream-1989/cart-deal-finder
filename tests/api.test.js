// API layer: request signing, cart pagination (gzip+base64 "load more"), token retry, captcha detection.
const assert = require('assert');
const zlib = require('zlib');
const crypto = require('crypto');
globalThis.document = { cookie: '_m_h5_tk=tok123_999; aep_usuc_f=site=glo&c_tp=CAD&region=CA&b_locale=en_US' };
globalThis.location = { host: 'www.aliexpress.com', origin: 'https://www.aliexpress.com' };
require('../md5.js'); require('../core.js'); require('../api.js');
const API = globalThis.ACDF_API;
API.setPace(300);
const sentRequests = [];
let script = [];
globalThis.fetch = async (url, opts) => {
  sentRequests.push({ url, opts });
  const next = script.shift();
  if (!next) throw new Error('unexpected request ' + url);
  return { status: 200, json: async () => next, text: async () => next, redirected: false, url };
};
const comp = (id, hasMore) => ({
  ['app_cart_product_component_group_ahe_product_' + id]: { compName: 'app_cart_product_component_group_ahe', fields: { priceViews: [{ priceType: 'showPrice', value: 2 }], itemView: { cartId: id, itemId: 'i' + id, skuId: 's' + id, title: 't' + id }, logisticsView: { freightCost: 'Shipping: C$1.00' }, quantityView: { current: 1 } } },
  app_cart_pagination_container_page: { compName: 'app_cart_pagination_container', hasMore, fields: { currentPage: 1 } },
  global_cart_202294: { compName: 'global_cart', fields: { hasMore } }
});
(async () => {
  let n = 0;
  const ctx = await API.detectContext({});
  assert.deepStrictEqual([ctx.shipTo, ctx.currency, ctx.lang], ['CA', 'CAD', 'en']); n++;

  // signing: sign = md5(token & t & appKey & data)
  script = [{ ret: ['SUCCESS::ok'], data: { result: { ok: 1 } } }];
  await API.pdp(ctx, '123');
  const u = new URL(sentRequests[0].url);
  const expected = crypto.createHash('md5').update('tok123&' + u.searchParams.get('t') + '&12574478&' + u.searchParams.get('data')).digest('hex');
  assert.strictEqual(u.searchParams.get('sign'), expected, 'mtop signature');
  assert.strictEqual(JSON.parse(u.searchParams.get('data')).country, 'CA'); n++;

  // cart pagination: page 1 (hasMore) -> async page 2 -> done; duplicates merged
  sentRequests.length = 0;
  script = [
    { ret: ['SUCCESS::ok'], data: { data: Object.assign({}, comp(1, true), comp(2, true)), asyncHandler: { payloads: ['global_cart_202294'], md5: 'x' }, config: { pageName: 'cart' }, page: { root: 'global_cart_202294' } } },
    { ret: ['SUCCESS::ok'], data: { data: Object.assign({}, comp(2, false), comp(3, false)), asyncHandler: { payloads: ['global_cart_202294'] }, config: {}, page: {} } }
  ];
  const cart = await API.fetchCart(ctx);
  assert.deepStrictEqual(cart.items.map(i => i.cartId), ['1', '2', '3']);
  assert.strictEqual(cart.hasMore, false);
  const asyncReq = sentRequests[1];
  assert(/cart\.async/.test(asyncReq.url)); assert.strictEqual(asyncReq.opts.method, 'POST');
  const body = JSON.parse(decodeURIComponent(asyncReq.opts.body.replace(/^data=/, '')));
  assert.strictEqual(body.compress, true); assert.strictEqual(body.nextPage, true);
  const upstream = JSON.parse(zlib.gunzipSync(Buffer.from(body.params, 'base64')).toString());
  assert.strictEqual(upstream.operator, 'app_cart_pagination_container_page');
  assert.deepStrictEqual(Object.keys(upstream.data).sort(), ['app_cart_pagination_container_page', 'global_cart_202294']);
  assert.strictEqual(upstream.config.pageName, 'cart'); n++;

  // pagination failure keeps page 1 and reports hasMore
  script = [
    { ret: ['SUCCESS::ok'], data: { data: comp(7, true), asyncHandler: { payloads: [] }, config: {}, page: {} } },
    { ret: ['AE-CART-ERROR::x'], data: {} }
  ];
  const partial = await API.fetchCart(ctx);
  assert.deepStrictEqual([partial.items.length, partial.hasMore], [1, true]); n++;

  // expired token -> retried once
  sentRequests.length = 0;
  script = [{ ret: ['FAIL_SYS_TOKEN_EXOIRED::expired'] }, { ret: ['SUCCESS::ok'], data: { result: { ok: 2 } } }];
  assert.deepStrictEqual(await API.pdp(ctx, '5'), { ok: 2 });
  assert.strictEqual(sentRequests.length, 2); n++;

  // human verification -> CaptchaError
  script = [{ ret: ['RGV587_ERROR::SM::please slide'], data: { url: 'https://www.aliexpress.com/punish?x=1' } }];
  await assert.rejects(API.pdp(ctx, '6'), e => e instanceof API.CaptchaError && /punish/.test(e.url)); n++;

  // search page parsing + captcha page
  script = ['<script>/*!-->init-data-start--*/\nwindow._dida_config_._init_data_= { data: {"data":{"root":{"fields":{"mods":{"itemList":{"content":[{"productId":"9"}]}},"pageInfo":{"searchResultType":"normal_result"}}}}} }\n/*!-->init-data-end--*/</script>'];
  const sr = await API.textSearch(ctx, 'usb cable', 'US');
  assert.strictEqual(sr.items.length, 1);
  assert(/shipFromCountry=US/.test(sentRequests[sentRequests.length - 1].url));
  script = ['<html>punish x5secdata</html>'];
  await assert.rejects(API.textSearch(ctx, 'x'), e => e instanceof API.CaptchaError); n++;

  console.log('api: all ' + n + ' checks passed');
})().catch(e => { console.error(e); process.exit(1); });
