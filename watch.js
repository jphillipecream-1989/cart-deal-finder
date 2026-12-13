// watch.js — runs on every AliExpress page. Checks your watchlist when it's due, from inside an
// AliExpress tab so prices are the ones *your* account sees (a background worker would see guest prices).
(function () {
  'use strict';
  if (window.__ACDF_WATCH__) return;
  window.__ACDF_WATCH__ = true;
  if (window.top !== window) return; // not in iframes

  const C = window.ACDF, API = window.ACDF_API, S = window.ACDF_SETTINGS, I = window.ACDF_I18N, ST = window.ACDF_STORE;
  const LOCK_MS = 10 * 60e3;
  let running = false;

  async function runWatch(force) {
    if (running) return { skipped: 'running' };
    const settings = await S.load();
    I.setLang(settings.language);
    try { await ST.syncWatchlist(); } catch (e) { /* sync is best-effort */ }
    const list = await ST.watchlist();
    const entries = Object.values(list);
    if (!entries.length) return { skipped: 'empty' };
    const meta = (await ST.get('watchMeta')).watchMeta || {};
    const now = Date.now();
    if (!force && meta.lastRun && now - meta.lastRun < settings.watchInterval * 3600e3) return { skipped: 'not due' };
    if (meta.lock && now - meta.lock < LOCK_MS) return { skipped: 'locked' };
    running = true;
    await ST.set({ watchMeta: Object.assign({}, meta, { lock: now }) });
    let checked = 0, drops = 0;
    try {
      API.setPace(Math.max(settings.pace, 1200));
      const ctx = await API.detectContext({ shipTo: settings.shipTo, currency: settings.currency });
      for (const e of entries) {
        try {
          const res = await API.pdp(ctx, e.id, e.sku || undefined);
          const sku = String(e.sku || (res.SKU && res.SKU.selectedSkuIdStr) || '');
          const price = C.skuPrice(res, sku);
          const ship = C.readShipping(res);
          const selectedOk = String(res.SKU && res.SKU.selectedSkuIdStr) === sku;
          const fee = ship.known && !ship.unreachable && selectedOk ? ship.fee : null;
          if (price == null) { e.lastError = 'no price'; continue; }
          const sameMarket = e.currency === ctx.currency && e.shipTo === ctx.shipTo;
          const total = fee != null ? price + fee : null;
          if (settings.recordHistory) {
            await ST.record(e.id, sku, { t: Date.now(), p: price, s: fee, c: ctx.currency, to: ctx.shipTo, o: C.originalPrice(res, sku) },
              { title: e.title, img: e.img, variant: e.variant, sym: e.sym }, settings.historyMaxPoints);
          }
          const sym = e.sym || '$';
          if (sameMarket && total != null) {
            const prev = e.lastTotal;
            const dropPct = prev ? 100 * (prev - total) / prev : 0;
            const hitTarget = e.target && total <= e.target && !(e.alertedTotal != null && e.alertedTotal <= total);
            const bigDrop = prev && total < prev && dropPct >= (settings.dropAlertPct || 0) && dropPct > 0;
            if (settings.notifications && (hitTarget || bigDrop)) {
              drops++;
              e.alertedTotal = total;
              chrome.runtime.sendMessage({
                type: 'acdf-notify',
                id: 'drop:' + e.id + ':' + sku + ':' + Date.now(),
                title: I.t(hitTarget ? 'w.notifyTarget' : 'w.notifyDrop', { total: C.fmtMoney(total, sym) }),
                message: (e.title || '').slice(0, 120),
                context: prev ? I.t('w.notifyWas', { was: C.fmtMoney(prev, sym), pct: Math.round(dropPct) }) : '',
                url: location.origin + '/item/' + e.id + '.html' + (sku ? '?pdp_npi=' + encodeURIComponent(C.npiForSku(sku, ctx.currency, ctx.shipTo)) : '')
              }).catch(() => {});
            }
            e.lastTotal = total;
            e.lowest = e.lowest == null ? total : Math.min(e.lowest, total);
          }
          e.lastPrice = price; e.lastShip = fee; e.lastChecked = Date.now(); e.unreachable = !!ship.unreachable; delete e.lastError;
          checked++;
        } catch (err) {
          if (err instanceof API.CaptchaError) { e.lastError = 'verification'; break; }
          e.lastError = err.message;
        }
      }
      // merge back (the list may have changed while we were checking)
      const latest = await ST.watchlist();
      for (const e of entries) { const k = ST.WKEY(e.id, e.sku); if (latest[k]) latest[k] = Object.assign(latest[k], e); }
      await ST.saveWatchlist(latest);
      return { checked, drops };
    } finally {
      const m2 = (await ST.get('watchMeta')).watchMeta || {};
      await ST.set({ watchMeta: Object.assign({}, m2, { lock: 0, lastRun: Date.now() }) });
      running = false;
    }
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg && msg.type === 'acdf-run-watch') { runWatch(!!msg.force).then(r => sendResponse(r)).catch(e => sendResponse({ error: e.message })); return true; }
    return false;
  });

  // run quietly when due, a little after the page settles
  setTimeout(() => { runWatch(false).catch(() => {}); }, 8000);
  window.__ACDF_RUN_WATCH__ = runWatch;
})();
