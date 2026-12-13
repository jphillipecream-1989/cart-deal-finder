// engine.js — the "is there a cheaper copy of this item, after shipping?" search.
// Shared by the cart panel and the product-page helper.
(function (root) {
  'use strict';
  const C = root.ACDF, API = root.ACDF_API, STORE = root.ACDF_STORE;
  const codeAlias = c => { const u = String(c || '').toUpperCase(); return u === 'GB' ? 'UK' : u; };
  const isCaptcha = e => e instanceof API.CaptchaError;

  function shipFromCodes(settings) {
    return [...new Set(String(settings.shipFromSearch || '').split(/[\s,;]+/).map(codeAlias).filter(c => /^[A-Z]{2}$/.test(c)))];
  }

  function remember(env, id, sku, price, ship, meta, orig) {
    if (!env.settings.recordHistory || !STORE || price == null) return;
    STORE.record(id, sku, { t: Date.now(), p: price, s: ship == null ? null : ship, c: env.ctx.currency, to: env.ctx.shipTo, o: orig || null },
      Object.assign({ sym: env.ctx.sym }, meta), env.settings.historyMaxPoints).catch(() => {});
  }

  // Price the matching variant of a candidate listing, including shipping to you. A listing can stock
  // the same variant in several warehouses with different prices and shipping, so the cheapest SKU per
  // warehouse is checked and the lowest total wins.
  async function verifyCandidate(env, item, cand) {
    const { ctx, settings } = env;
    const r0 = await API.pdp(ctx, cand.id);
    const idx = C.skuIndex(r0);
    const mv = C.matchVariant(item.skuInfo, idx.paths);
    const store = C.readStore(r0);
    const offers = C.readOffers(r0);
    const priced = mv.paths.map(p => ({ ...p, price: C.skuPrice(r0, p.skuIdStr) })).filter(p => p.price != null);
    if (!priced.length) return { options: [], store, offers, confidence: mv.confidence };

    const perWarehouse = new Map();
    for (const p of [...priced].sort((a, b) => a.price - b.price)) {
      const key = p.shipFrom || 'default';
      if (!perWarehouse.has(key)) perWarehouse.set(key, p);
    }
    const picks = [...perWarehouse.values()].slice(0, Number(settings.warehousesPerListing) || 3);

    const options = [];
    for (const p of picks) {
      env.checkStop();
      const res = (p.skuIdStr === idx.selected) ? r0 : await API.pdp(ctx, cand.id, p.skuIdStr);
      const selectedOk = String(res.SKU && res.SKU.selectedSkuIdStr) === p.skuIdStr;
      const ship = C.readShipping(res);
      const price = C.skuPrice(res, p.skuIdStr) ?? p.price;
      const feeKnown = ship.known && !ship.unreachable && selectedOk;
      const fee = feeKnown ? ship.fee : null;
      if (feeKnown) remember(env, cand.id, p.skuIdStr, price, fee, { title: cand.title, img: cand.img, variant: p.name }, C.originalPrice(res, p.skuIdStr));
      options.push({
        skuIdStr: p.skuIdStr, variant: p.name, price, fee, feeKnown,
        unreachable: !!ship.unreachable,
        total: price * item.qty + (fee || 0),
        from: ship.from || p.shipFrom || '',
        fromCode: codeAlias(p.shipFrom || ship.fromCode || ''),
        minDays: ship.minDays, maxDays: ship.maxDays, carrier: ship.carrier || '',
        confidence: mv.confidence
      });
    }
    return { options, store, offers, confidence: mv.confidence };
  }

  // User filters applied to a priced option. Returns true if it should be hidden.
  function filteredOut(settings, o, store, saving, origTotal) {
    const s = settings;
    if (s.requireExactVariant && !['exact', 'single'].includes(o.confidence)) return true;
    if (s.minStoreRating > 0) { const r = C.parseNum(store.storeRating); if (r == null || r < s.minStoreRating) return true; }
    if (s.minPositivePct > 0) { const p = C.parseNum(store.positive); if (p == null || p < s.minPositivePct) return true; }
    if (s.maxDeliveryDays > 0 && (o.maxDays == null || o.maxDays > s.maxDeliveryDays)) return true;
    if (s.minSavingPct > 0 && origTotal > 0 && (100 * saving / origTotal) < s.minSavingPct) return true;
    return false;
  }

  // item: { itemId, skuId, title, image, skuInfo, unitPrice, qty, shipFee (null = unknown), deliveryDays }
  // env:  { ctx, settings, t, onStep(text), checkStop(), hashImages(urls) -> Map, origRes? (pre-fetched detail) }
  async function scanItem(env, item) {
    const { ctx, settings: s, t } = env;
    const result = { item, deals: [], notes: [], considered: 0, matched: 0, checked: 0, rejected: 0, filtered: 0, orig: {} };
    const fromCodes = shipFromCodes(s);

    // 1. your current listing
    env.onStep(t('step.listing'));
    let origRes = env.origRes || null;
    if (!origRes) {
      try { origRes = await API.pdp(ctx, item.itemId, item.skuId); }
      catch (e) { if (isCaptcha(e)) throw e; result.notes.push(t('note.listingFail', { msg: e.message })); }
    }
    const oShip = origRes ? C.readShipping(origRes) : { known: false };
    const origImgs = [item.image, ...(origRes ? C.readImages(origRes) : [])].filter(Boolean).slice(0, 3);
    let shipFee = item.shipFee, shipSource = item.shipSource || 'cart';
    if (shipFee == null) {
      if (oShip.known && !oShip.unreachable) { shipFee = oShip.fee; shipSource = 'listing'; if (item.shipSource !== 'listing') result.notes.push(t('note.cartShip')); }
      else { shipFee = 0; shipSource = 'unknown'; result.notes.push(t('note.shipUnknown')); }
    }
    const total = (item.unitPrice || 0) * item.qty + shipFee;
    result.orig = {
      total, shipFee, shipSource, perUnit: total / item.qty,
      from: oShip.from || '', minDays: oShip.minDays ?? null, maxDays: item.deliveryDays ?? oShip.maxDays ?? null,
      store: origRes ? C.readStore(origRes) : {},
      offers: origRes ? C.readOffers(origRes, item.skuId) : null
    };
    // history is kept per unit: use the listing's 1-unit shipping quote (cart shipping covers the whole quantity)
    const unitShip = oShip.known && !oShip.unreachable ? oShip.fee : (item.qty === 1 && shipSource !== 'unknown' ? shipFee : null);
    if (item.unitPrice != null) remember(env, item.itemId, item.skuId, item.unitPrice, unitShip, { title: item.title, img: item.image, variant: item.skuInfo }, origRes ? C.originalPrice(origRes, item.skuId) : null);
    env.checkStop();

    // 2. candidates
    const cands = new Map();
    const add = (list, source) => {
      for (const raw of list || []) {
        const n = C.normalizeSearchItem(raw, source);
        if (!n || n.id === String(item.itemId)) continue;
        const ex = cands.get(n.id);
        if (ex) { if (!ex.sources.includes(source)) ex.sources.push(source); }
        else cands.set(n.id, n);
      }
    };
    if (s.photoSearch) {
      env.onStep(t('step.photo'));
      try { add(await API.imageSearch(ctx, { image: item.image, productId: item.itemId, skuId: item.skuId, pageSize: s.photoResults }), 'photo'); }
      catch (e) { if (isCaptcha(e)) throw e; result.notes.push(t('note.photoFail', { msg: e.message })); }
      env.checkStop();
    }
    const query = C.buildQuery(item.title, s.keywordWords);
    if (s.keywordSearch && query) {
      env.onStep(t('step.keyword'));
      try { add((await API.textSearch(ctx, query)).items, 'keyword'); }
      catch (e) { if (isCaptcha(e)) throw e; result.notes.push(t('note.keywordFail', { msg: e.message })); }
      env.checkStop();
    }
    for (const code of fromCodes) {
      if (!query) break;
      env.onStep(t('step.shipFrom', { code }));
      try {
        const r = await API.textSearch(ctx, query, code);
        if (r.resultType !== 'few_result') add(r.items, 'shipfrom-' + code);
      } catch (e) { if (isCaptcha(e)) throw e; result.notes.push(t('note.shipFromFail', { code, msg: e.message })); }
      env.checkStop();
    }
    result.considered = cands.size;

    // 3. a listing whose item price alone is already above what you pay per unit (incl. shipping) can't win
    let pool = [...cands.values()].filter(c => c.price != null && c.price < result.orig.perUnit - 0.01);
    if (s.excludeNewShopperPrices) pool = pool.filter(c => !c.welcome);
    if (s.minOrders > 0) pool = pool.filter(c => (C.parseSold(c.sold) || 0) >= s.minOrders);

    // 4. same product? compare photos (perceptual hash) + titles
    env.onStep(t('step.compare'));
    const thumb = u => C.thumbUrl(u, 120);
    const hashMap = await env.hashImages([...origImgs.map(thumb), ...pool.flatMap(c => c.imgs.slice(0, 2).map(thumb))]);
    const origHashes = origImgs.map(u => hashMap.get(thumb(u))).filter(Boolean);
    for (const c of pool) {
      c.titleSim = C.titleSim(item.title, c.title);
      c.dist = C.minDistance(origHashes, c.imgs.slice(0, 2).map(u => hashMap.get(thumb(u))).filter(Boolean));
      if (c.dist != null && c.dist <= s.samePhotoThreshold) c.match = 'same';
      else if ((c.dist != null && c.dist <= s.similarPhotoThreshold) || c.titleSim >= s.titleThreshold) c.match = 'very';
      else if (c.sources.includes('photo')) c.match = 'similar';
      else c.match = 'weak';
    }
    if (!origHashes.length && pool.length) result.notes.push(t('note.noHash'));
    const allowed = s.matchMode === 'strict' ? ['same'] : ['same', 'very', 'similar'];
    pool = pool.filter(c => allowed.includes(c.match));
    const prio = { same: 0, very: 1, similar: 2 };
    pool.sort((a, b) => (prio[a.match] - prio[b.match]) || (a.price - b.price));
    result.matched = pool.length;
    const top = pool.slice(0, Math.max(1, Number(s.deepCheck) || 4));

    // 5. verify each: exact variant price + shipping to you; must deliver to you and cost less in total
    for (let i = 0; i < top.length; i++) {
      env.checkStop();
      const cand = top[i];
      env.onStep(t('step.check', { i: i + 1, n: top.length, shipTo: ctx.shipTo }));
      try {
        const v = await verifyCandidate(env, item, cand);
        result.checked++;
        const usable = v.options.filter(o => !o.unreachable && o.feeKnown);
        if (!usable.length) { result.rejected++; continue; }
        const best = usable.reduce((m, o) => (o.total < m.total ? o : m));
        const saving = result.orig.total - best.total;
        if (saving < Math.max(0.01, Number(s.minSaving) || 0)) { result.rejected++; continue; }
        // "Balanced": a merely similar product only counts if your exact variant exists in it
        if (cand.match === 'similar' && s.matchMode === 'balanced') {
          const ok = best.confidence === 'exact' || (['single', 'unknown'].includes(best.confidence) && cand.titleSim >= 0.3);
          if (!ok) { result.rejected++; continue; }
        }
        if (filteredOut(s, best, v.store, saving, result.orig.total)) { result.filtered++; continue; }
        result.deals.push({ ...best, saving, cand, store: v.store, offers: v.offers });
      } catch (e) {
        if (isCaptcha(e) || e.stopped) throw e;
        result.notes.push(t('note.checkFail', { msg: e.message }));
      }
    }
    const sorters = {
      saving: (a, b) => b.saving - a.saving,
      total: (a, b) => a.total - b.total,
      delivery: (a, b) => ((a.maxDays ?? 999) - (b.maxDays ?? 999)) || (a.total - b.total)
    };
    result.deals.sort(sorters[s.sortBy] || sorters.saving);
    result.deals = result.deals.slice(0, Number(s.maxDealsPerItem) || 3);
    return result;
  }

  // Background-free image hashing: ask the extension's service worker.
  async function hashImages(urls) {
    const out = new Map();
    const list = [...new Set(urls.filter(Boolean))];
    if (!list.length) return out;
    try {
      const res = await chrome.runtime.sendMessage({ type: 'acdf-hash', urls: list });
      (res && res.hashes || []).forEach((h, i) => out.set(list[i], h || null));
    } catch (e) { /* hashing unavailable: matching falls back to titles + AliExpress photo search */ }
    return out;
  }

  root.ACDF_ENGINE = { scanItem, verifyCandidate, filteredOut, shipFromCodes, hashImages, codeAlias, isCaptcha, remember };
})(typeof globalThis !== 'undefined' ? globalThis : this);
