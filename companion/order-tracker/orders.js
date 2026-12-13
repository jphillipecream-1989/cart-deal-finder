// orders.js — runs on AliExpress pages (top frame). Refreshes your active orders when due, from inside
// this tab so the requests carry your own session, then asks the background worker to notify you.
(function () {
  'use strict';
  if (window.__AOT_ORDERS__ || window.top !== window) return;
  window.__AOT_ORDERS__ = true;

  const A = window.AOT, API = window.AOT_API, I = window.AOT_I18N;
  const DEFAULTS = { language: 'auto', theme: 'auto', reminderDays: 7, interval: 12, notifications: true };
  const LOCK_MS = 10 * 60e3;
  let running = false;

  const get = keys => new Promise(r => { try { chrome.storage.local.get(keys, v => r(v || {})); } catch (e) { r({}); } });
  const set = obj => new Promise(r => { try { chrome.storage.local.set(obj, () => r()); } catch (e) { r(); } });
  const settings = () => new Promise(r => { try { chrome.storage.sync.get(DEFAULTS, v => r(Object.assign({}, DEFAULTS, v || {}))); } catch (e) { r(Object.assign({}, DEFAULTS)); } });

  function notifyText(flag) {
    if (flag.kind === 'late') return I.t('n.late', { n: flag.days });
    if (flag.kind === 'stale') return I.t('n.stale', { n: flag.days });
    const d = flag.deadline;
    return I.t('n.' + d.kind, { d: I.fmtDate(d.at), w: I.when(flag.days) });
  }
  // one notification per order, deadline and day-count bucket (late/stale: once per order)
  const flagKey = (o, f) => o.orderId + ':' + (f.kind === 'deadline' ? f.deadline.kind + ':' + f.deadline.at : f.kind);

  async function refresh(force) {
    if (running) return { skipped: 'running' };
    const s = await settings();
    I.setLang(s.language);
    const meta = (await get('ordersMeta')).ordersMeta || {};
    const now = Date.now();
    if (!force && meta.lastRun && now - meta.lastRun < s.interval * 3600e3) return { skipped: 'not due' };
    if (meta.lock && now - meta.lock < LOCK_MS) return { skipped: 'locked' };
    running = true;
    await set({ ordersMeta: Object.assign({}, meta, { lock: now }) });
    const prev = (await get('orders')).orders || {};
    const out = {};
    let error = null;
    try {
      API.setPace(1200);
      const list = await API.activeOrders(3);
      for (const o of list) {
        const old = prev[o.orderId] || {};
        let detail = old.detail || null, tracking = old.tracking || null;
        try { detail = await API.orderDetail(o.orderId); } catch (e) { if (e instanceof API.CaptchaError) throw e; }
        if (o.hasTracking || o.tab === 'shipped') {
          try { tracking = await API.tracking(o.orderId); } catch (e) { if (e instanceof API.CaptchaError) throw e; }
        }
        out[o.orderId] = Object.assign(o, { detail, tracking, updated: Date.now(), firstSeen: old.firstSeen || Date.now() });
      }
    } catch (e) {
      error = e instanceof API.CaptchaError ? 'verification' : (e.message || String(e));
      for (const [k, v] of Object.entries(prev)) if (!out[k]) out[k] = v; // keep what we had
    }
    // reminders
    const notified = (await get('notified')).notified || {};
    let attention = 0;
    for (const o of Object.values(out)) {
      const flags = A.attention(o, { reminderDays: s.reminderDays });
      if (flags.length) attention++;
      if (!s.notifications) continue;
      for (const f of flags) {
        const k = flagKey(o, f);
        if (notified[k]) continue;
        notified[k] = Date.now();
        const line = o.lines[0] || {};
        chrome.runtime.sendMessage({
          type: 'aot-notify', id: 'aot:' + k + ':' + Date.now(), title: notifyText(f),
          message: (line.title || o.store || o.orderId).slice(0, 120), url: o.detailUrl
        }).catch(() => {});
      }
    }
    for (const [k, ts] of Object.entries(notified)) if (now - ts > 120 * A.DAY) delete notified[k];
    await set({ orders: out, notified, ordersMeta: { lastRun: Date.now(), lock: 0, error, attention } });
    chrome.runtime.sendMessage({ type: 'aot-badge', n: attention }).catch(() => {});
    running = false;
    return error ? { error, orders: Object.keys(out).length } : { orders: Object.keys(out).length, attention };
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg && msg.type === 'aot-refresh') { refresh(!!msg.force).then(sendResponse).catch(e => { running = false; sendResponse({ error: e.message }); }); return true; }
    return false;
  });
  setTimeout(() => { refresh(false).catch(() => { running = false; }); }, 12000);
  window.__AOT_REFRESH__ = refresh;
})();
