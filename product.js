// product.js — item pages: true cost to you, coupons & bulk prices, price history + watch, review insights,
// store check, cheaper copies, image search.
(function () {
  'use strict';
  if (window.__ACDF_PRODUCT__) return;
  window.__ACDF_PRODUCT__ = true;

  const C = window.ACDF, API = window.ACDF_API, S = window.ACDF_SETTINGS, I = window.ACDF_I18N, E = window.ACDF_ENGINE, U = window.ACDF_UI, ST = window.ACDF_STORE;
  const t = (k, v) => I.t(k, v);
  const h = U.h;
  const m = location.pathname.match(/\/item\/(\d+)\.html/);
  if (!m) return;
  const productId = m[1];

  const state = {
    settings: { ...S.DEFAULTS }, ctx: null, res: null, sku: null, loading: false, error: null,
    hist: null, watched: false, watchEntry: null,
    scan: null, scanning: false, scanStatus: '', stopRequested: false, captcha: null,
    reviews: {}, loadPromise: null
  };
  window.__ACDF_PRODUCT_STATE__ = state;
  const money = v => C.fmtMoney(v, state.ctx && state.ctx.sym);

  function skuFromUrl() {
    try {
      const npi = new URLSearchParams(location.search).get('pdp_npi') || '';
      const mm = decodeURIComponent(npi).match(/!@[^!]*!(\d{6,})!/);
      return mm ? mm[1] : null;
    } catch (e) { return null; }
  }

  // current listing, for the selected variant
  function current() {
    const r = state.res;
    if (!r) return null;
    const idx = C.skuIndex(r);
    const sku = state.sku || idx.selected;
    const path = idx.paths.find(p => p.skuIdStr === sku) || null;
    const price = C.skuPrice(r, sku);
    const ship = C.readShipping(r);
    const selectedOk = String(r.SKU && r.SKU.selectedSkuIdStr) === String(sku);
    const fee = ship.known && !ship.unreachable && selectedOk ? ship.fee : null;
    return {
      sku, path, idx, price, ship, fee, total: price != null && fee != null ? price + fee : null,
      title: (r.PRODUCT_TITLE && r.PRODUCT_TITLE.text) || document.title.replace(/ - AliExpress.*$/, ''),
      image: (C.readImages(r)[0]) || '',
      orig: C.originalPrice(r, sku)
    };
  }

  function load(sku) {
    state.loadPromise = loadNow(sku);
    return state.loadPromise;
  }

  async function loadNow(sku) {
    state.loading = true; state.error = null; render();
    try {
      if (!state.ctx) {
        state.ctx = await API.detectContext({ shipTo: state.settings.shipTo, currency: state.settings.currency });
      }
      state.res = await API.pdp(state.ctx, productId, sku || skuFromUrl() || undefined);
      state.sku = String(state.res.SKU && state.res.SKU.selectedSkuIdStr || sku || '');
      state.ctx.sym = C.currencySymbol(state.res) || state.ctx.sym || '$';
      const cur = current();
      if (state.settings.recordHistory && cur && cur.price != null) {
        await ST.record(productId, cur.sku, { t: Date.now(), p: cur.price, s: cur.fee, c: state.ctx.currency, to: state.ctx.shipTo, o: cur.orig },
          { title: cur.title, img: cur.image, variant: cur.path ? cur.path.name : '', sym: state.ctx.sym }, state.settings.historyMaxPoints);
      }
      await refreshHistory();
    } catch (e) {
      if (E.isCaptcha(e)) state.captcha = e.url || location.href;
      else state.error = e.message || String(e);
    } finally {
      state.loading = false; render();
    }
  }

  // Reviews come from the same request the page's own review section makes. Buyers in your country and
  // photo reviews are only requested when AliExpress says there are some.
  async function loadReviews() {
    if (!state.settings.reviewInsights || !state.ctx || state.reviews.loading || state.reviews.raw) return;
    state.reviews = { loading: true }; render();
    try {
      const lang = I.lang;
      const main = await API.reviews(state.ctx, productId, { filter: 'all', pageSize: 20, lang });
      const counts = {};
      for (const f of (main && main.filterInfo && main.filterInfo.filterStatistic) || []) counts[f.filterCode] = Number(f.filterCount) || 0;
      const local = counts.local > 0 ? await API.reviews(state.ctx, productId, { filter: 'local', pageSize: 10, lang }).catch(() => null) : null;
      const photos = counts.image > 0 ? await API.reviews(state.ctx, productId, { filter: 'image', pageSize: 10, lang }).catch(() => null) : null;
      state.reviews = { raw: { main, local, photos } };
    } catch (e) {
      state.reviews = { error: E.isCaptcha(e) ? t('captcha.title') : (e.message || String(e)) };
    }
    render();
  }

  async function refreshHistory() {
    const cur = current();
    if (!cur) return;
    state.hist = await ST.history(productId, cur.sku);
    state.watched = await ST.isWatched(productId, cur.sku);
    state.watchEntry = state.watched ? (await ST.watchlist())[ST.WKEY(productId, cur.sku)] : null;
  }

  async function toggleWatch(targetVal) {
    const cur = current();
    if (!cur) return;
    if (state.watched && targetVal === undefined) { await ST.unwatch(productId, cur.sku); }
    else {
      await ST.watch({
        id: productId, sku: cur.sku, title: cur.title, img: cur.image, variant: cur.path ? cur.path.name : '',
        currency: state.ctx.currency, shipTo: state.ctx.shipTo, sym: state.ctx.sym,
        lastPrice: cur.price, lastShip: cur.fee, lastTotal: cur.total, lastChecked: Date.now(),
        target: targetVal === undefined ? (state.watchEntry && state.watchEntry.target) || null : targetVal
      });
    }
    await refreshHistory(); render();
  }

  async function findCopies() {
    const cur = current();
    if (!cur || state.scanning) return;
    state.scanning = true; state.stopRequested = false; state.captcha = null; state.scan = null; render();
    try {
      API.setPace(state.settings.pace);
      const item = {
        itemId: productId, skuId: cur.sku, title: cur.title, image: cur.image, skuInfo: cur.path ? cur.path.name : '',
        unitPrice: cur.price, qty: 1, shipFee: cur.fee, shipSource: 'listing', deliveryDays: cur.ship.maxDays
      };
      state.scan = await E.scanItem({
        ctx: state.ctx, settings: state.settings, t, hashImages: E.hashImages, origRes: state.res,
        checkStop: () => { if (state.stopRequested) { const e = new Error('stopped'); e.stopped = true; throw e; } },
        onStep: step => { state.scanStatus = step + '…'; render(); }
      }, item);
      state.scanStatus = t('status.done');
    } catch (e) {
      if (E.isCaptcha(e)) { state.captcha = e.url || (location.origin + '/w/wholesale-usb-cable.html'); state.scanStatus = t('status.paused'); }
      else if (e.stopped) state.scanStatus = t('status.stopped');
      else state.scanStatus = t('err.body', { msg: e.message });
    } finally { state.scanning = false; render(); }
  }

  // ---------------- UI ----------------
  const R = U.createRoot('acdf-product');
  const { fab, ui } = R;
  let open = false;

  function listingSection(cur) {
    const opts = cur.idx.paths.filter(p => p.salable || p.skuIdStr === cur.sku);
    const sel = h('select', { class: 'sel', 'aria-label': t('pp.variant'), onchange: e => load(e.target.value) },
      opts.map(p => {
        const o = h('option', { value: p.skuIdStr }, [p.name || t('pp.defaultVariant'), p.shipFrom ? ' · ' + t('pp.shipsFromShort', { c: p.shipFrom }) : ''].join(''));
        if (p.skuIdStr === cur.sku) o.selected = true;
        return o;
      }));
    let line;
    if (cur.ship.unreachable) line = h('div', { class: 'bad' }, t('pp.noShip', { c: state.ctx.shipTo }));
    else if (cur.total != null) {
      const ship = cur.fee === 0 ? t('ship.free') : t('ship.amount', { amount: money(cur.fee) });
      const dd = U.days(t, cur.ship.minDays, cur.ship.maxDays);
      line = h('div', null, h('span', { class: 'big' }, t('deal.total', { total: money(cur.total) })),
        h('div', { class: 'sub' }, money(cur.price) + ' + ' + ship + (cur.ship.from ? t('card.from', { from: cur.ship.from }) : '') + (dd ? ' · ' + dd : '')));
    } else line = h('div', { class: 'sub' }, cur.price != null ? money(cur.price) + ' + ' + t('ship.unknown') : t('pp.noPrice'));
    return h('div', { class: 'card' },
      h('h3', null, t('pp.yourCost', { c: state.ctx.shipTo })),
      opts.length > 1 ? h('div', { style: 'margin-bottom:8px' }, sel) : null,
      line);
  }

  function offersSection(cur) {
    if (!state.settings.showOffers) return null;
    const of = C.readOffers(state.res, cur.sku);
    const rows = [];
    for (const c of of.coupons) {
      const pr = C.couponProgress(c, cur.total);
      rows.push(h('div', { class: 'offer' }, U.chip('good', c.text),
        pr ? h('div', { class: 'sub' }, pr.qualifies ? (pr.after != null ? t('of.couponOk', { after: money(pr.after) }) : t('of.couponOkPlain')) : t('of.couponShort', { amount: money(pr.short) })) : null));
    }
    for (const b of of.bulk) {
      const save = cur.price != null ? cur.price - b.price : null;
      const label = b.label || ('≥ ' + b.qty);
      rows.push(h('div', { class: 'offer' }, save != null && save > 0.004
        ? t('of.bulk', { label, price: money(b.price), save: money(save) })
        : t('of.bulkPlain', { label, price: money(b.price) })));
    }
    if (of.saleEnds && of.saleEnds > Date.now()) {
      const ms = of.saleEnds - Date.now();
      rows.push(h('div', { class: 'offer sub' }, ms < 864e5 ? t('of.saleEndsToday') : t('of.saleEnds', { d: U.fmtDate(of.saleEnds, I.lang), n: Math.ceil(ms / 864e5) })));
    }
    if (of.guarantee) rows.push(h('div', { class: 'offer sub' }, [of.guarantee.title, of.guarantee.items.join(' · ')].filter(Boolean).join(': ')));
    if (!rows.length) return null;
    return h('div', { class: 'card' }, h('h3', null, t('of.title')), rows, h('div', { class: 'notes' }, t('of.note')));
  }

  function reviewLine(r) {
    const bits = [r.dateText, r.country, r.sku].filter(Boolean).join(' · ');
    const text = r.text.length > 240 ? r.text.slice(0, 237) + '…' : r.text;
    return h('div', { class: 'rv' }, h('span', { class: 'st' }, U.stars(r.stars)), ' ', h('span', { class: 'sub' }, bits), text ? h('div', null, text) : null);
  }

  function reviewsSection(cur) {
    if (!state.settings.reviewInsights) return null;
    const rv = state.reviews || {};
    const kids = [h('h3', null, t('rv.title'))];
    if (rv.loading) kids.push(h('div', { class: 'sub' }, t('rv.loading')));
    else if (rv.error) kids.push(h('div', { class: 'sub' }, t('rv.error', { msg: rv.error })));
    else if (!rv.raw) return null;
    else {
      // "your variant" only means something when the listing has several
      const many = cur.idx.paths.filter(p => p.salable).length > 1;
      const ins = C.reviewInsights(rv.raw.main, rv.raw.local, rv.raw.photos, { variantName: many && cur.path ? cur.path.name : '' });
      if (!ins.total) kids.push(h('div', { class: 'sub' }, t('rv.none')));
      else {
        kids.push(h('div', { class: 'big' }, t('rv.summary', { avg: ins.avg != null ? ins.avg.toFixed(1) : '?', n: ins.total, pos: ins.positiveRate != null ? ins.positiveRate : '?' })));
        kids.push(h('div', { class: 'dist' }, ins.dist.map(d => [
          h('span', null, d.stars + '★'),
          h('div', { class: 'meter' }, h('div', { style: 'width:' + Math.max(0, Math.min(100, d.rate)) + '%' })),
          h('span', null, d.n)
        ]).flat()));
        if (ins.variant) kids.push(h('div', { class: 'sub' }, t('rv.variant', { avg: ins.variant.avg.toFixed(1), n: ins.variant.n })));
        const warn = ins.warnings.map(w => U.chip(w.code === 'few' ? 'warn' : 'badc', t('rv.warn.' + w.code, { n: w.n, pct: w.pct, d: w.date ? U.fmtDate(w.date, I.lang) : '' })));
        if (warn.length) kids.push(h('div', { class: 'chips', style: 'margin-top:6px' }, warn));
        else if (ins.sampled >= 10) kids.push(h('div', { class: 'sub' }, t('rv.noWarn', { n: ins.sampled })));
        if (ins.mentions.length) kids.push(h('div', { class: 'sec' }, h('h4', null, t('rv.mentions')),
          h('div', { class: 'chips' }, ins.mentions.map(m => U.chip(m.positive ? '' : 'badc', m.text + (m.n && !m.label ? ' (' + m.n + ')' : ''))))));
        kids.push(h('div', { class: 'sec' },
          h('h4', null, ins.localCount ? t('rv.local', { c: state.ctx.shipTo, n: ins.localCount }) : t('rv.localNone', { c: state.ctx.shipTo })),
          ins.local.map(reviewLine)));
        if (ins.photos.length) kids.push(h('div', { class: 'sec' }, h('h4', null, t('rv.photos', { n: ins.photoCount })),
          h('div', { class: 'photos' }, ins.photos.map(p => h('a', { href: p.full, target: '_blank', rel: 'noopener noreferrer' },
            h('img', { src: p.thumb, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: e => { e.target.style.visibility = 'hidden'; } }))))));
        if (ins.low.length) kids.push(h('div', { class: 'sec' }, h('h4', null, t('rv.low')), ins.low.map(reviewLine)));
      }
      kids.push(h('div', { class: 'notes' }, t('rv.note')));
    }
    return h('div', { class: 'card' }, kids);
  }

  function historySection(cur) {
    const pts = (state.hist && state.hist.points || []).filter(p => p.c === state.ctx.currency && p.to === state.ctx.shipTo);
    const useTotal = pts.length && pts.every(p => p.s != null);
    const series = pts.map(p => ({ t: p.t, v: useTotal ? p.p + p.s : p.p }));
    const sum = C.summarizeHistory(pts, { c: state.ctx.currency, to: state.ctx.shipTo, p: cur.price, o: cur.orig });
    const kids = [h('h3', null, t('pp.history'))];
    if (sum.count === 1) kids.push(h('div', { class: 'sub' }, t('pp.historyOne', { d: U.fmtDate(sum.last.t, I.lang), p: money(useTotal ? sum.last.p + sum.last.s : sum.last.p) })));
    else if (sum.count < 2) kids.push(h('div', { class: 'sub' }, t('pp.historyEmpty')));
    else {
      kids.push(h('div', { style: 'color: var(--accent)' }, U.sparkline(series)));
      kids.push(h('div', { class: 'kv' },
        h('span', { class: 'k' }, t('pp.lowest')), h('span', null, money(sum.low.p) + ' · ' + U.fmtDate(sum.low.t, I.lang)),
        h('span', { class: 'k' }, t('pp.highest')), h('span', null, money(sum.high.p) + ' · ' + U.fmtDate(sum.high.t, I.lang)),
        h('span', { class: 'k' }, t('pp.tracked')), h('span', null, t('pp.trackedVal', { n: sum.count, d: Math.max(1, Math.round(sum.spanDays)) }))));
      kids.push(h('div', { class: 'sub', style: 'margin-top:4px' }, t(useTotal ? 'pp.chartTotal' : 'pp.chartPrice')));
    }
    const flags = [];
    if (sum.wasCheaper) flags.push(U.chip('warn', t('pp.wasCheaper', { p: money(sum.wasCheaper.p), d: U.fmtDate(sum.wasCheaper.t, I.lang) })));
    if (sum.inflatedOriginal) flags.push(U.chip('badc', t('pp.fakeSale', { o: money(sum.inflatedOriginal) })));
    if (flags.length) kids.push(h('div', { class: 'chips', style: 'margin-top:6px' }, flags));
    // watch controls
    const target = h('input', { class: 'inp', type: 'number', min: '0', step: '0.01', style: 'width:110px', placeholder: t('pp.targetPh'),
      value: state.watchEntry && state.watchEntry.target != null ? String(state.watchEntry.target) : '' });
    kids.push(h('div', { class: 'actions' },
      h('button', { class: 'btn' + (state.watched ? '' : ' primary'), disabled: cur.total == null ? true : null, onclick: () => toggleWatch() }, state.watched ? t('pp.unwatch') : t('pp.watch')),
      h('span', { class: 'sub' }, t('pp.alertBelow')), target,
      h('button', { class: 'btn', disabled: cur.total == null ? true : null, onclick: () => { const v = parseFloat(target.value); toggleWatch(isFinite(v) && v > 0 ? v : null); } }, t('pp.saveTarget'))));
    kids.push(h('div', { class: 'notes' }, t('pp.watchNote', { pct: state.settings.dropAlertPct })));
    return h('div', { class: 'card' }, kids);
  }

  function storeSection() {
    const sc = C.storeCheck(state.res);
    const verdictCls = { solid: 'good', mixed: 'ok', careful: 'badc', unknown: '' }[sc.verdict];
    const label = c => {
      if (c.key === 'years') return t('sc.years', { n: c.value });
      if (c.key === 'positive') return t('sc.positive', { n: c.value });
      if (c.key === 'storeRating') return t('sc.storeRating', { n: c.value });
      if (c.key === 'itemRating') return t('sc.itemRating', { n: c.value, r: c.reviews == null ? '?' : c.reviews });
      return t('sc.topRated');
    };
    return h('div', { class: 'card' },
      h('h3', null, t('sc.title'), ' ', U.chip(verdictCls, t('sc.verdict.' + sc.verdict))),
      sc.name ? h('div', { class: 'sub' }, sc.name) : null,
      h('ul', { class: 'checks' }, sc.checks.map(c => h('li', null, h('span', { class: 'dotc ' + c.level }), label(c)))),
      h('div', { class: 'notes' }, t('sc.note')));
  }

  function copiesSection(cur) {
    const kids = [h('h3', null, t('pp.copies'))];
    kids.push(h('div', { class: 'actions' },
      state.scanning
        ? h('button', { class: 'btn', onclick: () => { state.stopRequested = true; } }, t('btn.stop'))
        : h('button', { class: 'btn primary', disabled: cur.total == null ? true : null, onclick: findCopies }, state.scan ? t('pp.copiesAgain') : t('pp.copiesBtn')),
      state.scanStatus ? h('span', { class: 'sub' }, state.scanStatus) : null));
    if (state.captcha) kids.push(h('div', { class: 'box warn', style: 'margin-top:8px' }, t('captcha.title'), ' ',
      h('a', { class: 'link', href: state.captcha, target: '_blank', rel: 'noopener' }, t('captcha.open'))));
    const res = state.scan;
    if (res) {
      if (res.deals.length) kids.push(h('div', { class: 'deals' }, res.deals.map(d => U.dealRow(d, { ctx: state.ctx, t, qty: 1, origTotal: res.orig.total }))));
      else kids.push(h('div', { class: 'none' }, t('card.none', { shipTo: state.ctx.shipTo })));
      kids.push(h('div', { class: 'notes' }, t('card.stats', { considered: res.considered, matched: res.matched, checked: res.checked }) +
        (res.rejected ? t('card.rejected', { n: res.rejected }) : '') + (res.filtered ? t('card.filtered', { n: res.filtered }) : '')));
      if (res.notes.length) kids.push(h('div', { class: 'notes' }, res.notes.join(' ')));
    } else if (cur.total == null) kids.push(h('div', { class: 'notes' }, t('pp.copiesNeedsPrice')));
    return h('div', { class: 'card' }, kids);
  }

  function imageSection(cur) {
    const img = cur.image ? (cur.image.startsWith('//') ? 'https:' + cur.image : cur.image) : '';
    if (!img) return null;
    const e = encodeURIComponent(img);
    const links = [
      ['Google Lens', 'https://lens.google.com/uploadbyurl?url=' + e],
      ['Bing', 'https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:' + e],
      ['Yandex', 'https://yandex.com/images/search?rpt=imageview&url=' + e],
      ['TinEye', 'https://tineye.com/search?url=' + e]
    ];
    return h('div', { class: 'card' }, h('h3', null, t('pp.imageSearch')),
      h('div', { class: 'links' }, links.map(([n, u]) => h('a', { class: 'link', href: u, target: '_blank', rel: 'noopener noreferrer' }, n + ' ↗'))),
      h('div', { class: 'notes' }, t('pp.imageNote')));
  }

  function render() {
    R.theme(state.settings);
    const side = R.side(state.settings);
    fab.className = 'fab ' + side;
    fab.replaceChildren(h('span', { class: 'dot' }), t('pp.fab'));
    fab.style.display = open ? 'none' : 'flex';
    if (!open) { ui.replaceChildren(); return; }
    const head = h('div', { class: 'head' },
      h('div', { class: 'title' }, h('h2', null, t('pp.title')),
        h('button', { class: 'x', title: t('btn.close'), 'aria-label': t('btn.close'), onclick: () => { open = false; render(); } }, '×')),
      state.ctx ? h('div', { class: 'meta' }, t('pp.meta', { shipTo: state.ctx.shipTo, currency: state.ctx.currency })) : null,
      h('div', { class: 'actions' },
        h('a', { class: 'link', href: '#', onclick: ev => { ev.preventDefault(); chrome.runtime.sendMessage({ type: 'acdf-open-dashboard', tab: 'watchlist' }); } }, t('pp.openDashboard'))));
    const body = h('div', { class: 'body' });
    if (state.loading && !state.res) body.append(h('div', { class: 'none' }, t('pp.loading')));
    if (state.error) body.append(h('div', { class: 'box err' }, t('err.body', { msg: state.error })));
    if (state.captcha && !state.res) body.append(h('div', { class: 'box warn' }, t('captcha.title'), ' ', h('a', { class: 'link', href: state.captcha, target: '_blank', rel: 'noopener' }, t('captcha.open'))));
    const cur = current();
    if (cur) {
      body.append(listingSection(cur));
      const offers = offersSection(cur);
      if (offers) body.append(offers);
      body.append(historySection(cur));
      const reviews = reviewsSection(cur);
      if (reviews) body.append(reviews);
      body.append(storeSection(), copiesSection(cur));
      const imgSec = imageSection(cur);
      if (imgSec) body.append(imgSec);
      body.append(h('div', { class: 'foot' }, t('pp.foot')));
    }
    ui.replaceChildren(h('div', { class: 'panel ' + side, role: 'dialog', 'aria-label': t('pp.title') }, head, body));
  }

  fab.addEventListener('click', () => {
    open = true; render();
    const ready = state.res ? Promise.resolve() : (state.loading && state.loadPromise) ? state.loadPromise : load();
    ready.then(() => { if (open) loadReviews(); });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { open = false; render(); } });

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'sync') {
        for (const [k, v] of Object.entries(changes)) if (k in S.DEFAULTS) state.settings[k] = S.sanitize(k, v.newValue);
        if (Object.keys(changes).some(k => k.startsWith(ST.SYNC_PREFIX)) && state.res) { ST.syncWatchlist().then(refreshHistory).then(render).catch(() => {}); return; }
        I.setLang(state.settings.language);
        if (!state.settings.productHelper) { R.host.remove(); return; }
      }
      if (area === 'local' && state.res) refreshHistory().then(render);
      else if (!state.scanning) render();
    });
  } catch (e) { /* not an extension context */ }

  S.load().then(settings => {
    state.settings = settings;
    I.setLang(settings.language);
    if (!settings.productHelper) return;
    R.mount();
    render();
    // quietly record today's price for your history (one request, like the page itself makes)
    if (settings.recordHistory) setTimeout(() => { if (!state.res && !state.loading) load(); }, 2500);
  });
})();
