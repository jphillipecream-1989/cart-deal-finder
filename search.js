// search.js — search result pages: each listing's real price range across variants + shipping,
// flags "bait" prices (a cheap accessory variant advertised as the price), re-ranks by true total.
(function () {
  'use strict';
  if (window.__ACDF_SEARCH__) return;
  window.__ACDF_SEARCH__ = true;

  const C = window.ACDF, API = window.ACDF_API, S = window.ACDF_SETTINGS, I = window.ACDF_I18N, E = window.ACDF_ENGINE, U = window.ACDF_UI, ST = window.ACDF_STORE;
  const t = (k, v) => I.t(k, v);
  const h = U.h;

  const state = {
    settings: { ...S.DEFAULTS }, ctx: null, items: [], results: new Map(), running: false, stopRequested: false,
    status: '', captcha: null, sortBy: 'typical', hideBait: false
  };
  window.__ACDF_SEARCH_STATE__ = state;
  const money = v => C.fmtMoney(v, state.ctx && state.ctx.sym);

  // The page embeds its first 60 results as JSON in an inline script.
  function pageItems() {
    for (const s of document.querySelectorAll('script')) {
      const txt = s.textContent || '';
      if (!txt.includes('init-data-start')) continue;
      try {
        const parsed = C.parseSearchHtml(txt);
        return parsed.items.map(it => C.normalizeSearchItem(it, 'page')).filter(Boolean);
      } catch (e) { return []; }
    }
    return [];
  }

  async function checkOne(it) {
    const res = await API.pdp(state.ctx, it.id);
    const sum = C.variantPriceSummary(res, state.settings.baitRatio);
    const ship = C.readShipping(res);
    const store = C.readStore(res);
    if (!state.ctx.sym) state.ctx.sym = C.currencySymbol(res) || '$';
    const fee = ship.known && !ship.unreachable ? ship.fee : null;
    const out = {
      it, sum, fee, unreachable: !!ship.unreachable, from: ship.from || '', maxDays: ship.maxDays, minDays: ship.minDays, store,
      typicalTotal: sum && fee != null ? sum.median + fee : null,
      minTotal: sum && fee != null ? sum.min + fee : null
    };
    const selected = String(res.SKU && res.SKU.selectedSkuIdStr || '');
    const p = selected ? C.skuPrice(res, selected) : null;
    if (state.settings.recordHistory && p != null) E.remember({ settings: state.settings, ctx: state.ctx }, it.id, selected, p, fee, { title: it.title, img: it.img }, C.originalPrice(res, selected));
    return out;
  }

  async function run() {
    if (state.running) return;
    state.running = true; state.stopRequested = false; state.captcha = null; open = true; render();
    try {
      API.setPace(state.settings.pace);
      if (!state.ctx) state.ctx = await API.detectContext({ shipTo: state.settings.shipTo, currency: state.settings.currency });
      if (!state.items.length) state.items = pageItems();
      const n = Math.min(state.items.length, Number(state.settings.searchCheckCount) || 20);
      const todo = state.items.slice(0, n).filter(it => !state.results.has(it.id));
      for (let i = 0; i < todo.length; i++) {
        if (state.stopRequested) { state.status = t('status.stopped'); return; }
        state.status = t('sr.checking', { i: state.results.size + 1, n });
        render();
        try { state.results.set(todo[i].id, await checkOne(todo[i])); }
        catch (e) { if (E.isCaptcha(e)) throw e; state.results.set(todo[i].id, { it: todo[i], error: e.message }); }
        decorate();
      }
      state.status = state.items.length ? t('sr.done', { n: state.results.size }) : t('sr.noItems');
    } catch (e) {
      if (E.isCaptcha(e)) { state.captcha = e.url || location.href; state.status = t('status.paused'); }
      else state.status = t('err.body', { msg: e.message });
    } finally { state.running = false; render(); decorate(); }
  }

  // ---------------- badges on the result cards ----------------
  function badgeFor(r) {
    const css = 'all:initial;position:absolute;left:6px;top:6px;z-index:5;display:flex;flex-direction:column;gap:3px;font:600 11px/1.25 -apple-system,Segoe UI,Roboto,Arial,sans-serif;pointer-events:none;';
    const pill = (txt, bg, fg) => { const s = document.createElement('span'); s.textContent = txt; s.style.cssText = 'all:initial;font:inherit;padding:3px 7px;border-radius:999px;background:' + bg + ';color:' + fg + ';box-shadow:0 1px 3px rgba(0,0,0,.25);white-space:nowrap;'; return s; };
    const wrap = document.createElement('div');
    wrap.className = 'acdf-badge';
    wrap.style.cssText = css;
    if (r.error) wrap.append(pill(t('sr.badgeErr'), '#6b7280', '#fff'));
    else if (r.unreachable) wrap.append(pill(t('sr.badgeNoShip', { c: state.ctx.shipTo }), '#991b1b', '#fff'));
    else if (r.sum) {
      wrap.append(pill(r.typicalTotal != null ? t('sr.badgeTotal', { v: money(r.typicalTotal) }) : t('sr.badgePrice', { v: money(r.sum.median) }), '#111827', '#fff'));
      if (r.sum.bait) wrap.append(pill(t('sr.badgeBait'), '#e62e04', '#fff'));
    }
    return wrap;
  }

  function decorate() {
    for (const r of state.results.values()) {
      const links = document.querySelectorAll('a[href*="/item/' + r.it.id + '.html"]');
      for (const a of links) {
        const card = a.closest('[class*="card"]') || a;
        if (card.querySelector(':scope > .acdf-badge')) continue;
        if (getComputedStyle(card).position === 'static') card.style.position = 'relative';
        card.appendChild(badgeFor(r));
      }
    }
  }
  // cards render lazily as you scroll: re-apply badges when the list changes
  const mo = new MutationObserver(() => { if (state.results.size) { clearTimeout(mo.timer); mo.timer = setTimeout(decorate, 250); } });

  // ---------------- panel ----------------
  const R = U.createRoot('acdf-search');
  const { fab, ui } = R;
  let open = false;

  function resultRow(r, rank) {
    const it = r.it;
    const lines = [];
    if (r.error) lines.push(h('div', { class: 'sub' }, t('sr.rowErr', { msg: r.error })));
    else if (r.unreachable) lines.push(h('div', { class: 'bad' }, t('pp.noShip', { c: state.ctx.shipTo })));
    else if (r.sum) {
      const ship = r.fee == null ? t('ship.unknown') : r.fee === 0 ? t('ship.free') : t('ship.amount', { amount: money(r.fee) });
      lines.push(h('div', null,
        h('span', { class: 'big' }, r.typicalTotal != null ? t('deal.total', { total: money(r.typicalTotal) }) : money(r.sum.median)),
        ' ', h('span', { class: 'sub' }, t('sr.typical'))));
      lines.push(h('div', { class: 'sub' }, t('sr.range', { min: money(r.sum.min), max: money(r.sum.max), n: r.sum.count }) + ' + ' + ship + (r.from ? t('card.from', { from: r.from }) : '')));
      const chips = [];
      if (it.price != null && r.sum.median > it.price * 1.5) chips.push(U.chip('warn', t('sr.advertised', { p: money(it.price) })));
      if (r.sum.bait) chips.push(U.chip('badc', r.sum.cheapest.name ? t('sr.bait', { v: r.sum.cheapest.name }) : t('sr.baitNoName')));
      if (it.welcome) chips.push(U.chip('warn', t('chip.newShopper')));
      if (r.store && r.store.storeRating) chips.push(U.chip('', t('deal.store', { r: r.store.storeRating })));
      if (chips.length) lines.push(h('div', { class: 'chips' }, chips));
    }
    return h('div', { class: 'deal' }, h('div', { class: 'row' },
      h('div', { class: 'sub', style: 'width:18px;text-align:right;flex:none' }, String(rank)),
      U.img(it.img, 'sm'),
      h('div', { style: 'flex:1;min-width:0' },
        h('a', { class: 'link t', href: U.listingUrl(state.ctx, it.id), target: '_blank', rel: 'noopener' }, it.title),
        lines)));
  }

  function sorted() {
    let rows = [...state.results.values()];
    if (state.hideBait) rows = rows.filter(r => !(r.sum && r.sum.bait));
    const key = r => (r.error || r.unreachable || !r.sum) ? Infinity : (state.sortBy === 'min' ? (r.minTotal ?? r.sum.min) : (r.typicalTotal ?? r.sum.median));
    return rows.sort((a, b) => key(a) - key(b));
  }

  function render() {
    R.theme(state.settings);
    const side = R.side(state.settings);
    fab.className = 'fab ' + side;
    fab.replaceChildren(h('span', { class: 'dot' }), state.running ? t('sr.fabRunning') : t('sr.fab'));
    fab.style.display = open ? 'none' : 'flex';
    if (!open) { ui.replaceChildren(); return; }
    const n = Math.min(state.items.length || 60, Number(state.settings.searchCheckCount) || 20);
    const sortSel = h('select', { class: 'sel', onchange: e => { state.sortBy = e.target.value; render(); } },
      ['typical', 'min'].map(v => { const o = h('option', { value: v }, t('sr.sort.' + v)); if (state.sortBy === v) o.selected = true; return o; }));
    const baitChk = h('input', { type: 'checkbox', onchange: e => { state.hideBait = e.target.checked; render(); } });
    baitChk.checked = state.hideBait;
    const head = h('div', { class: 'head' },
      h('div', { class: 'title' }, h('h2', null, t('sr.title')),
        h('button', { class: 'x', title: t('btn.close'), 'aria-label': t('btn.close'), onclick: () => { open = false; render(); } }, '×')),
      h('div', { class: 'meta' }, t('sr.meta')),
      h('div', { class: 'actions' },
        state.running
          ? h('button', { class: 'btn', onclick: () => { state.stopRequested = true; } }, t('btn.stop'))
          : h('button', { class: 'btn primary', onclick: run }, state.results.size ? t('sr.more', { n }) : t('sr.check', { n })),
        state.results.size ? sortSel : null,
        state.results.size ? h('label', { class: 'sub', style: 'display:flex;gap:4px;align-items:center' }, baitChk, t('sr.hideBait')) : null),
      state.status ? h('div', { class: 'status' }, state.status) : null,
      state.running ? h('div', { class: 'bar' }, h('div', { style: 'width:' + Math.round(100 * state.results.size / Math.max(1, n)) + '%' })) : null);
    const body = h('div', { class: 'body' });
    if (state.captcha) body.append(h('div', { class: 'box warn' }, t('captcha.title'), ' ', h('a', { class: 'link', href: state.captcha, target: '_blank', rel: 'noopener' }, t('captcha.open'))));
    if (!state.results.size && !state.running) body.append(h('div', { class: 'none' }, t('sr.intro')));
    const rows = sorted();
    if (rows.length) {
      const baitCount = [...state.results.values()].filter(r => r.sum && r.sum.bait).length;
      if (baitCount) body.append(h('div', { class: 'box warn' }, t('sr.baitSummary', { n: baitCount })));
      body.append(h('div', { class: 'card' }, rows.map((r, i) => resultRow(r, i + 1))));
      body.append(h('div', { class: 'foot' }, t('sr.foot')));
    }
    ui.replaceChildren(h('div', { class: 'panel ' + side, role: 'dialog', 'aria-label': t('sr.title') }, head, body));
  }

  fab.addEventListener('click', () => { open = true; render(); if (!state.results.size && !state.running) run(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { open = false; render(); } });

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      for (const [k, v] of Object.entries(changes)) if (k in S.DEFAULTS) state.settings[k] = S.sanitize(k, v.newValue);
      I.setLang(state.settings.language);
      if (!state.settings.searchHelper) { R.host.remove(); document.querySelectorAll('.acdf-badge').forEach(b => b.remove()); mo.disconnect(); return; }
      if (!state.running) render();
    });
  } catch (e) { /* not an extension context */ }

  S.load().then(settings => {
    state.settings = settings;
    I.setLang(settings.language);
    if (!settings.searchHelper) return;
    state.items = pageItems();
    R.mount();
    render();
    mo.observe(document.body, { childList: true, subtree: true });
    if (settings.searchAutoCheck && state.items.length) run();
  });
})();
