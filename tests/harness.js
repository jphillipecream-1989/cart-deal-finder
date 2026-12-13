// Shared jsdom harness: loads the extension's content scripts into a fake page with a fake chrome.* and AliExpress API.
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
// same order as manifest.json: api.js (mocked here) loads before store/ui/engine
const BEFORE_API = ['md5.js', 'core.js', 'settings.js', 'i18n.js'];
const AFTER_API = ['store.js', 'ui.js', 'engine.js'];

const tick = ms => new Promise(r => setTimeout(r, ms || 10));
async function until(fn, ms) { for (let i = 0; i < (ms || 3000) / 10; i++) { if (await fn()) return true; await tick(10); } throw new Error('timeout waiting for condition'); }

// opts: { url, body, settings, local, api: {...overrides}, hashes: {url: hash}, scripts: ['cart.js'], lang }
async function page(opts) {
  const dom = new JSDOM('<!DOCTYPE html><html><body>' + (opts.body || '') + '</body></html>', { url: opts.url, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  w.matchMedia = () => ({ matches: false, addEventListener() {} });
  w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
  Object.defineProperty(w.navigator, 'language', { value: opts.lang || 'en-CA', configurable: true });
  const downloads = [];
  w.HTMLAnchorElement.prototype.click = function () { if (this.download) downloads.push(this.download); };
  const listeners = { changed: [], message: [] };
  const localData = JSON.parse(JSON.stringify(opts.local || {}));
  const syncData = opts.syncData || Object.assign({}, opts.settings || {});
  const messages = [];
  const pick = (data, keys) => {
    if (keys == null) return JSON.parse(JSON.stringify(data));
    if (typeof keys === 'string') return keys in data ? { [keys]: JSON.parse(JSON.stringify(data[keys])) } : {};
    if (Array.isArray(keys)) { const o = {}; for (const k of keys) if (k in data) o[k] = JSON.parse(JSON.stringify(data[k])); return o; }
    const o = {}; for (const [k, d] of Object.entries(keys)) o[k] = k in data ? JSON.parse(JSON.stringify(data[k])) : d; return o;
  };
  const area = (data, name) => ({
    get: (keys, cb) => { const v = pick(data, keys); if (cb) cb(v); return Promise.resolve(v); },
    set: (obj, cb) => { const changes = {}; for (const [k, v] of Object.entries(obj)) { changes[k] = { oldValue: data[k], newValue: v }; data[k] = JSON.parse(JSON.stringify(v)); }
      listeners.changed.forEach(fn => fn(changes, name)); if (cb) cb(); return Promise.resolve(); },
    remove: (keys, cb) => { for (const k of [].concat(keys)) delete data[k]; if (cb) cb(); return Promise.resolve(); }
  });
  w.chrome = {
    storage: { sync: area(syncData, 'sync'), local: area(localData, 'local'), onChanged: { addListener: fn => listeners.changed.push(fn) } },
    runtime: {
      sendMessage: async msg => {
        messages.push(msg);
        if (msg.type === 'acdf-hash') return { hashes: msg.urls.map(u => (opts.hashes || {})[u.replace(/_120x120\.jpg$/, '')] || null) };
        return {};
      },
      onMessage: { addListener: fn => listeners.message.push(fn) }
    }
  };
  for (const f of BEFORE_API) w.eval(read(f));
  const calls = [];
  class CaptchaError extends Error {}
  w.ACDF_API = Object.assign({
    CaptchaError, setPace() {}, sleep: () => Promise.resolve(),
    detectContext: async () => ({ shipTo: 'CA', currency: 'CAD', locale: 'en_US', lang: 'en', province: '', city: '' }),
    fetchCart: async () => ({ items: [], hasMore: false }),
    pdp: async () => { throw new Error('no pdp fixture'); },
    imageSearch: async () => [],
    textSearch: async () => ({ items: [], resultType: 'normal_result' }),
    reviews: async () => null
  }, opts.api || {});
  // record calls
  for (const k of ['pdp', 'imageSearch', 'textSearch', 'fetchCart', 'reviews']) {
    const fn = w.ACDF_API[k];
    w.ACDF_API[k] = async (...a) => { calls.push([k, ...a.slice(1).map(x => (x && typeof x === 'object' ? x.productId || JSON.stringify(x) : x))]); return fn(...a); };
  }
  for (const f of AFTER_API) w.eval(read(f));
  for (const f of opts.scripts || []) w.eval(read(f));
  await tick(20);
  return {
    w, dom, calls, messages, downloads, localData, syncData,
    send: msg => new Promise(res => { let done = false; for (const fn of listeners.message) { const r = fn(msg, {}, v => { done = true; res(v); }); if (r !== true && !done) {} } }),
    shadow: id => w.document.getElementById(id).shadowRoot,
    text: id => w.document.getElementById(id).shadowRoot.textContent
  };
}

// fixture builders
const IMG = id => 'https://ae-pic-a1.aliexpress-media.com/kf/' + id + '.jpg';
function searchItem(id, price, title, extra = {}) {
  return Object.assign({
    productId: id, title: { displayTitle: title }, prices: { salePrice: { minPrice: price } },
    image: { imgUrl: '//ae-pic-a1.aliexpress-media.com/kf/' + id + '.jpg' }, trade: { tradeDesc: '1,000+ sold' }, sellingPoints: []
  }, extra);
}
function pdpResult({ paths, props, prices, ship, selected, store = '4.9', positive = '98.0%', images = [], title = '', orig = {}, seller = {} }) {
  return {
    PRODUCT_TITLE: { text: title },
    SKU: { skuProperties: props || [], skuPaths: paths, selectedSkuIdStr: selected },
    PRICE: { skuIdStrPriceInfoMap: Object.fromEntries(Object.entries(prices).map(([k, v]) => [k, { salePriceLocal: 'C$' + v.toFixed(2) + '|0|0', salePriceString: 'C$' + v.toFixed(2), originalPrice: orig[k] != null ? { value: orig[k] } : undefined }])) },
    SHIPPING: { deliveryLayoutInfo: [{ bizData: ship }] },
    SHOP_CARD_PC: { benefitInfoList: [{ title: 'store rating', value: store }, { title: 'positive reviews', value: positive }], storeName: 'Store', sellerInfo: seller },
    PC_RATING: { rating: '4.8', totalValidNum: 40, otherText: '100 sold' },
    HEADER_IMAGE_PC: { imagePathList: images }
  };
}
const shipCN = (fee, max = 20) => ({ deliveryOptionCode: 'STD', displayAmount: fee, shippingFee: fee ? 'charge' : 'free', shipFrom: 'China', shipFromCode: 'CN', deliveryDayMin: 8, deliveryDayMax: max });
const TIP_PROP = vals => [{ skuPropertyId: 200231261, skuPropertyName: 'Tip', skuPropertyValues: vals.map((v, i) => ({ propertyValueIdLong: 100 + i, propertyValueDisplayName: v })) }];

module.exports = { page, until, tick, IMG, searchItem, pdpResult, shipCN, TIP_PROP, read };
