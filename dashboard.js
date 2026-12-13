// dashboard.js — extension page: Watchlist · Price history · Settings · About.
(function () {
  'use strict';
  const C = window.ACDF, S = window.ACDF_SETTINGS, I = window.ACDF_I18N, ST = window.ACDF_STORE, U = window.ACDF_UI;
  const t = (k, v) => I.t(k, v);
  const h = U.h;
  const $ = id => document.getElementById(id);
  const TABS = ['watchlist', 'history', 'settings', 'help', 'about'];
  let settings = { ...S.DEFAULTS };
  let tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'watchlist';
  let showAdvanced = false;
  let filter = '';

  const itemUrl = (id, sku, cur, to) => 'https://www.aliexpress.com/item/' + id + '.html' +
    (sku && cur && to ? '?pdp_npi=' + encodeURIComponent(C.npiForSku(sku, cur, to)) : '');
  const money = (v, sym) => C.fmtMoney(v, sym || '$');

  function applyTheme() {
    const dark = settings.theme === 'dark' || (settings.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
  }

  function nav() {
    $('tabs').replaceChildren(...TABS.map(k => h('button', { class: k === tab ? 'on' : '', onclick: () => { tab = k; location.hash = k; draw(); } }, t('d.tab.' + k))));
  }

  // ---------------- watchlist ----------------
  async function viewWatchlist() {
    const sync = await ST.syncWatchlist().catch(() => ({ enabled: false }));
    const list = Object.values(await ST.watchlist()).sort((a, b) => (b.added || 0) - (a.added || 0));
    const meta = (await ST.get('watchMeta')).watchMeta || {};
    const status = h('span', { class: 'faint' }, meta.lastRun ? t('d.lastRun', { d: new Date(meta.lastRun).toLocaleString(I.lang === 'fr' ? 'fr-CA' : 'en-CA') }) : t('d.neverRun'));
    const checkBtn = h('button', { class: 'btn', onclick: async () => {
      checkBtn.disabled = true; checkBtn.textContent = t('d.checking');
      const r = await chrome.runtime.sendMessage({ type: 'acdf-watch-now' }).catch(() => ({}));
      checkBtn.disabled = false; checkBtn.textContent = t('d.checkNow');
      if (r && r.noTab) status.textContent = t('d.needTab');
      else draw();
    } }, t('d.checkNow'));
    const syncNote = sync.enabled ? ' ' + t('d.synced') + (sync.full ? ' ' + t('d.syncFull', { n: sync.max }) : '') : '';
    const out = [h('div', { class: 'toolbar' }, checkBtn, status), h('p', { class: 'faint' }, t('d.watchHow', { h: settings.watchInterval, pct: settings.dropAlertPct }) + syncNote)];
    if (!list.length) { out.push(h('div', { class: 'empty' }, t('d.watchEmpty'))); return out; }
    for (const e of list) {
      const sym = e.sym || '$';
      const change = e.startTotal && e.lastTotal != null ? e.lastTotal - e.startTotal : null;
      const target = h('input', { type: 'number', min: '0', step: '0.01', placeholder: t('pp.targetPh'), value: e.target != null ? String(e.target) : '' });
      target.addEventListener('change', async () => {
        const v = parseFloat(target.value);
        await ST.setTarget(e.id, e.sku, isFinite(v) && v > 0 ? v : null);
      });
      out.push(h('div', { class: 'item' },
        h('img', { class: 'thumb', src: C.thumbUrl(e.img, 120) || '', alt: '', referrerpolicy: 'no-referrer', onerror: ev => { ev.target.style.visibility = 'hidden'; } }),
        h('div', null,
          h('a', { class: 'title', href: itemUrl(e.id, e.sku, e.currency, e.shipTo), target: '_blank', rel: 'noopener' }, e.title || e.id),
          e.variant ? h('div', { class: 'faint' }, t('card.variant', { v: e.variant })) : null,
          h('div', { class: 'nums' },
            h('span', null, t('d.now'), ' ', h('b', null, e.lastTotal != null ? money(e.lastTotal, sym) : e.unreachable ? t('d.noShip') : '?')),
            change != null && Math.abs(change) >= 0.01 ? h('span', { class: change < 0 ? 'good' : 'badv' }, (change < 0 ? '▼ ' : '▲ ') + money(Math.abs(change), sym) + ' ' + t('d.sinceAdded')) : null,
            e.lowest != null ? h('span', { class: 'muted' }, t('d.lowest', { v: money(e.lowest, sym) })) : null,
            e.lastChecked ? h('span', { class: 'faint' }, t('d.checked', { d: U.fmtDate(e.lastChecked, I.lang) })) : null,
            e.lastError ? h('span', { class: 'badv' }, t('d.checkError')) : null)),
        h('div', { class: 'side' },
          h('label', { class: 'faint' }, t('pp.alertBelow')), target,
          h('button', { class: 'btn', onclick: async () => { await ST.unwatch(e.id, e.sku); draw(); } }, t('d.remove')))));
    }
    return out;
  }

  // ---------------- history ----------------
  async function viewHistory() {
    const all = (await ST.allHistory()).filter(x => x.points && x.points.length).sort((a, b) => b.points[b.points.length - 1].t - a.points[a.points.length - 1].t);
    const search = h('input', { class: 'search', type: 'search', placeholder: t('d.filter'), value: filter });
    search.addEventListener('input', () => { filter = search.value; renderList(); });
    const clearBtn = h('button', { class: 'btn', onclick: async () => { if (confirm(t('d.clearConfirm'))) { await ST.deleteHistory(all.map(x => x.key)); draw(); } } }, t('d.clearAll'));
    const listBox = h('div');
    function renderList() {
      const f = filter.trim().toLowerCase();
      const rows = all.filter(x => !f || String(x.meta.title || '').toLowerCase().includes(f) || String(x.meta.id).includes(f));
      if (!rows.length) { listBox.replaceChildren(h('div', { class: 'empty' }, all.length ? t('d.noMatch') : t('d.historyEmpty'))); return; }
      listBox.replaceChildren(...rows.slice(0, 300).map(x => {
        const last = x.points[x.points.length - 1];
        const pts = x.points.filter(p => p.c === last.c && p.to === last.to);
        const useTotal = pts.every(p => p.s != null);
        const sum = C.summarizeHistory(pts, { c: last.c, to: last.to, p: last.p, o: last.o });
        const sym = (x.meta.sym) || (last.c === 'CAD' ? 'C$' : last.c === 'USD' ? 'US $' : last.c === 'EUR' ? '€' : last.c + ' ');
        const v = p => (useTotal ? p.p + p.s : p.p);
        return h('div', { class: 'item' },
          h('img', { class: 'thumb', src: C.thumbUrl(x.meta.img, 120) || '', alt: '', referrerpolicy: 'no-referrer', onerror: ev => { ev.target.style.visibility = 'hidden'; } }),
          h('div', null,
            h('a', { class: 'title', href: itemUrl(x.meta.id, x.meta.sku, last.c, last.to), target: '_blank', rel: 'noopener' }, x.meta.title || x.meta.id),
            x.meta.variant ? h('div', { class: 'faint' }, t('card.variant', { v: x.meta.variant })) : null,
            h('div', { class: 'nums' },
              h('span', null, t(useTotal ? 'd.currentTotal' : 'd.currentPrice'), ' ', h('b', null, money(v(last), sym))),
              sum.count > 1 ? h('span', { class: 'muted' }, t('d.range', { lo: money(v(sum.low), sym), hi: money(v(sum.high), sym) })) : null,
              h('span', { class: 'faint' }, t('pp.trackedVal', { n: pts.length, d: Math.max(1, Math.round(sum.spanDays || 0)) })),
              sum.inflatedOriginal ? h('span', { class: 'badv' }, t('pp.fakeSale', { o: money(sum.inflatedOriginal, sym) })) : null)),
          h('div', { class: 'side' },
            U.sparkline(pts.map(p => ({ t: p.t, v: v(p) })), { w: 160, h: 40 }),
            h('button', { class: 'btn', onclick: async () => { await ST.deleteHistory([x.key]); draw(); } }, t('d.delete'))));
      }));
    }
    renderList();
    return [h('div', { class: 'toolbar' }, search, all.length ? clearBtn : null, h('span', { class: 'faint' }, t('d.historyCount', { n: all.length }))),
      h('p', { class: 'faint' }, t('d.historyHow')), listBox];
  }

  // ---------------- settings ----------------
  function viewSettings() {
    const box = h('div');
    const saved = h('span', { id: 'saved' }, t('options.saved'));
    let timer = null;
    const flash = txt => { saved.textContent = txt; saved.classList.add('show'); clearTimeout(timer); timer = setTimeout(() => saved.classList.remove('show'), 1400); };
    S.render(box, settings, {
      t, grouped: true, showAdvanced,
      onChange: async (k, v) => {
        settings[k] = v; await S.save({ [k]: v }); flash(t('options.saved'));
        if (k === 'language' || k === 'theme') { I.setLang(settings.language); applyTheme(); draw(); }
      }
    });
    const adv = h('input', { type: 'checkbox', id: 'adv', onchange: e => { showAdvanced = e.target.checked; draw(); } });
    adv.checked = showAdvanced;
    return [h('div', { class: 'toolbar' },
      h('label', { class: 'muted', style: 'display:flex;gap:6px;align-items:center' }, adv, t('options.advanced')),
      h('button', { class: 'btn', onclick: async () => { settings = await S.reset(); I.setLang(settings.language); applyTheme(); draw(); } }, t('options.reset')),
      saved), box];
  }

  // ---------------- help ----------------
  function viewHelp() {
    const list = (keys, ordered) => h(ordered ? 'ol' : 'ul', null, keys.map(k => h('li', null, t(k, { h: settings.watchInterval }))));
    return [h('div', { class: 'help' },
      h('h2', null, t('help.title')),
      h('p', null, t('help.intro')),
      h('p', null, h('a', { class: 'btn primary', href: chrome.runtime.getURL(I.lang === 'fr' ? 'COMMENCER-ICI.html' : 'START-HERE.html'), target: '_blank', rel: 'noopener' }, t('help.guide'))),
      h('h3', null, t('help.setup.h')), list(['help.setup.1', 'help.setup.2', 'help.setup.3', 'help.setup.4', 'help.setup.5'], true),
      h('h3', null, t('help.tools.h')), list(['help.tools.cart', 'help.tools.item', 'help.tools.search']),
      h('h3', null, t('help.alerts.h')), list(['help.alerts.1', 'help.alerts.2', 'help.alerts.3']),
      h('h3', null, t('help.trouble.h')), list(['help.trouble.1', 'help.trouble.2', 'help.trouble.3', 'help.trouble.4', 'help.trouble.5']),
      h('h3', null, t('help.data.h')), h('p', null, t('help.data.1')))];
  }

  // ---------------- about ----------------
  function viewAbout() {
    const fileIn = h('input', { type: 'file', accept: 'application/json', style: 'display:none' });
    const msg = h('span', { class: 'faint' });
    fileIn.addEventListener('change', async () => {
      try { const n = await ST.importAll(JSON.parse(await fileIn.files[0].text())); msg.textContent = t('d.imported', { n }); }
      catch (e) { msg.textContent = t('d.importFailed', { msg: e.message }); }
    });
    let version = '';
    try { version = chrome.runtime.getManifest().version; } catch (e) { /* preview */ }
    return [h('div', { class: 'about' },
      h('p', null, t('options.about')),
      h('p', { class: 'muted' }, t('d.aboutData')),
      h('div', { class: 'toolbar' },
        h('button', { class: 'btn', onclick: async () => {
          const blob = new Blob([JSON.stringify(await ST.exportAll(), null, 1)], { type: 'application/json' });
          const a = h('a', { href: URL.createObjectURL(blob), download: 'cart-deal-finder-data-' + new Date().toISOString().slice(0, 10) + '.json' });
          document.body.appendChild(a); a.click(); a.remove();
        } }, t('d.export')),
        h('button', { class: 'btn', onclick: () => fileIn.click() }, t('d.import')), fileIn, msg),
      h('p', { class: 'faint' }, t('d.disclaimer')),
      h('p', { class: 'faint' }, 'v' + version))];
  }

  async function draw() {
    document.documentElement.lang = I.lang;
    document.title = t('panel.title');
    $('appTitle').textContent = t('panel.title');
    $('openCart').textContent = t('d.openCart');
    nav();
    const views = { watchlist: viewWatchlist, history: viewHistory, settings: viewSettings, help: viewHelp, about: viewAbout };
    $('view').replaceChildren(...(await views[tab]()));
  }

  window.addEventListener('hashchange', () => { const k = location.hash.slice(1); if (TABS.includes(k) && k !== tab) { tab = k; draw(); } });
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && (tab === 'watchlist' || tab === 'history') && (changes.watch || changes.watchMeta)) draw();
      if (area === 'sync' && tab === 'watchlist' && Object.keys(changes).some(k => k.startsWith(ST.SYNC_PREFIX))) draw();
    });
    chrome.runtime.sendMessage({ type: 'acdf-clear-badge' });
  } catch (e) { /* preview */ }

  S.load().then(v => { settings = v; I.setLang(v.language); applyTheme(); draw(); });
})();
