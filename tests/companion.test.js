// Order Tracker add-on: parsing (shapes seen live, Dec 2026, personal data replaced), deadlines,
// the refresh/notification loop in a page, and the Orders page.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const DIR = path.join(__dirname, '..', 'companion', 'order-tracker');
const read = f => fs.readFileSync(path.join(DIR, f), 'utf8');
global.window = global;
eval(read('ordercore.js'));
const A = global.AOT;
const DAY = 864e5;
const tick = ms => new Promise(r => setTimeout(r, ms || 10));

// ---------- fixtures ----------
const orderComp = (id, date, status, extra) => ({ fields: Object.assign({
  orderId: id, orderDateText: date, statusText: status, storeName: 'Shop1105056114 Store', storePageUrl: '//www.aliexpress.com/store/1105056114',
  totalPriceText: 'C$24.98', currencyCode: 'CAD', orderDetailUrl: 'https://www.aliexpress.com/p/order/detail.html?orderId=' + id,
  buttons: [{ type: 'CONFIRM_GOODS' }, { type: 'TRACKING' }],
  orderLines: [{ itemTitle: '850 Hot Air Gun Nozzle', itemImgUrl: 'https://ae-pic-a1.aliexpress-media.com/kf/n.jpg', productId: '1005009647742181', skuId: '12000049759892474', quantity: 1, itemPriceText: 'C$23.79', skuAttrs: [{ text: 'Color:12pcs' }], itemExtraInfo: 'C$1 coupon if delayed' }]
}, extra || {}) });
const render = {
  data: {
    pc_om_list_header_action_110846: { fields: { statusTab: 'all', searchOption: 'order' }, id: '110846', tag: 'pc_om_list_header_action' },
    pc_om_list_body_109702: { fields: { hasMore: true, pageIndex: 1, pageSize: 10 }, id: '109702' },
    pc_om_list_order_8217186468140957: orderComp('8217186468140957', 'Dec 6, 2026', 'Awaiting delivery'),
    pc_om_list_order_8216000000000001: orderComp('8216000000000001', 'Nov 2, 2026', 'Completed', { buttons: [] })
  },
  linkage: { common: { compress: true }, input: ['pc_om_list_header_action_110846', 'pc_om_list_body_109702'], request: ['x'], signature: 'sig' },
  hierarchy: { structure: { pc_om_list_page_109694: ['pc_om_list_body_109702'] } },
  endpoint: { mode: 'pc', protocolVersion: '1.0' }
};
const detail = { data: {
  detail_order_status_block_111818: { fields: { title: 'Awaiting delivery', countDownPattern: '{0} days', gmtTrigger: Date.UTC(2027, 1, 20, 12), reminder: 'The system will automatically confirm receipt after {0}.' } },
  detail_service_progress_bar_202361: { fields: { title: 'Fast delivery: active', nodes: [{ text: 'Paid', time: 'Dec 6, 2026' }, { text: 'C$ 1.00', time: 'Dec 23, 2026' }, { text: 'Delivery guarantee', time: 'Jan 11, 2027' }] } },
  'detail_order_services_sv3-8217186468140957': { fields: { data: [{ title: 'Fast delivery', content: 'Apply for C$ 1.00 coupon code if delayed by Dec 21, 2026 · Refund if no delivery before Jan 11, 2027 · Refund if items damaged' }, { title: 'Free returns', content: 'Not satisfied with your order? Send it back within 90 days after order was placed.' }] } },
  detail_simple_order_info_component_111820: { fields: { orderCreatTime: 'Dec 6, 2026', orderShipTime: 'Dec 7, 2026', receiverName: 'SHOULD NOT BE READ' } }
} };
const track = { module: {
  fastDeliveryInfoDTO: { fdTitle: 'Fast delivery', fdContentList: ['Apply for C$1.00 coupon code if delayed by Dec 21, 2026', 'Refund if no delivery before Jan 11, 2027', 'Refund if items damaged', 'Refund if package lost'] },
  logisticsReceiverInfo: { name: 'J. Doe', address: '1 Example St', phone: '+1 555 0100' },
  trackingDetailLineList: [{
    mailNo: 'JY26CA10A001043196', logisticsCarrierName: 'AliExpress Selection Standard',
    etaInfo: { beginEtaTime: Date.UTC(2026, 11, 13), endEtaTime: Date.UTC(2026, 11, 21), etaTimeText: 'Dec 13 - 21' },
    detailList: [
      { time: Date.UTC(2026, 11, 11, 18, 34), trackingDetailDesc: 'Your package arrived at local airport', trackingPrimaryCode: 'AE_LH_ARRIVE' },
      { time: Date.UTC(2026, 11, 12, 0, 7), trackingDetailDesc: 'Package leaving origin country/region.', trackingPrimaryCode: 'AE_LH_DEPART' }
    ],
    packageItemList: [{ itemId: '1005009647742181' }]
  }]
} };

let n = 0;
// list
const L = A.parseOrderList(render);
assert.strictEqual(L.orders.length, 2); assert.strictEqual(L.hasMore, true); assert.strictEqual(L.pageIndex, 1);
const o0 = L.orders.find(o => o.orderId === '8217186468140957');
assert.strictEqual(o0.status, 'Awaiting delivery'); assert.strictEqual(o0.total, 'C$24.98'); assert(o0.canConfirm && o0.hasTracking);
assert.strictEqual(o0.storeUrl, 'https://www.aliexpress.com/store/1105056114');
assert.strictEqual(o0.lines[0].variant, 'Color:12pcs'); assert.strictEqual(new Date(o0.date).getDate(), 6);
n++;
// ultron requests
const tp = A.tabParams(render, 'shipped');
assert.strictEqual(tp.operator, 'pc_om_list_header_action_110846');
assert.strictEqual(JSON.parse(tp.data).pc_om_list_header_action_110846.fields.statusTab, 'shipped');
assert.deepStrictEqual(Object.keys(JSON.parse(tp.data)), ['pc_om_list_header_action_110846', 'pc_om_list_body_109702']);
assert.deepStrictEqual(Object.keys(JSON.parse(tp.linkage)), ['common', 'input', 'request', 'signature']);
assert(JSON.parse(tp.hierarchy).structure);
const pp = A.pageParams(render, 2, 'shipped');
assert.strictEqual(pp.operator, 'pc_om_list_body_109702');
assert.strictEqual(JSON.parse(pp.data).pc_om_list_body_109702.fields.pageIndex, 2);
assert.strictEqual(JSON.parse(pp.data).pc_om_list_header_action_110846.fields.statusTab, 'shipped');
assert.strictEqual(render.data.pc_om_list_body_109702.fields.pageIndex, 1, 'render not mutated');
n++;
// detail + tracking
const D = A.parseOrderDetail(detail);
assert.strictEqual(D.autoConfirmAt, Date.UTC(2027, 1, 20, 12));
assert.strictEqual(new Date(D.nodes[2].time).getFullYear(), 2027);
assert.strictEqual(D.services.length, 2);
assert(!JSON.stringify(D).includes('SHOULD NOT BE READ'));
const T = A.parseTracking(track);
assert.strictEqual(T.mailNo, 'JY26CA10A001043196'); assert.strictEqual(T.etaText, 'Dec 13 - 21');
assert.strictEqual(T.events[0].code, 'AE_LH_DEPART', 'newest event first');
assert.strictEqual(T.delivered, false); assert.strictEqual(T.protection.length, 4);
assert(!/Example St|555 0100|J\. Doe/.test(JSON.stringify(T)), 'receiver block never kept');
n++;
// deadlines
const order = Object.assign({}, o0, { detail: D, tracking: T });
const dl = A.deadlines(order);
assert.deepStrictEqual(dl.map(d => d.kind), ['lateCoupon', 'noDelivery', 'autoConfirm', 'returnBy']);
assert.strictEqual(dl[0].amount, 'C$1.00');
assert.strictEqual(new Date(dl[1].at).getDate(), 11);
assert.strictEqual(Math.round((dl[3].at - o0.date) / DAY), 91, 'return by: 90 days after the order (end of day)');
// attention
let f = A.attention(order, { now: Date.UTC(2026, 11, 16), reminderDays: 7 });
assert.deepStrictEqual(f.map(x => x.kind + ':' + (x.deadline ? x.deadline.kind : '')), ['deadline:lateCoupon']);
f = A.attention(order, { now: Date.UTC(2026, 11, 26), reminderDays: 7 });
assert(f.some(x => x.kind === 'late' && x.days === 5)); assert(f.some(x => x.kind === 'stale' && x.days === 13));
const delivered = Object.assign({}, order, { tracking: Object.assign({}, T, { delivered: true }) });
f = A.attention(delivered, { now: Date.UTC(2027, 0, 8), reminderDays: 7 });
assert(!f.some(x => x.kind === 'late' || (x.deadline && x.deadline.kind === 'noDelivery')), 'delivered: no delivery reminders');
assert.strictEqual(A.parseDate('Refund if no delivery before Jan 11, 2027') !== null, true);
assert.strictEqual(A.parseDate('nothing here'), null);
n++;

// ---------- refresh loop in a page ----------
async function aliPage(opts) {
  const dom = new JSDOM('<!DOCTYPE html><body></body>', { url: 'https://www.aliexpress.com/', runScripts: 'outside-only' });
  const w = dom.window;
  const localData = JSON.parse(JSON.stringify(opts.local || {})), syncData = Object.assign({}, opts.settings || {}), messages = [];
  const area = data => ({
    get: (keys, cb) => { let v; if (keys && typeof keys === 'object' && !Array.isArray(keys)) { v = {}; for (const [k, d] of Object.entries(keys)) v[k] = k in data ? data[k] : d; }
      else { v = {}; for (const k of [].concat(keys)) if (k in data) v[k] = JSON.parse(JSON.stringify(data[k])); } cb(v); },
    set: (obj, cb) => { Object.assign(data, JSON.parse(JSON.stringify(obj))); if (cb) cb(); }
  });
  w.chrome = { storage: { local: area(localData), sync: area(syncData), onChanged: { addListener() {} } },
    runtime: { sendMessage: async m => { messages.push(m); return {}; }, onMessage: { addListener() {} } } };
  for (const f of ['ordercore.js', 'aoti18n.js']) w.eval(read(f));
  class CaptchaError extends Error {}
  w.AOT_API = Object.assign({ CaptchaError, setPace() {} }, opts.api);
  w.eval(read('orders.js'));
  return { w, localData, messages };
}
(async () => {
  const api = { activeOrders: async () => [Object.assign(JSON.parse(JSON.stringify(o0)), { tab: 'shipped' })], orderDetail: async () => D, tracking: async () => T };
  // first run near the late-coupon date -> one reminder; second forced run -> no repeat
  const realNow = Date.now;
  const p = await aliPage({ api });
  p.w.Date.now = () => Date.UTC(2026, 11, 16);
  let r = await p.w.__AOT_REFRESH__(true);
  assert.deepStrictEqual(Object.assign({}, r), { orders: 1, attention: 1 });
  const notes = p.messages.filter(m => m.type === 'aot-notify');
  assert.strictEqual(notes.length, 1); assert(/Late-delivery coupon/.test(notes[0].title)); assert(notes[0].url.includes('detail.html?orderId=8217186468140957'));
  assert.deepStrictEqual(p.messages.filter(m => m.type === 'aot-badge').map(m => m.n), [1]);
  assert(!/Example St|555 0100/.test(JSON.stringify(p.localData)), 'no address stored');
  r = await p.w.__AOT_REFRESH__(true);
  assert.strictEqual(p.messages.filter(m => m.type === 'aot-notify').length, 1, 'not repeated');
  r = await p.w.__AOT_REFRESH__(false);
  assert.strictEqual(r.skipped, 'not due');
  n++;
  // a failure keeps the previous orders and records the error
  const p2 = await aliPage({ api: { activeOrders: async () => { throw new Error('boom'); } }, local: { orders: { x: { orderId: 'x', lines: [], status: 'Awaiting delivery' } } } });
  r = await p2.w.__AOT_REFRESH__(true);
  assert.strictEqual(r.error, 'boom'); assert(p2.localData.orders.x); assert.strictEqual(p2.localData.ordersMeta.error, 'boom');
  n++;
  // ---------- Orders page ----------
  const dom = new JSDOM(read('orders.html').replace(/<script src="[^"]+"><\/script>/g, ''), { url: 'chrome-extension://abc/orders.html#orders', runScripts: 'outside-only' });
  const w = dom.window;
  w.matchMedia = () => ({ matches: false });
  const stored = { orders: { [o0.orderId]: Object.assign({}, order, { tab: 'shipped' }) }, ordersMeta: { lastRun: Date.UTC(2026, 11, 16) } };
  w.chrome = { storage: { local: { get: (k, cb) => cb(JSON.parse(JSON.stringify(stored))) }, sync: { get: (d, cb) => cb({}), set: (o, cb) => cb() }, onChanged: { addListener() {} } },
    runtime: { sendMessage: async () => ({}), getManifest: () => ({ version: '1.0.0' }) } };
  for (const f of ['ordercore.js', 'aoti18n.js', 'page.js']) w.eval(read(f));
  await tick(50);
  const txt = w.document.getElementById('view').textContent;
  assert(txt.includes('850 Hot Air Gun Nozzle') && txt.includes('JY26CA10A001043196'));
  assert(txt.includes('Latest: Package leaving origin country/region.'));
  assert(txt.includes('Refund if not delivered by') && txt.includes('Free return until') && txt.includes('Receipt is confirmed automatically'));
  assert(txt.includes('C$1.00 coupon if not delivered by'));
  n++;
  console.log('companion: all ' + n + ' groups passed');
})().catch(e => { console.error(e); process.exit(1); });
