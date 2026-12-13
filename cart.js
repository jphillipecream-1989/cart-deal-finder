// cart.js — the cart page: scans every cart item for a cheaper copy after shipping.
(function () {
  'use strict';
  if (window.__ACDF_CART__) return;
  window.__ACDF_CART__ = true;

  const C = window.ACDF, API = window.ACDF_API, S = window.ACDF_SETTINGS, I = window.ACDF_I18N, E = window.ACDF_ENGINE, U = window.ACDF_UI;
  const t = (k, v) => I.t(k, v);
  const h = U.h;

  const state = {
    settings: { ...S.DEFAULTS }, ctx: null, running: false, stopRequested: false,
    items: [], results: new Map(), index: 0, status: '', error: null, captcha: null, cartHasMore: false
  };
  window.__ACDF_STATE__ = state; // handy for debugging from DevTools (content-script context)

  const money = v => C.fmtMoney(v, state.ctx && state.ctx.sym);
  const days = (a, b) => U.days(t, a, b);
  function checkStop() { if (state.stopRequested) { const e = new Error('stopped'); e.stopped = true; throw e; } }

  async function runScan(resume) {
    if (state.running) return;
    state.running = true; state.stopRequested = false; state.error = null; state.captcha = null;
    open = true;
    render();
    try {
      API.setPace(state.settings.pace);
      if (!resume || !state.ctx || !state.items.length) {
        state.status = t('status.readingCart'); render();
        state.ctx = await API.detectContext({ shipTo: state.settings.shipTo, currency: state.settings.currency });
        const cart = await API.fetchCart(state.ctx);
        state.cartHasMore = cart.hasMore;
        const valid = cart.items.filter(i => i.valid);
        state.items = valid.filter(i => !state.settings.onlyChecked || i.selected);
        const sample = state.items.find(i => i.priceLabel);
        state.ctx.sym = sample ? ((sample.priceLabel.match(/^[^\d\s]+/) || [''])[0] || '$') : '$';
        state.results = new Map();
        state.index = 0;
        if (!state.items.length) { state.status = valid.length ? t('status.noItemsChecked') : t('status.noItems'); return; }
      }
      for (; state.index < state.items.length; state.index++) {
        const item = state.items[state.index];
        const env = {
          ctx: state.ctx, settings: state.settings, t, checkStop, hashImages: E.hashImages,
          onStep: step => { state.status = t('status.item', { i: state.index + 1, n: state.items.length, step }); render(); }
        };
        state.results.set(item.cartId, await E.scanItem(env, item));
        render();
      }
      state.status = t('status.done');
    } catch (e) {
      if (E.isCaptcha(e)) { state.captcha = e.url || (location.origin + '/w/wholesale-usb-cable.html'); state.status = t('status.paused'); }
      else if (e.stopped) state.status = t('status.stopped');
      else { state.error = e.message || String(e); state.status = t('status.error'); }
    } finally {
      state.running = false;
      render();
    }
  }

  // ---------------- exports ----------------
  const listingUrl = d => U.listingUrl(state.ctx, d.cand.id, d.skuIdStr);
  const matchLabel = m => U.matchLabel(t, m);

  function reportText() {
    const lines = [t('report.header', { shipTo: state.ctx.shipTo, currency: state.ctx.currency }), ''];
    for (const item of state.items) {
      const r = state.results.get(item.cartId);
      if (!r) continue;
      lines.push('• ' + item.title.slice(0, 90) + (item.skuInfo ? ' [' + item.skuInfo + ']' : '') + ' — ' + t('report.youPay', { total: money(r.orig.total) }));
      if (!r.deals.length) lines.push('    ' + t('report.none'));
      for (const d of r.deals) {
        const dd = days(d.minDays, d.maxDays);
        lines.push('    ' + t('report.deal', {
          total: money(d.total), saving: money(d.saving), match: matchLabel(d.cand.match),
          variant: d.variant ? ', ' + d.variant : '', from: d.from || '?', days: dd ? ', ' + dd : '', url: listingUrl(d)
        }));
      }
    }
    return lines.join('\n');
  }

  function downloadCsv() {
    const esc = v => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const rows = [t('csv.headers')];
    const n = v => (v == null || !isFinite(v) ? '' : v.toFixed(2));
    for (const item of state.items) {
      const r = state.results.get(item.cartId);
      if (!r) continue;
      const base = [item.title, item.skuInfo, item.qty, n(r.orig.total)];
      if (!r.deals.length) { rows.push([...base, '', '', '', '', '', '', '', '', '', '', '', '', '', '', item.url].map(esc).join(',')); continue; }
      for (const d of r.deals) {
        rows.push([...base, n(d.total), n(d.saving), r.orig.total > 0 ? (100 * d.saving / r.orig.total).toFixed(1) : '',
          matchLabel(d.cand.match), d.variant, d.confidence, n(d.price), n(d.fee), d.from, d.maxDays ?? '',
          d.store.storeRating || '', d.store.positive || '', d.cand.sold || '', d.cand.welcome ? 'yes' : '', listingUrl(d)].map(esc).join(','));
      }
    }
    const blob = new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'aliexpress-cart-deals-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  // ---------------- UI ----------------
  const R = U.createRoot('acdf-root');
  const { fab, ui } = R;
  let open = false;
  let quickOpen = false;

  function itemCard(item) {
    const res = state.results.get(item.cartId);
    const o = res ? res.orig : null;
    let payLine = item.priceLabel ? item.priceLabel + (item.qty > 1 ? ' × ' + item.qty : '') : '';
    if (o) {
      const ship = o.shipSource === 'unknown' ? t('ship.unknown')
        : o.shipFee ? t('ship.amount', { amount: money(o.shipFee) }) + (o.shipSource === 'listing' ? t('ship.fromListing') : '') : t('ship.free');
      payLine = t('card.youPay', { total: money(o.total), price: money(item.unitPrice), qty: item.qty > 1 ? ' × ' + item.qty : '', ship }) +
        (o.from ? t('card.from', { from: o.from }) : '') + (o.maxDays != null ? ' · ' + days(o.minDays, o.maxDays) : '');
    }
    const sub = [item.skuInfo ? t('card.variant', { v: item.skuInfo }) : '', item.qty > 1 ? t('card.qty', { n: item.qty }) : ''].filter(Boolean).join(' · ');
    // offers on your own listing, and the AliExpress group the item sits in (bundle, Choice free shipping)
    const offerChips = [];
    if (state.settings.showOffers) {
      const of = o && o.offers;
      if (of) {
        for (const c of of.coupons.slice(0, 2)) offerChips.push(U.chip('good', t('chip.coupon', { text: c.text })));
        const tier = of.bulk.find(b => b.qty > item.qty);
        if (tier) offerChips.push(U.chip('good', t('chip.bulk', { qty: tier.qty, price: money(tier.price) })));
      }
      if (item.group && item.group.promo.length && res && res.deals.length) offerChips.push(U.chip('warn', t('chip.group', { group: item.group.title })));
    }
    const kids = [
      h('div', { class: 'row' },
        U.img(item.image),
        h('div', { style: 'flex:1; min-width:0' },
          h('div', { class: 't' }, item.title),
          sub ? h('div', { class: 'sub' }, sub) : null,
          h('div', { class: 'sub' }, payLine),
          offerChips.length ? h('div', { class: 'chips' }, offerChips) : null))
    ];
    if (res) {
      if (res.deals.length) kids.push(h('div', { class: 'deals' }, res.deals.map(d => U.dealRow(d, { ctx: state.ctx, t, qty: item.qty, origTotal: res.orig.total, showOffers: state.settings.showOffers }))));
      else kids.push(h('div', { class: 'none' }, t('card.none', { shipTo: state.ctx.shipTo })));
      kids.push(h('div', { class: 'notes' },
        t('card.stats', { considered: res.considered, matched: res.matched, checked: res.checked }) +
        (res.rejected ? t('card.rejected', { n: res.rejected }) : '') +
        (res.filtered ? t('card.filtered', { n: res.filtered }) : '')));
      if (res.notes.length) kids.push(h('div', { class: 'notes' }, res.notes.join(' ')));
    } else if (state.running && state.items[state.index] === item) {
      kids.push(h('div', { class: 'none' }, t('card.scanning')));
    }
    return h('div', { class: 'card' }, kids);
  }

  function totals() {
    let same = 0, similar = 0, count = 0;
    for (const r of state.results.values()) {
      const bestId = r.deals.filter(d => d.cand.match !== 'similar').reduce((m, d) => Math.max(m, d.saving), 0);
      const bestSim = r.deals.filter(d => d.cand.match === 'similar').reduce((m, d) => Math.max(m, d.saving), 0);
      if (bestId > 0) { same += bestId; count++; }
      else if (bestSim > 0) similar += bestSim;
    }
    return { same, similar, count };
  }

  function quickSettings() {
    const box = h('div');
    S.render(box, state.settings, { t, filter: it => it.quick, onChange: (k, v) => { state.settings[k] = v; S.save({ [k]: v }); } });
    const d = h('details', { class: 'quick' }, h('summary', null, t('btn.quick')), box,
      h('div', { style: 'margin-top:6px' }, h('a', { class: 'link', href: '#', onclick: e => { e.preventDefault(); chrome.runtime.sendMessage({ type: 'acdf-open-dashboard', tab: 'settings' }); } }, t('btn.allSettings'))));
    d.open = quickOpen;
    d.addEventListener('toggle', () => { quickOpen = d.open; });
    return d;
  }

  function render() {
    R.theme(state.settings);
    const side = R.side(state.settings);
    fab.className = 'fab ' + side;
    fab.replaceChildren(h('span', { class: 'dot' }), state.running ? t('fab.scanning') : t('fab.find'));
    fab.style.display = open ? 'none' : 'flex';
    if (!open) { ui.replaceChildren(); return; }

    const done = state.results.size, total = state.items.length;
    const head = h('div', { class: 'head' },
      h('div', { class: 'title' }, h('h2', null, t('panel.title')),
        h('button', { class: 'x', title: t('btn.close'), 'aria-label': t('btn.close'), onclick: () => { open = false; render(); } }, '×')),
      state.ctx ? h('div', { class: 'meta' }, t('panel.meta', { shipTo: state.ctx.shipTo, currency: state.ctx.currency })) : null,
      h('div', { class: 'actions' },
        state.running
          ? h('button', { class: 'btn', onclick: () => { state.stopRequested = true; state.status = t('status.stopping'); render(); } }, t('btn.stop'))
          : h('button', { class: 'btn primary', onclick: () => runScan(false) }, done ? t('btn.rescan') : t('btn.scan')),
        (!state.running && done > 0 && done < total) ? h('button', { class: 'btn', onclick: () => runScan(true) }, t('btn.continue')) : null,
        (!state.running && done) ? h('button', { class: 'btn', onclick: async e => {
          try { await navigator.clipboard.writeText(reportText()); e.target.textContent = t('btn.copied'); }
          catch (err) { e.target.textContent = t('btn.copyFailed'); }
        } }, t('btn.copy')) : null,
        (!state.running && done) ? h('button', { class: 'btn', onclick: downloadCsv }, t('btn.csv')) : null),
      state.status ? h('div', { class: 'status' }, state.status) : null,
      total ? h('div', { class: 'bar' }, h('div', { style: 'width:' + Math.round(100 * done / total) + '%' })) : null,
      state.running ? null : quickSettings());

    const body = h('div', { class: 'body' });
    if (state.captcha) {
      body.append(h('div', { class: 'box warn' },
        h('div', null, h('b', null, t('captcha.title'))),
        h('div', { style: 'margin-top:4px' }, t('captcha.body')),
        h('div', { style: 'margin-top:8px; display:flex; gap:8px; align-items:center' },
          h('a', { class: 'link', href: state.captcha, target: '_blank', rel: 'noopener' }, t('captcha.open')),
          h('button', { class: 'btn', onclick: () => runScan(true) }, t('btn.continue')))));
    }
    if (state.error) body.append(h('div', { class: 'box err' }, t('err.body', { msg: state.error })));
    if (state.cartHasMore) body.append(h('div', { class: 'box warn' }, t('warn.hasMore')));
    if (done) {
      const tt = totals();
      if (tt.count || tt.similar) {
        const box = h('div', { class: 'box summary' });
        if (tt.count) box.append(h('b', null, t('sum.found', { amount: money(tt.same) })), t('sum.foundTail', { count: tt.count, done }));
        if (tt.similar) box.append(h('div', { style: tt.count ? 'margin-top:4px' : '' }, t('sum.similar', { amount: money(tt.similar) })));
        body.append(box);
      } else {
        body.append(h('div', { class: 'box summary none' }, t('sum.none', { done })));
      }
    }
    if (!total && !state.running && !state.error && !state.captcha) body.append(h('div', { class: 'none' }, t('intro')));
    if (state.settings.showOffers && total) {
      const seen = new Map();
      for (const it of state.items) if (it.group && it.group.promo.length && !seen.has(it.group.id)) seen.set(it.group.id, it.group);
      if (seen.size) body.append(h('div', { class: 'card' }, h('h3', null, t('cart.offers')),
        [...seen.values()].map(g => h('div', { class: 'offer' }, h('b', null, g.title), ': ', g.promo.join(' · '))),
        h('div', { class: 'notes' }, t('cart.offersNote'))));
    }
    for (const item of state.items) body.append(itemCard(item));
    if (total) body.append(h('div', { class: 'foot' }, t('foot')));

    ui.replaceChildren(h('div', { class: 'panel ' + side, role: 'dialog', 'aria-label': t('panel.title') }, head, body));
  }

  fab.addEventListener('click', () => { open = true; render(); if (!state.running && !state.results.size) runScan(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { open = false; render(); } });
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => render());

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      for (const [k, v] of Object.entries(changes)) if (k in S.DEFAULTS) state.settings[k] = S.sanitize(k, v.newValue);
      I.setLang(state.settings.language);
      API.setPace(state.settings.pace);
      if (!state.running) render();
    });
  } catch (e) { /* not running as an extension */ }

  S.load().then(settings => {
    state.settings = settings;
    I.setLang(settings.language);
    R.mount();
    render();
    if (settings.autoScan) runScan(false);
  });
})();
