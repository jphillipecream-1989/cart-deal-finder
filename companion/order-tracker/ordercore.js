// ordercore.js — pure parsing for AliExpress orders, order details and tracking. No DOM, no chrome.*.
// Requests are made in English so dates in AliExpress' service texts can be read; everything shown to
// the user is re-worded by this add-on in the user's language.
(function (root) {
  'use strict';
  const DAY = 864e5;
  const strip = v => String(v == null ? '' : v).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const abs = u => (u && String(u).startsWith('//') ? 'https:' + u : u || '');
  // "Dec 21, 2026", "Jan 11, 2027", "Dec. 11 2026"
  const DATE_RE = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})\b/i;
  const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11 };
  function parseDate(text) {
    const m = String(text || '').match(DATE_RE);
    if (!m) return null;
    // end of that day, local time: "before Jan 11" means you still have Jan 11
    return new Date(Number(m[3]), MONTHS[m[1].toLowerCase()], Number(m[2]), 23, 59, 0).getTime();
  }
  const money = text => { const m = String(text || '').match(/([A-Z]{0,3}\s?[$€£¥₩]\s?\d[\d.,]*|\d[\d.,]*\s?(?:[A-Z]{0,3}\s?[$€£¥₩]|[A-Z]{3}))/); return m ? m[1].replace(/\s+/g, ' ').replace(/([$€£¥₩])\s+(?=\d)/, '$1').trim() : ''; };

  // ---------- order list (mtop.aliexpress.trade.buyer.order.list, an "ultron" page) ----------
  function parseOrderList(data) {
    const comps = (data && data.data) || {};
    const orders = [];
    let body = null;
    for (const [key, comp] of Object.entries(comps)) {
      if (/^pc_om_list_body/.test(key) && comp && comp.fields) body = comp.fields;
      if (!/^pc_om_list_order_/.test(key) || !comp || !comp.fields) continue;
      const f = comp.fields;
      const buttons = (f.buttons || []).map(b => b && b.type).filter(Boolean);
      const date = Date.parse(f.orderDateText);
      orders.push({
        orderId: String(f.orderId),
        dateText: f.orderDateText || '',
        date: isFinite(date) ? date : null,
        status: strip(f.statusText),
        store: strip(f.storeName),
        storeUrl: abs(f.storePageUrl),
        total: strip(f.totalPriceText),
        currency: f.currencyCode || '',
        detailUrl: abs(f.orderDetailUrl) || ('https://www.aliexpress.com/p/order/detail.html?orderId=' + f.orderId),
        trackUrl: 'https://www.aliexpress.com/p/tracking/index.html?_addShare=n&tradeOrderId=' + f.orderId,
        canConfirm: buttons.includes('CONFIRM_GOODS'),
        hasTracking: buttons.includes('TRACKING'),
        lines: (f.orderLines || []).map(l => ({
          title: strip(l.itemTitle), img: abs(l.itemImgUrl), productId: String(l.productId || ''), skuId: String(l.skuId || ''),
          qty: Number(l.quantity) || 1, price: strip(l.itemPriceText),
          variant: (l.skuAttrs || []).map(a => strip(a && (a.text || a.name))).filter(Boolean).join(', '),
          extra: strip(l.itemExtraInfo)
        }))
      });
    }
    return { orders, hasMore: !!(body && body.hasMore), pageIndex: body ? Number(body.pageIndex) || 1 : 1 };
  }

  // The request that switches tab / loads the next page: the components the page declares as input,
  // with our changes, plus the page's linkage/hierarchy/endpoint — the same body the Orders page sends.
  function ultronParams(render, operatorRe, patch) {
    const data = render.data || {};
    const keys = Object.keys(data);
    const input = (render.linkage && render.linkage.input) || keys.filter(k => /pc_om_list_(header_action|body)_/.test(k));
    const comps = {};
    for (const k of input) if (data[k]) comps[k] = JSON.parse(JSON.stringify(data[k]));
    const operator = keys.find(k => operatorRe.test(k));
    if (!operator) return null;
    patch(comps, keys);
    const linkage = render.linkage || {};
    return {
      data: JSON.stringify(comps),
      linkage: JSON.stringify({ common: linkage.common, input: linkage.input, request: linkage.request, signature: linkage.signature }),
      hierarchy: JSON.stringify({ structure: (render.hierarchy && render.hierarchy.structure) || {} }),
      endpoint: JSON.stringify(render.endpoint || {}),
      operator
    };
  }
  const tabParams = (render, statusTab) => ultronParams(render, /^pc_om_list_header_action_/, (c, keys) => {
    const k = keys.find(x => /^pc_om_list_header_action_/.test(x));
    if (c[k]) Object.assign(c[k].fields, { statusTab, queryType: 'switchTab', action: 'async' });
  });
  const pageParams = (render, pageIndex, statusTab) => ultronParams(render, /^pc_om_list_body_/, (c, keys) => {
    const k = keys.find(x => /^pc_om_list_body_/.test(x));
    if (c[k]) Object.assign(c[k].fields, { pageIndex });
    const hk = keys.find(x => /^pc_om_list_header_action_/.test(x));
    if (statusTab && c[hk]) Object.assign(c[hk].fields, { statusTab });
  });

  // ---------- order detail (mtop.aliexpress.trade.buyer.order.detail) ----------
  function parseOrderDetail(data) {
    const comps = (data && data.data) || {};
    const pick = re => { const k = Object.keys(comps).find(x => re.test(x)); return k ? (comps[k].fields || {}) : null; };
    const st = pick(/^detail_order_status_block/) || {};
    const pb = pick(/^detail_service_progress_bar/) || {};
    const sv = pick(/^detail_order_services/) || {};
    const info = pick(/^detail_simple_order_info/) || {};
    const trigger = Number(st.gmtTrigger);
    return {
      status: strip(st.title),
      autoConfirmAt: trigger && /\{0\}/.test(String(st.countDownPattern || st.reminder || '')) ? trigger : null,
      progressTitle: strip(pb.title),
      progressText: strip(pb.text),
      nodes: (pb.nodes || []).map(n => ({ text: strip(n.text), time: parseDate(n.time) })),
      services: (sv.data || []).map(x => ({ title: strip(x.title), content: strip(x.content) })),
      shippedAt: parseDate(info.orderShipTime),
      orderedAt: parseDate(info.orderCreatTime)
    };
  }

  // ---------- tracking (mtop.ae.ld.querydetail) ----------
  // Only parcel facts are kept: never the receiver block (name, address, phone).
  function parseTracking(data) {
    const m = (data && data.module) || {};
    const line = (m.trackingDetailLineList || [])[0] || {};
    const eta = line.etaInfo || {};
    const events = (line.detailList || []).map(d => ({
      time: Number(d.time) || null, text: strip(d.trackingDetailDesc), code: String(d.trackingPrimaryCode || '')
    })).filter(e => e.text || e.time);
    events.sort((a, b) => (b.time || 0) - (a.time || 0));
    const fd = m.fastDeliveryInfoDTO || {};
    return {
      packages: (m.trackingDetailLineList || []).length,
      mailNo: String(line.mailNo || ''),
      carrier: strip(line.logisticsCarrierName),
      etaFrom: Number(eta.beginEtaTime) || null,
      etaTo: Number(eta.endEtaTime || eta.etaTimeStamp) || null,
      etaText: strip(eta.etaTimeText),
      events: events.slice(0, 30),
      delivered: events.some(e => /DELIVER(ED|Y_SUCCESS)|SIGN(ED)?_?SUCCESS|_SIGN$/i.test(e.code) || /\bdelivered\b/i.test(e.text)),
      protection: (fd.fdContentList || []).map(strip).filter(Boolean),
      protectionTitle: strip(fd.fdTitle)
    };
  }

  // ---------- deadlines worth a reminder ----------
  function deadlines(order) {
    const out = [];
    const add = (kind, at, extra) => { if (at && !out.some(d => d.kind === kind)) out.push(Object.assign({ kind, at }, extra || {})); };
    const tr = order.tracking || {}, dt = order.detail || {};
    for (const p of [...(tr.protection || []), ...((dt.services || []).map(s => s.content))]) {
      for (const part of String(p).split(/\s·\s/)) {
        if (/refund if no delivery|refund if not delivered|if no delivery before/i.test(part)) add('noDelivery', parseDate(part));
        else if (/coupon.*if delayed|if delayed by/i.test(part)) add('lateCoupon', parseDate(part), { amount: money(part) });
        const ret = part.match(/within\s+(\d{1,3})\s+days\s+after\s+order\s+was\s+placed/i);
        if (ret && order.date) add('returnBy', order.date + Number(ret[1]) * DAY + (DAY - 60e3));
      }
    }
    const node = (dt.nodes || []).find(n => /delivery guarantee/i.test(n.text));
    if (node) add('noDelivery', node.time);
    add('autoConfirm', dt.autoConfirmAt);
    return out.sort((a, b) => a.at - b.at);
  }

  // calendar days from now to a date (0 = today, 1 = tomorrow), in local time
  function daysUntil(at, now) {
    const a = new Date(at), b = new Date(now || Date.now());
    return Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate()) - new Date(b.getFullYear(), b.getMonth(), b.getDate())) / DAY);
  }

  // order -> what deserves attention right now. opts: { now, reminderDays }
  function attention(order, opts) {
    const now = (opts && opts.now) || Date.now();
    const soon = ((opts && opts.reminderDays) || 7) * DAY;
    const tr = order.tracking || {};
    const flags = [];
    const delivered = !!tr.delivered;
    for (const d of deadlines(order)) {
      if (d.at < now) continue;
      if (delivered && (d.kind === 'noDelivery' || d.kind === 'lateCoupon')) continue;
      if (d.at - now <= soon) flags.push({ kind: 'deadline', deadline: d, days: Math.max(0, daysUntil(d.at, now)) });
    }
    if (!delivered && tr.etaTo && now > tr.etaTo + DAY) flags.push({ kind: 'late', days: Math.floor((now - tr.etaTo) / DAY) });
    const last = (tr.events || [])[0];
    if (!delivered && last && last.time && now - last.time > 10 * DAY) flags.push({ kind: 'stale', days: Math.floor((now - last.time) / DAY) });
    return flags;
  }

  root.AOT = { DAY, strip, parseDate, money, daysUntil, parseOrderList, tabParams, pageParams, parseOrderDetail, parseTracking, deadlines, attention };
})(typeof globalThis !== 'undefined' ? globalThis : this);
