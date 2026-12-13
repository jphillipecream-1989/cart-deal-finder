// api.js — talks to AliExpress from inside your own logged-in tab (same cookies, same ship-to).
(function (root) {
  'use strict';
  const C = root.ACDF;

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

  // ---- context: ship-to country, currency, language ----
  async function detectContext(settings) {
    const ck = cookieParams();
    const ctx = {
      shipTo: (settings && settings.shipTo) || ck.region || '',
      currency: (settings && settings.currency) || ck.c_tp || '',
      locale: ck.b_locale || 'en_US',
      province: ck.province || '',
      city: ck.city || ''
    };
    if (!ctx.shipTo || !ctx.currency) {
      // Ask AliExpress what it is using for this session (geo-IP based when no ship-to is saved).
      try {
        const html = await fetch('/w/wholesale-usb-cable.html', { credentials: 'include' }).then(r => r.text());
        const m1 = html.match(/"ship_to_country":"([A-Z]{2})"/);
        const m2 = html.match(/"currency":"([A-Z]{3})"/);
        if (!ctx.shipTo && m1) ctx.shipTo = m1[1];
        if (!ctx.currency && m2) ctx.currency = m2[1];
      } catch (e) { /* fall through */ }
    }
    if (!ctx.shipTo || ctx.shipTo === 'CN') ctx.shipTo = 'US'; // AliExpress itself treats CN as US
    if (!ctx.currency) ctx.currency = 'USD';
    ctx.lang = (ctx.locale.split('_')[0] || 'en');
    return ctx;
  }

  // ---- cart ----
  // gzip + base64, the encoding the cart's "load more" request expects when compress=true
  async function gzipB64(str) {
    const stream = new Blob([new TextEncoder().encode(str)]).stream().pipeThrough(new CompressionStream('gzip'));
    const buf = new Uint8Array(await new Response(stream).arrayBuffer());
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  // Reads the whole cart. AliExpress returns it in pages (about 10 items each); further pages come from
  // the same "load more" request the cart page sends when you scroll down. Read-only: nothing is changed.
  async function fetchCart(ctx, maxPages) {
    const base = {
      _currency: ctx.currency, shipToCountry: ctx.shipTo, _state: ctx.province || '', _city: ctx.city || '',
      locale: ctx.locale, _saasRegion: 'aeg'
    };
    let cur = await mtop({ api: 'mtop.aliexpress.trade.cart.render', data: Object.assign({}, base, { bizParams: JSON.stringify({ platformType: 'DESKTOP', pcChoiceNewCart: 1, businessKey: '' }) }) });
    const items = [], seen = new Set(), groups = {};
    const addPage = d => {
      const p = C.parseCart(d);
      Object.assign(groups, p.groups || {});
      for (const it of p.items) if (!seen.has(it.cartId)) { seen.add(it.cartId); items.push(it); }
      return p.hasMore;
    };
    let hasMore = addPage(cur);
    for (let i = 0; hasMore && i < (maxPages || 15); i++) {
      const op = Object.keys(cur.data || {}).find(k => /pagination/.test(k));
      if (!op) break;
      const payloads = (cur.asyncHandler && cur.asyncHandler.payloads) || [];
      const upstream = {
        config: cur.config, operator: op, asyncHandler: cur.asyncHandler, page: cur.page,
        data: Object.fromEntries([op, ...payloads].filter(k => cur.data[k]).map(k => [k, cur.data[k]]))
      };
      let next;
      try {
        next = await mtop({
          api: 'mtop.aliexpress.trade.cart.async', method: 'POST',
          data: Object.assign({}, base, { compress: true, params: await gzipB64(JSON.stringify(upstream)), bizParams: JSON.stringify({ platformType: 'DESKTOP', pcChoiceNewCart: 1 }), nextPage: true })
        });
      } catch (e) {
        if (e instanceof CaptchaError) throw e;
        break; // keep what we have; the panel says the cart was only partly read
      }
      hasMore = addPage(next);
      cur = { config: next.config || cur.config, asyncHandler: next.asyncHandler || cur.asyncHandler, page: next.page || cur.page, data: Object.assign({}, cur.data, next.data || {}) };
    }
    // a group's title (with its promotion) can arrive on a different page than its items
    for (const it of items) if (!it.group && groups[it.cartId]) it.group = groups[it.cartId];
    return { items, hasMore };
  }

  // ---- product detail ----
  async function pdp(ctx, productId, skuIdStr) {
    const data = await mtop({
      api: 'mtop.aliexpress.pdp.pc.query',
      data: {
        productId: String(productId), _lang: ctx.lang + '_' + ctx.shipTo, _currency: ctx.currency, country: ctx.shipTo,
        province: ctx.province || '', city: ctx.city || '', channel: '', pdp_ext_f: '',
        pdpNPI: skuIdStr ? C.npiForSku(skuIdStr, ctx.currency, ctx.shipTo) : '',
        sourceType: '', clientType: 'pc',
        ext: JSON.stringify({ site: 'glo', crawler: false, host: location.host })
      }
    });
    if (!data || !data.result) throw new Error('product ' + productId + ': no detail data');
    return data.result;
  }

  // ---- AliExpress' own "Find similar" (image search) ----
  async function imageSearch(ctx, { image, productId, skuId, pageSize }) {
    const cna = cookie('cna') || 'pc-default-cookie';
    const params = {
      platform: 'pc', page: 1, pageSize: pageSize || 40, appId: '19587', isNewImageSearch: true, shpt_co: ctx.shipTo,
      _currency: ctx.currency, searchBizScene: 'imageSearch', locale: ctx.locale, _state: ctx.province || '',
      cookieId: cna, selectedStyleTab: 0, osf: 'cart_normal_item', clientType: 'pc', _city: ctx.city || '',
      sversion: 10000, sortOrder: 'default', sortType: 'default',
      image: String(image || '').replace(/^\/\//, 'https://').replace(/(\.(?:jpe?g|png|webp))_.*$/i, '$1'),
      productId: String(productId), skuId: String(skuId || ''), isSimilarPage: true, subScenario: 'find_similar',
      lang: ctx.lang, shipToCountry: ctx.shipTo, currency: ctx.currency
    };
    const data = await mtop({
      host: 'recom-acs.aliexpress.com', api: 'mtop.relationrecommend.AliexpressRecommend.recommend',
      appKey: '24815441', method: 'POST', data: { appId: '19587', params: JSON.stringify(params) }
    });
    const list = (data && data.mods && data.mods.itemList && data.mods.itemList.content) ||
      (data && data.data && data.data.mods && data.data.mods.itemList && data.data.mods.itemList.content) || [];
    return list;
  }

  // ---- keyword search (optionally restricted to a ships-from country) ----
  async function textSearch(ctx, query, shipFrom) {
    await pace();
    const slug = query.trim().replace(/\s+/g, '-');
    let url = '/w/wholesale-' + encodeURIComponent(slug) + '.html?SearchText=' + encodeURIComponent(query);
    if (shipFrom) url += '&shipFromCountry=' + encodeURIComponent(shipFrom);
    const res = await fetch(url, { credentials: 'include' });
    if (res.redirected && /punish|captcha|_____tmd_____/i.test(res.url)) throw new CaptchaError(res.url);
    const html = await res.text();
    const parsed = C.parseSearchHtml(html);
    if (parsed.captcha) throw new CaptchaError(location.origin + url);
    return parsed;
  }

  // ---- reviews: the same request the item page's review section makes ----
  // filter: 'all' | 'local' (buyers in your country) | 'image' (with photos). lang: 'en' | 'fr' (for translations)
  async function reviews(ctx, productId, opts) {
    const o = opts || {};
    await pace();
    const lang = o.lang === 'fr' ? 'fr_FR' : 'en_US';
    const url = 'https://feedback.aliexpress.com/pc/searchEvaluation.do?productId=' + encodeURIComponent(productId) +
      '&lang=' + lang + '&country=' + encodeURIComponent(ctx.shipTo) + '&page=' + (o.page || 1) + '&pageSize=' + (o.pageSize || 20) +
      '&filter=' + encodeURIComponent(o.filter || 'all') + '&sort=complex_default';
    const res = await fetch(url, { credentials: 'include' });
    if (res.redirected && /punish|captcha|_____tmd_____/i.test(res.url)) throw new CaptchaError(res.url);
    let j;
    try { j = await res.json(); } catch (e) { throw new Error('reviews: unreadable response (' + res.status + ')'); }
    return (j && j.data) || null;
  }

  root.ACDF_API = { CaptchaError, setPace, detectContext, fetchCart, pdp, imageSearch, textSearch, reviews, sleep, gzipB64, mtop };
})(typeof globalThis !== 'undefined' ? globalThis : this);
