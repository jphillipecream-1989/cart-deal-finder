// orderapi.js — reads your orders, order details and parcel tracking from inside your own logged-in
// AliExpress tab, with the same signed requests AliExpress' own Orders and Tracking pages make. Read-only.
(function (root) {
  'use strict';
  const A = root.AOT;

  class CaptchaError extends Error {
    constructor(url) { super('AliExpress wants a quick human verification'); this.name = 'CaptchaError'; this.url = url || null; }
  }

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let lastRequest = 0;
  let minGap = 900;
  function setPace(ms) { minGap = Math.max(300, Number(ms) || 900); }
  async function pace() {
    const wait = lastRequest + minGap + Math.random() * 400 - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequest = Date.now();
  }

  function cookie(name) {
    const m = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/[.$?*|{}()[\]\\/+^]/g, '\\$&') + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }

  function cookieParams() {
    const raw = cookie('aep_usuc_f');
    const out = {};
    for (const part of raw.split('&')) { const [k, v] = part.split('='); if (k) out[k] = v; }
    return out;
  }

  // ---- signed mtop calls (same scheme AliExpress' own pages use) ----
  async function mtop({ host = 'acs.aliexpress.com', api, appKey = '12574478', data, method = 'GET' }, attempt = 0) {
    await pace();
    const token = (cookie('_m_h5_tk') || '').split('_')[0];
    const t = Date.now();
    const body = JSON.stringify(data || {});
    const sign = root.ACDF_md5(token + '&' + t + '&' + appKey + '&' + body);
    let url = 'https://' + host + '/h5/' + api.toLowerCase() + '/1.0/?jsv=2.5.1&appKey=' + appKey + '&t=' + t +
      '&sign=' + sign + '&api=' + api + '&v=1.0&type=originaljson&dataType=json&timeout=15000';
    const opts = { credentials: 'include' };
    if (method === 'GET') url += '&data=' + encodeURIComponent(body);
    else { opts.method = 'POST'; opts.headers = { 'Content-Type': 'application/x-www-form-urlencoded' }; opts.body = 'data=' + encodeURIComponent(body); }
    const res = await fetch(url, opts);
    let json;
    try { json = await res.json(); } catch (e) { throw new Error(api + ': unreadable response (' + res.status + ')'); }
    const ret = String((json.ret && json.ret[0]) || '');
    if (ret.startsWith('SUCCESS')) return json.data;
    if (/TOKEN_EMPTY|TOKEN_EXOIRED|TOKEN_EXPIRED|ILLEGAL_SIGN/i.test(ret) && attempt < 2) return mtop({ host, api, appKey, data, method }, attempt + 1);
    if (/RGV587|USER_VALIDATE|FAIL_SYS_ILLEGAL_ACCESS/i.test(ret)) throw new CaptchaError(json.data && json.data.url);
    if (/TRAFFIC_LIMIT/i.test(ret) && attempt < 1) { await sleep(4000); return mtop({ host, api, appKey, data, method }, attempt + 1); }
    throw new Error(api + ': ' + ret);
  }

  function shipTo() { return (cookieParams().region || 'US').toUpperCase(); }

  // Active orders: the "Processing" and "Shipped" (awaiting delivery) tabs, up to maxPages pages each.
  async function activeOrders(maxPages) {
    const render = await mtop({ api: 'mtop.aliexpress.trade.buyer.order.list', method: 'POST', data: {} });
    const seen = new Map();
    for (const tab of ['processing', 'shipped']) {
      let cur = render;
      let params = A.tabParams(render, tab);
      for (let page = 1; params && page <= (maxPages || 3); page++) {
        const resp = await mtop({ api: 'mtop.aliexpress.trade.buyer.order.list', method: 'POST', data: { params: JSON.stringify(params), shipToCountry: shipTo(), _lang: 'en_US' } });
        const parsed = A.parseOrderList(resp);
        for (const o of parsed.orders) if (!seen.has(o.orderId)) seen.set(o.orderId, Object.assign(o, { tab }));
        if (!parsed.hasMore) break;
        cur = { data: Object.assign({}, cur.data, resp.data || {}), linkage: resp.linkage || cur.linkage, hierarchy: resp.hierarchy || cur.hierarchy, endpoint: resp.endpoint || cur.endpoint };
        params = A.pageParams(cur, parsed.pageIndex + 1, tab);
      }
    }
    return [...seen.values()];
  }

  async function orderDetail(orderId) {
    return A.parseOrderDetail(await mtop({ api: 'mtop.aliexpress.trade.buyer.order.detail', data: { tradeOrderId: String(orderId), _lang: 'en_US' } }));
  }

  async function tracking(orderId) {
    const tz = -new Date().getTimezoneOffset();
    const gmt = 'GMT' + (tz >= 0 ? '+' : '-') + String(Math.floor(Math.abs(tz) / 60)).padStart(2, '0') + ':' + String(Math.abs(tz) % 60).padStart(2, '0');
    return A.parseTracking(await mtop({
      api: 'mtop.ae.ld.querydetail',
      data: { tradeOrderId: String(orderId), tradeOrderLineId: '', terminalType: 'PC', needPageDisplayInfo: true, timeZone: gmt, _lang: 'en_US', _currency: cookieParams().c_tp || 'USD' }
    }));
  }

  root.AOT_API = { CaptchaError, setPace, sleep, mtop, activeOrders, orderDetail, tracking };
})(typeof globalThis !== 'undefined' ? globalThis : this);
