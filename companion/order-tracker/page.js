// page.js — the Order Tracker page: active orders with tracking and deadlines, settings, help.
(function () {
  'use strict';
  const A = window.AOT, I = window.AOT_I18N;
  const t = (k, v) => I.t(k, v);
  const $ = id => document.getElementById(id);
  const DEFAULTS = { language: 'auto', theme: 'auto', reminderDays: 7, interval: 12, notifications: true };
  const TABS = ['orders', 'settings', 'help'];
  let tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'orders';
  let settings = Object.assign({}, DEFAULTS);
  let note = '';

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : String(k));
    return el;
  }
  const local = keys => new Promise(r => chrome.storage.local.get(keys, v => r(v || {})));
  const loadSettings = () => new Promise(r => chrome.storage.sync.get(DEFAULTS, v => r(Object.assign({}, DEFAULTS, v || {}))));
  const daysUntil = at => A.daysUntil(at);

  function applyTheme() {
    const dark = settings.theme === 'dark' || (settings.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.lang = I.lang;
    $('appTitle').textContent = t('app');
    $('openOrders').textContent = t('openOrders');
    document.title = t('app');
  }

  function nav() {
    $('tabs').replaceChildren(...TABS.map(k => h('button', { class: k === tab ? 'on' : '', onclick: () => { tab = k; location.hash = k; draw(); } }, t('tab.' + k))));
  }

  function deadlineText(d) {
    const date = I.fmtDate(d.at);
    if (d.kind === 'lateCoupon') return d.amount ? t('dl.lateCoupon', { amount: d.amount, d: date }) : t('dl.lateCouponPlain', { d: date });
    return t('dl.' + d.kind, { d: date });
  }

  function orderCard(o) {
    const tr = o.tracking || {};
    const first = o.lines[0] || {};
    const flags = A.attention(o, { reminderDays: settings.reminderDays });
    const chips = [h('span', { class: 'chip' + (tr.delivered ? ' good' : '') }, tr.delivered ? t('delivered') : (o.status || '?'))];
    for (const f of flags) {
      if (f.kind === 'late') chips.push(h('span', { class: 'chip bad' }, t('late', { n: f.days })));
      if (f.kind === 'stale') chips.push(h('span', { class: 'chip warn' }, t('stale', { n: f.days })));
    }
    const ageDays = o.date ? Math.max(0, Math.floor((Date.now() - o.date) / A.DAY)) : null;
    const rows = [
      h('div', { class: 'title' }, first.title || o.orderId),
      o.lines.length > 1 ? h('div', { class: 'faint' }, t('moreItems', { n: o.lines.length - 1 })) : null,
      h('div', { class: 'line muted' }, [o.store, o.total, ageDays != null ? t('ordered', { d: I.fmtDate(o.date), n: ageDays }) : o.dateText].filter(Boolean).join(' · ')),
      h('div', { class: 'chips' }, chips)
    ];
    if (tr.etaFrom || tr.etaTo) {
      const range = tr.etaFrom && tr.etaTo ? I.fmtDate(tr.etaFrom) + ' – ' + I.fmtDate(tr.etaTo) : I.fmtDate(tr.etaTo || tr.etaFrom);
      rows.push(h('div', { class: 'line' }, t('eta', { range })));
    }
    if (tr.mailNo) {
      const copy = h('button', { class: 'mini', onclick: async e => { try { await navigator.clipboard.writeText(tr.mailNo); e.target.textContent = t('copied'); } catch (err) { /* ignore */ } } }, t('copy'));
      rows.push(h('div', { class: 'line' }, t('trackingNo') + ': ', h('code', null, tr.mailNo), ' ', copy, tr.packages > 1 ? h('span', { class: 'faint' }, ' · ' + t('packages', { n: tr.packages })) : null));
    }
    const last = (tr.events || [])[0];
    if (last) rows.push(h('div', { class: 'line' }, t('latest', { text: last.text }), last.time ? h('span', { class: 'faint' }, ' · ' + new Date(last.time).toLocaleString(I.lang === 'fr' ? 'fr-CA' : 'en-CA', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })) : null));
    else if (o.tab === 'shipped') rows.push(h('div', { class: 'line faint' }, t('noEvents')));
    const dls = A.deadlines(o).filter(d => !(tr.delivered && (d.kind === 'noDelivery' || d.kind === 'lateCoupon')));
    if (dls.length) rows.push(h('ul', { class: 'dl' }, dls.map(d => {
      const n = daysUntil(d.at);
      const cls = n < 0 ? 'past' : n <= settings.reminderDays ? 'soon' : 'ok';
      return h('li', null, h('span', { class: 'dot ' + cls }), h('span', null, deadlineText(d), ' ', h('span', { class: 'faint' }, '(' + (n < 0 ? t('passed') : I.when(n)) + ')')));
    })));
    rows.push(h('div', { class: 'links' },
      h('a', { class: 'link', href: o.detailUrl, target: '_blank', rel: 'noopener' }, t('orderDetails')),
      o.hasTracking || o.tab === 'shipped' ? h('a', { class: 'link', href: o.trackUrl, target: '_blank', rel: 'noopener' }, t('track')) : null));
    return h('div', { class: 'order' },
      h('img', { src: first.img || '', alt: '', referrerpolicy: 'no-referrer', onerror: e => { e.target.style.visibility = 'hidden'; } }),
      h('div', null, rows));
  }

  async function viewOrders() {
    const { orders = {}, ordersMeta: meta = {} } = await local(['orders', 'ordersMeta']);
    const status = h('span', { class: 'faint' }, meta.lastRun ? t('lastRun', { d: new Date(meta.lastRun).toLocaleString(I.lang === 'fr' ? 'fr-CA' : 'en-CA') }) : t('never'));
    const btn = h('button', { class: 'btn', onclick: async () => {
      btn.disabled = true; btn.textContent = t('refreshing');
      const r = await chrome.runtime.sendMessage({ type: 'aot-refresh-now' }).catch(() => ({}));
      btn.disabled = false; btn.textContent = t('refresh');
      note = r && r.noTab ? t('needTab') : '';
      draw();
    } }, t('refresh'));
    const out = [h('div', { class: 'toolbar' }, btn, status), h('p', { class: 'faint' }, t('howItWorks', { h: settings.interval, n: settings.reminderDays }))];
    if (note) out.push(h('div', { class: 'box warn' }, note));
    if (meta.error) out.push(h('div', { class: 'box warn' }, meta.error === 'verification' ? t('verification') : t('error', { msg: meta.error })));
    const list = Object.values(orders);
    if (!list.length) { out.push(h('div', { class: 'empty' }, t('empty'))); return out; }
    const scored = list.map(o => ({ o, flags: A.attention(o, { reminderDays: settings.reminderDays }), next: (A.deadlines(o).find(d => d.at > Date.now()) || {}).at || Infinity }));
    const need = scored.filter(x => x.flags.length).sort((a, b) => a.next - b.next);
    const rest = scored.filter(x => !x.flags.length).sort((a, b) => (b.o.date || 0) - (a.o.date || 0));
    if (need.length) out.push(h('h2', { class: 'group' }, t('attention', { n: need.length })), need.map(x => orderCard(x.o)));
    if (rest.length) out.push(h('h2', { class: 'group' }, t('others', { n: rest.length })), rest.map(x => orderCard(x.o)));
    return out;
  }

  function viewSettings() {
    const saved = h('span', { id: 'saved' }, t('saved'));
    const save = async (k, v) => {
      settings[k] = v;
      await new Promise(r => chrome.storage.sync.set({ [k]: v }, r));
      saved.classList.add('show'); setTimeout(() => saved.classList.remove('show'), 1200);
      if (k === 'language' || k === 'theme') { I.setLang(settings.language); applyTheme(); draw(); }
    };
    const num = (k, min, max) => h('input', { type: 'number', min: String(min), max: String(max), value: String(settings[k]),
      onchange: e => { const v = Math.max(min, Math.min(max, Math.round(Number(e.target.value) || DEFAULTS[k]))); e.target.value = v; save(k, v); } });
    const sel = (k, opts) => { const s = h('select', { onchange: e => save(k, e.target.value) }, opts.map(([v, label]) => { const o = h('option', { value: v }, label); if (settings[k] === v) o.selected = true; return o; })); return s; };
    const chk = k => { const c = h('input', { type: 'checkbox', onchange: e => save(k, e.target.checked) }); c.checked = !!settings[k]; return c; };
    const row = (label, input, hint) => h('div', { class: 'set-row' }, h('div', null, h('div', null, label), hint ? h('div', { class: 'faint' }, hint) : null), input);
    return [h('div', { class: 'toolbar' }, saved), h('div', { class: 'set' },
      row(t('set.reminderDays'), num('reminderDays', 1, 30)),
      row(t('set.interval'), num('interval', 2, 72), t('set.interval.hint')),
      row(t('set.notifications'), chk('notifications')),
      row(t('set.language'), sel('language', [['auto', t('opt.auto')], ['en', 'English'], ['fr', 'Français']])),
      row(t('set.theme'), sel('theme', [['auto', t('opt.auto')], ['light', t('opt.light')], ['dark', t('opt.dark')]])))];
  }

  function viewHelp() {
    let version = '';
    try { version = chrome.runtime.getManifest().version; } catch (e) { /* preview */ }
    return [h('div', { class: 'help' },
      h('h2', null, t('help.title')),
      ['help.1', 'help.2', 'help.3', 'help.4'].map(k => h('p', null, t(k))),
      h('p', { class: 'muted' }, t('help.privacy')),
      h('p', { class: 'faint' }, t('help.companion')),
      h('p', { class: 'faint' }, t('disclaimer') + ' · v' + version))];
  }

  async function draw() {
    nav();
    const views = { orders: viewOrders, settings: viewSettings, help: viewHelp };
    const content = await views[tab]();
    $('view').replaceChildren(...[].concat(content).flat());
  }

  chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && tab === 'orders' && (changes.orders || changes.ordersMeta)) draw(); });
  window.addEventListener('hashchange', () => { const k = location.hash.slice(1); if (TABS.includes(k) && k !== tab) { tab = k; draw(); } });
  loadSettings().then(v => { settings = v; I.setLang(v.language); applyTheme(); draw(); });
})();
