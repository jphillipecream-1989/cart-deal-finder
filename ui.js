// ui.js — shared building blocks for the in-page panels (cart, product page, search page).
(function (root) {
  'use strict';
  const C = root.ACDF;

  const CSS = `
    :host { all: initial;
      --bg: #ffffff; --fg: #111827; --muted: #6b7280; --faint: #9ca3af; --line: #e5e7eb; --soft: #f3f4f6;
      --accent: #e62e04; --accent-fg: #ffffff; --good: #047857; --good-bg: #ecfdf5; --good-line: #a7f3d0;
      --warn-fg: #92400e; --warn-bg: #fffbeb; --warn-line: #fde68a; --err-fg: #991b1b; --err-bg: #fef2f2; --err-line: #fecaca;
      --same-bg: #dcfce7; --same-fg: #166534; --very-bg: #e0f2fe; --very-fg: #075985; --fab: #111827; }
    :host(.dark) {
      --bg: #111318; --fg: #e5e7eb; --muted: #9ca3af; --faint: #6b7280; --line: #2a2f3a; --soft: #1c2029;
      --accent: #ff5a36; --good: #34d399; --good-bg: #0b2a20; --good-line: #14532d;
      --warn-fg: #fcd34d; --warn-bg: #2a2108; --warn-line: #5c4610; --err-fg: #fca5a5; --err-bg: #2a1111; --err-line: #5b1c1c;
      --same-bg: #12351f; --same-fg: #86efac; --very-bg: #0c2a3d; --very-fg: #7dd3fc; --fab: #e62e04; }
    * { box-sizing: border-box; font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
    .fab { position: fixed; bottom: 24px; background: var(--fab); color: #fff; border: 0; border-radius: 999px;
      padding: 12px 18px; font-size: 14px; font-weight: 600; cursor: pointer; box-shadow: 0 6px 20px rgba(0,0,0,.25); display: flex; gap: 8px; align-items: center; }
    .fab.right { right: 20px; } .fab.left { left: 20px; }
    .fab .dot { width: 8px; height: 8px; border-radius: 50%; background: #22c55e; }
    .panel { position: fixed; top: 0; width: 460px; max-width: 100vw; height: 100vh; background: var(--bg); color: var(--fg);
      box-shadow: 0 0 30px rgba(0,0,0,.25); display: flex; flex-direction: column; font-size: 13px; }
    .panel.right { right: 0; } .panel.left { left: 0; }
    .head { padding: 14px 16px 10px; border-bottom: 1px solid var(--line); }
    .title { display: flex; align-items: center; justify-content: space-between; }
    .title h2 { margin: 0; font-size: 16px; font-weight: 700; }
    .x { background: none; border: 0; font-size: 22px; line-height: 1; cursor: pointer; color: var(--muted); }
    .meta { color: var(--muted); margin-top: 4px; }
    .actions { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; align-items: center; }
    button.btn { border: 1px solid var(--line); background: var(--bg); border-radius: 8px; padding: 7px 12px; font-size: 13px; cursor: pointer; color: var(--fg); }
    button.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-fg); font-weight: 600; }
    button.btn:disabled { opacity: .55; cursor: default; }
    .status { margin-top: 10px; color: var(--fg); opacity: .85; }
    .bar { height: 4px; background: var(--soft); border-radius: 4px; margin-top: 6px; overflow: hidden; }
    .bar > div { height: 100%; background: var(--accent); transition: width .3s; }
    .body { overflow-y: auto; padding: 12px 16px 24px; flex: 1; }
    .box { border-radius: 10px; padding: 10px 12px; margin-bottom: 12px; border: 1px solid; }
    .summary { background: var(--good-bg); border-color: var(--good-line); color: var(--good); }
    .summary.none { background: var(--soft); border-color: var(--line); color: var(--fg); }
    .warn { background: var(--warn-bg); border-color: var(--warn-line); color: var(--warn-fg); }
    .err { background: var(--err-bg); border-color: var(--err-line); color: var(--err-fg); }
    .card { border: 1px solid var(--line); border-radius: 12px; padding: 12px; margin-bottom: 12px; }
    .card h3 { margin: 0 0 8px; font-size: 13.5px; }
    .row { display: flex; gap: 10px; }
    .thumb { width: 56px; height: 56px; border-radius: 8px; object-fit: cover; background: var(--soft); flex: none; }
    .thumb.sm { width: 44px; height: 44px; }
    .t { font-weight: 600; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .sub { color: var(--muted); margin-top: 3px; line-height: 1.4; }
    .deals { margin-top: 10px; border-top: 1px dashed var(--line); padding-top: 8px; }
    .deal { padding: 8px 0; border-bottom: 1px solid var(--soft); }
    .deal:last-child { border-bottom: 0; }
    .big { font-size: 15px; font-weight: 700; }
    .save { color: var(--good); font-weight: 700; }
    .bad { color: var(--err-fg); font-weight: 700; }
    .chips { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 4px; }
    .chip { font-size: 11px; padding: 2px 7px; border-radius: 999px; background: var(--soft); color: var(--fg); }
    .chip.same, .chip.good { background: var(--same-bg); color: var(--same-fg); }
    .chip.very { background: var(--very-bg); color: var(--very-fg); }
    .chip.warn, .chip.ok { background: var(--warn-bg); color: var(--warn-fg); }
    .chip.badc { background: var(--err-bg); color: var(--err-fg); }
    a.link { color: var(--accent); text-decoration: none; font-weight: 600; }
    a.link:hover { text-decoration: underline; }
    .links { display: flex; gap: 12px; flex-wrap: wrap; }
    .none { color: var(--muted); margin-top: 8px; }
    .notes { color: var(--faint); font-size: 12px; margin-top: 6px; }
    .kv { display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; }
    .kv .k { color: var(--muted); }
    .checks { list-style: none; padding: 0; margin: 6px 0 0; }
    .checks li { padding: 3px 0; display: flex; gap: 8px; align-items: baseline; }
    .dotc { width: 9px; height: 9px; border-radius: 50%; flex: none; display: inline-block; }
    .dotc.good { background: #22c55e; } .dotc.ok { background: #f59e0b; } .dotc.bad { background: #ef4444; }
    .spark { width: 100%; height: 60px; display: block; margin: 6px 0; }
    select.sel, input.inp { padding: 6px 8px; border: 1px solid var(--line); border-radius: 6px; font-size: 13px; background: var(--bg); color: var(--fg); max-width: 100%; }
    details.quick { margin-top: 10px; }
    details.quick summary { cursor: pointer; color: var(--fg); }
    .set-row { display: grid; grid-template-columns: 1fr 150px; gap: 10px; align-items: center; padding: 5px 0; }
    .set-label { display: flex; flex-direction: column; gap: 2px; }
    .set-hint { color: var(--faint); font-size: 11.5px; }
    .set-input { width: 100%; padding: 5px 7px; border: 1px solid var(--line); border-radius: 6px; font-size: 13px; background: var(--bg); color: var(--fg); }
    .set-input.set-bool { width: auto; justify-self: end; }
    .foot { color: var(--faint); font-size: 11.5px; margin-top: 14px; line-height: 1.45; }
    .dist { display: grid; grid-template-columns: 24px 1fr 38px; gap: 3px 8px; align-items: center; margin: 8px 0; font-size: 12px; color: var(--muted); }
    .meter { height: 7px; background: var(--soft); border-radius: 4px; overflow: hidden; }
    .meter > div { height: 100%; background: #f59e0b; }
    .photos { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; margin-top: 6px; }
    .photos a { display: block; }
    .photos img { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 6px; background: var(--soft); display: block; }
    .sec { margin-top: 10px; }
    .sec h4 { margin: 0 0 4px; font-size: 12.5px; }
    .rv { border-top: 1px solid var(--soft); padding: 6px 0; line-height: 1.4; }
    .rv .st { color: #f59e0b; letter-spacing: 1px; }
    .offer { padding: 4px 0; }
  `;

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

  // A fixed-position Shadow DOM root with a floating button and a panel slot.
  function createRoot(id) {
    const host = document.createElement('div');
    host.id = id;
    host.style.cssText = 'all: initial; position: fixed; z-index: 2147483000; top: 0; right: 0;';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = CSS;
    const fab = document.createElement('button');
    const ui = document.createElement('div');
    shadow.append(style, fab, ui);
    const r = {
      host, shadow, fab, ui,
      side: settings => (settings.buttonPosition === 'bottom-left' ? 'left' : 'right'),
      theme(settings) {
        const pref = settings.theme;
        const dark = pref === 'dark' || (pref === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        host.classList.toggle('dark', !!dark);
      },
      mount() { document.documentElement.appendChild(host); }
    };
    return r;
  }

  const chip = (cls, text) => h('span', { class: 'chip ' + (cls || '') }, text);
  const img = (src, cls) => h('img', { class: 'thumb ' + (cls || ''), src: C.thumbUrl(src, 120) || '', loading: 'lazy', referrerpolicy: 'no-referrer', alt: '',
    onerror: e => { e.target.style.visibility = 'hidden'; } });
  const days = (t, a, b) => (a != null && b != null ? t('days.range', { a, b }) : b != null ? t('days.max', { b }) : '');
  const codeAlias = c => { const u = String(c || '').toUpperCase(); return u === 'GB' ? 'UK' : u; };

  function listingUrl(ctx, id, sku) {
    if (!sku) return 'https://' + location.host + '/item/' + id + '.html';
    return 'https://' + location.host + '/item/' + id + '.html?pdp_npi=' + encodeURIComponent(C.npiForSku(sku, ctx.currency, ctx.shipTo));
  }
  const matchLabel = (t, m) => t(m === 'same' ? 'chip.same' : m === 'very' ? 'chip.very' : 'chip.similar');

  // One "cheaper copy" row. opts: { ctx, t, qty, origTotal }
  function dealRow(d, opts) {
    const { ctx, t, qty, origTotal } = opts;
    const money = v => C.fmtMoney(v, ctx.sym);
    const chips = [chip(d.cand.match, matchLabel(t, d.cand.match)), chip('', t('chip.shipsTo', { c: ctx.shipTo }))];
    if (d.fromCode && d.fromCode === codeAlias(ctx.shipTo)) chips.push(chip('', t('chip.domestic')));
    if (d.cand.choice) chips.push(chip('', t('chip.choice')));
    if (d.cand.welcome) chips.push(chip('warn', t('chip.newShopper')));
    if (d.confidence === 'partial') chips.push(chip('warn', t('chip.variantPartial')));
    if (d.confidence === 'unclear' || d.confidence === 'unknown') chips.push(chip('warn', t('chip.variantUnclear')));
    if (qty > 1) chips.push(chip('warn', t('chip.qtyEst')));
    if (opts.showOffers !== false && d.offers && d.offers.coupons && d.offers.coupons.length) chips.push(chip('', t('chip.coupon', { text: d.offers.coupons[0].text })));
    const pct = origTotal > 0 ? Math.round(100 * d.saving / origTotal) : 0;
    const store = d.store || {};
    const storeBits = [store.storeRating ? t('deal.store', { r: store.storeRating }) : '', store.positive ? t('deal.positive', { p: store.positive }) : '', d.cand.sold || ''].filter(Boolean).join(' · ');
    const ship = d.fee === 0 ? t('ship.free') : t('ship.amount', { amount: money(d.fee) });
    const dd = days(t, d.minDays, d.maxDays);
    return h('div', { class: 'deal' },
      h('div', { class: 'row' },
        img(d.cand.img, 'sm'),
        h('div', { style: 'flex:1; min-width:0' },
          h('div', null, h('span', { class: 'big' }, t('deal.total', { total: money(d.total) })), ' · ',
            h('span', { class: 'save' }, t('deal.save', { amount: money(d.saving), pct }))),
          h('div', { class: 'sub' }, t('deal.line', { price: money(d.price), qty: qty > 1 ? ' × ' + qty : '', ship, from: d.from || '?' }) + (dd ? ' · ' + dd : '')),
          d.variant ? h('div', { class: 'sub' }, t('card.variant', { v: d.variant })) : null,
          h('div', { class: 'sub t' }, d.cand.title),
          storeBits ? h('div', { class: 'sub' }, storeBits) : null,
          h('div', { class: 'chips' }, chips),
          h('div', { style: 'margin-top:6px' }, h('a', { class: 'link', href: listingUrl(ctx, d.cand.id, d.skuIdStr), target: '_blank', rel: 'noopener' }, t('deal.open'))))));
  }

  const stars = n => { const k = Math.max(0, Math.min(5, Math.round(n || 0))); return '★★★★★'.slice(0, k) + '☆☆☆☆☆'.slice(0, 5 - k); };

  // Tiny SVG price chart. points: [{t, v}] (v = price or total)
  function sparkline(points, opts) {
    const NS = 'http://www.w3.org/2000/svg';
    const w = (opts && opts.w) || 400, hgt = (opts && opts.h) || 60, pad = 4;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + hgt);
    svg.setAttribute('class', 'spark');
    svg.setAttribute('preserveAspectRatio', 'none');
    const pts = (points || []).filter(p => p.v != null && isFinite(p.v));
    if (pts.length < 2) return svg;
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t || t0 + 1;
    const vs = pts.map(p => p.v), lo = Math.min(...vs), hi = Math.max(...vs);
    const x = tt => pad + (w - 2 * pad) * ((tt - t0) / Math.max(1, t1 - t0));
    const y = v => hi === lo ? hgt / 2 : pad + (hgt - 2 * pad) * (1 - (v - lo) / (hi - lo));
    // step line: a price holds until the next observation
    let d = 'M' + x(pts[0].t).toFixed(1) + ' ' + y(pts[0].v).toFixed(1);
    for (let i = 1; i < pts.length; i++) d += ' H' + x(pts[i].t).toFixed(1) + ' V' + y(pts[i].v).toFixed(1);
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2');
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.appendChild(path);
    const last = pts[pts.length - 1];
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('cx', x(last.t)); dot.setAttribute('cy', y(last.v)); dot.setAttribute('r', '3'); dot.setAttribute('fill', 'currentColor');
    svg.appendChild(dot);
    return svg;
  }

  function fmtDate(ts, lang) {
    try { return new Date(ts).toLocaleDateString(lang === 'fr' ? 'fr-CA' : 'en-CA', { year: 'numeric', month: 'short', day: 'numeric' }); }
    catch (e) { return new Date(ts).toISOString().slice(0, 10); }
  }

  root.ACDF_UI = { CSS, h, createRoot, chip, img, days, listingUrl, matchLabel, dealRow, sparkline, fmtDate, codeAlias, stars };
})(typeof globalThis !== 'undefined' ? globalThis : this);
