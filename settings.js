// settings.js — every user setting is declared once here. The options page and the quick settings
// in the cart panel are both generated from this schema, so adding a setting = adding one entry.
(function (root) {
  'use strict';

  const SCHEMA = [
    { group: 'general', items: [
      { key: 'language', type: 'select', options: ['auto', 'en', 'fr'], def: 'auto' },
      { key: 'theme', type: 'select', options: ['auto', 'light', 'dark'], def: 'auto' },
      { key: 'buttonPosition', type: 'select', options: ['bottom-right', 'bottom-left'], def: 'bottom-right' },
      { key: 'autoScan', type: 'bool', def: false },
      { key: 'onlyChecked', type: 'bool', def: false, quick: true }
    ]},
    { group: 'location', items: [
      { key: 'shipTo', type: 'text', def: '', pattern: /^[A-Z]{2}$/, upper: true, placeholder: 'auto' },
      { key: 'currency', type: 'text', def: '', pattern: /^[A-Z]{3}$/, upper: true, placeholder: 'auto' },
      { key: 'shipFromSearch', type: 'text', def: '', upper: true, placeholder: 'any' }
    ]},
    { group: 'search', items: [
      { key: 'photoSearch', type: 'bool', def: true },
      { key: 'photoResults', type: 'number', def: 40, min: 10, max: 60, step: 10 },
      { key: 'keywordSearch', type: 'bool', def: true, quick: true },
      { key: 'keywordWords', type: 'number', def: 8, min: 3, max: 15 },
      { key: 'deepCheck', type: 'number', def: 4, min: 1, max: 10, quick: true },
      { key: 'warehousesPerListing', type: 'number', def: 3, min: 1, max: 5 }
    ]},
    { group: 'matching', items: [
      { key: 'matchMode', type: 'select', options: ['strict', 'balanced', 'loose'], def: 'balanced', quick: true },
      { key: 'requireExactVariant', type: 'bool', def: false },
      { key: 'samePhotoThreshold', type: 'number', def: 10, min: 0, max: 24, advanced: true },
      { key: 'similarPhotoThreshold', type: 'number', def: 18, min: 4, max: 32, advanced: true },
      { key: 'titleThreshold', type: 'number', def: 0.5, min: 0.1, max: 1, step: 0.05, advanced: true }
    ]},
    { group: 'filters', items: [
      { key: 'minSaving', type: 'number', def: 0.5, min: 0, max: 100000, step: 0.25, quick: true },
      { key: 'minSavingPct', type: 'number', def: 0, min: 0, max: 95 },
      { key: 'minStoreRating', type: 'number', def: 0, min: 0, max: 5, step: 0.1 },
      { key: 'minPositivePct', type: 'number', def: 0, min: 0, max: 100 },
      { key: 'minOrders', type: 'number', def: 0, min: 0, max: 1000000 },
      { key: 'maxDeliveryDays', type: 'number', def: 0, min: 0, max: 120 },
      { key: 'excludeNewShopperPrices', type: 'bool', def: false },
      { key: 'maxDealsPerItem', type: 'number', def: 3, min: 1, max: 10 },
      { key: 'sortBy', type: 'select', options: ['saving', 'total', 'delivery'], def: 'saving' }
    ]},
    { group: 'tools', items: [
      { key: 'productHelper', type: 'bool', def: true },
      { key: 'reviewInsights', type: 'bool', def: true },
      { key: 'showOffers', type: 'bool', def: true },
      { key: 'searchHelper', type: 'bool', def: true },
      { key: 'searchCheckCount', type: 'number', def: 20, min: 5, max: 60, step: 5 },
      { key: 'searchAutoCheck', type: 'bool', def: false },
      { key: 'baitRatio', type: 'number', def: 0.5, min: 0.1, max: 0.9, step: 0.05, advanced: true }
    ]},
    { group: 'history', items: [
      { key: 'recordHistory', type: 'bool', def: true },
      { key: 'watchInterval', type: 'number', def: 6, min: 1, max: 72 },
      { key: 'dropAlertPct', type: 'number', def: 5, min: 0, max: 90 },
      { key: 'notifications', type: 'bool', def: true },
      { key: 'syncWatchlist', type: 'bool', def: true },
      { key: 'historyMaxPoints', type: 'number', def: 150, min: 20, max: 1000, step: 10, advanced: true }
    ]},
    { group: 'performance', items: [
      { key: 'pace', type: 'number', def: 900, min: 300, max: 5000, step: 100 }
    ]}
  ];

  const DEFAULTS = {};
  const BY_KEY = {};
  for (const g of SCHEMA) for (const it of g.items) { DEFAULTS[it.key] = it.def; BY_KEY[it.key] = it; }

  function sanitize(key, value) {
    const it = BY_KEY[key];
    if (!it) return undefined;
    if (it.type === 'bool') return !!value;
    if (it.type === 'select') return it.options.includes(value) ? value : it.def;
    if (it.type === 'number') {
      let v = Number(value);
      if (!isFinite(v)) v = it.def;
      return Math.min(it.max, Math.max(it.min, v));
    }
    let s = String(value == null ? '' : value).trim();
    if (it.upper) s = s.toUpperCase();
    if (s && it.pattern && !it.pattern.test(s)) return it.def;
    return s;
  }

  function sanitizeAll(obj) {
    const out = {};
    for (const k of Object.keys(DEFAULTS)) out[k] = sanitize(k, obj && k in obj ? obj[k] : DEFAULTS[k]);
    return out;
  }

  function load() {
    return new Promise(resolve => {
      try { chrome.storage.sync.get(DEFAULTS, v => resolve(sanitizeAll(v))); }
      catch (e) { resolve({ ...DEFAULTS }); }
    });
  }

  function save(partial) {
    return new Promise(resolve => {
      const clean = {};
      for (const [k, v] of Object.entries(partial || {})) if (k in DEFAULTS) clean[k] = sanitize(k, v);
      try { chrome.storage.sync.set(clean, () => resolve(clean)); } catch (e) { resolve(clean); }
    });
  }

  function reset() {
    return new Promise(resolve => { try { chrome.storage.sync.set({ ...DEFAULTS }, () => resolve({ ...DEFAULTS })); } catch (e) { resolve({ ...DEFAULTS }); } });
  }

  // Build settings controls into `container`.
  //   opts.filter(item) -> bool        which settings to show
  //   opts.t(key)                      translation function
  //   opts.onChange(key, value)        called with sanitized values
  //   opts.showAdvanced                include items flagged advanced
  //   opts.grouped                     render group headings
  function render(container, values, opts) {
    const doc = container.ownerDocument || document;
    const t = opts.t;
    const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    container.replaceChildren();
    for (const g of SCHEMA) {
      const items = g.items.filter(it => (opts.showAdvanced || !it.advanced) && (!opts.filter || opts.filter(it)));
      if (!items.length) continue;
      const section = el('div', 'set-group');
      if (opts.grouped) section.append(el('h3', 'set-group-title', t('group.' + g.group)));
      for (const it of items) {
        const row = el('div', 'set-row' + (it.advanced ? ' set-advanced' : ''));
        const label = el('label', 'set-label');
        const id = 'acdf-set-' + it.key;
        label.setAttribute('for', id);
        label.append(el('span', 'set-name', t('set.' + it.key)));
        const hint = t('set.' + it.key + '.hint');
        if (hint && hint !== 'set.' + it.key + '.hint') label.append(el('span', 'set-hint', hint));
        let input;
        if (it.type === 'bool') {
          input = el('input'); input.type = 'checkbox'; input.checked = !!values[it.key];
          input.addEventListener('change', () => opts.onChange(it.key, sanitize(it.key, input.checked)));
        } else if (it.type === 'select') {
          input = el('select');
          for (const o of it.options) {
            const op = el('option', null, t('opt.' + it.key + '.' + o)); op.value = o;
            if (values[it.key] === o) op.selected = true;
            input.append(op);
          }
          input.addEventListener('change', () => opts.onChange(it.key, sanitize(it.key, input.value)));
        } else {
          input = el('input');
          input.type = it.type === 'number' ? 'number' : 'text';
          if (it.type === 'number') { input.min = it.min; input.max = it.max; input.step = it.step || 1; }
          if (it.placeholder) input.placeholder = t('placeholder.' + it.placeholder);
          input.value = values[it.key] == null ? '' : String(values[it.key]);
          input.addEventListener('change', () => {
            const v = sanitize(it.key, input.value);
            input.value = v == null ? '' : String(v);
            opts.onChange(it.key, v);
          });
        }
        input.id = id;
        input.className = 'set-input set-' + it.type;
        row.append(label, input);
        section.append(row);
      }
      container.append(section);
    }
  }

  root.ACDF_SETTINGS = { SCHEMA, DEFAULTS, sanitize, sanitizeAll, load, save, reset, render };
})(typeof globalThis !== 'undefined' ? globalThis : this);
