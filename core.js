// core.js — pure helpers shared by the content script, the background worker and the tests.
// No DOM, no chrome.* APIs in here.
(function (root) {
  'use strict';

  // ---------- text ----------
  const STOP = new Set((
    'a an and or the of for to in on at by with from new hot sale free shipping ship pcs pc piece pieces ' +
    'lot set kit high quality best top professional pro original genuine 1pc 1pcs 2pcs diy tool tools ' +
    'universal portable mini replacement accessories accessory product products item items 2024 2025 2026 ' +
    'useful easy fast durable cheap wholesale aliexpress style type version upgraded upgrade'
  ).split(/\s+/));
  const COUNTRY_WORDS = new Set((
    'china mainland united states usa us america canada ca russian federation russia germany de ' +
    'spain es france fr kingdom uk britain poland italy brazil australia turkey korea japan czech republic ' +
    'belgium israel chile mexico saudi arabia uae emirates vietnam'
  ).split(/\s+/));

  function tokens(str) {
    if (!str) return [];
    return String(str)
      .toLowerCase()
      .replace(/<[^>]+>/g, ' ')
      .split(/[^a-z0-9À-ɏ]+/i)
      .filter(t => t && (t.length > 1 || /\d/.test(t)) && !STOP.has(t));
  }

  // Weighted Jaccard: tokens that mix letters and digits (model numbers like t12, ts100, 18650) count double.
  function titleSim(a, b) {
    const A = new Set(tokens(a)), B = new Set(tokens(b));
    if (!A.size || !B.size) return 0;
    const w = t => (/\d/.test(t) && /[a-z]/.test(t) ? 2 : 1);
    let inter = 0, uni = 0;
    for (const t of new Set([...A, ...B])) {
      const wt = w(t);
      uni += wt;
      if (A.has(t) && B.has(t)) inter += wt;
    }
    return uni ? inter / uni : 0;
  }

  function buildQuery(title, maxWords) {
    const seen = new Set(), out = [];
    for (const t of tokens(title)) {
      if (seen.has(t)) continue;
      seen.add(t);
      out.push(t);
      if (out.length >= (maxWords || 8)) break;
    }
    return out.join(' ');
  }

  // "C$6.73", "C$6.73|6|73", "CA $1,234.56", "1 234,56 €", "Shipping: C$6.38", "Free shipping"
  function parsePrice(str) {
    if (str == null) return null;
    if (typeof str === 'number') return isFinite(str) ? str : null;
    let s = String(str).replace(/<[^>]+>/g, ' ');
    if (s.includes('|')) s = s.split('|')[0];
    const m = s.match(/\d[\d\s.,  ]*/);
    if (!m) return null;
    let num = m[0].replace(/[\s  ]/g, '');
    const lastDot = num.lastIndexOf('.'), lastComma = num.lastIndexOf(',');
    if (lastDot >= 0 && lastComma >= 0) {
      if (lastComma > lastDot) num = num.replace(/\./g, '').replace(',', '.');
      else num = num.replace(/,/g, '');
    } else if (lastComma >= 0) {
      const decimals = num.length - lastComma - 1;
      num = decimals === 2 ? num.replace(',', '.') : num.replace(/,/g, '');
    }
    num = num.replace(/[.,]$/, '');
    const v = parseFloat(num);
    return isFinite(v) ? v : null;
  }

  // "1,000+ sold" -> 1000, "10K+ sold" -> 10000, "51 sold" -> 51, "" -> null
  function parseSold(str) {
    const m = String(str || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*([kKmM万])?/);
    if (!m) return null;
    const mult = { k: 1e3, K: 1e3, m: 1e6, M: 1e6, '万': 1e4 }[m[2]] || 1;
    return Math.round(parseFloat(m[1]) * mult);
  }

  // "97.8%" -> 97.8, "4.9" -> 4.9
  function parseNum(str) {
    const m = String(str == null ? '' : str).replace(',', '.').match(/\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  }

  // ---------- images ----------
  // Normalise an AliExpress image URL to a small thumbnail we can hash quickly.
  function thumbUrl(url, size) {
    if (!url) return null;
    let u = String(url).trim();
    if (u.startsWith('//')) u = 'https:' + u;
    const m = u.match(/^(https?:\/\/[^?#]+?\.(?:jpe?g|png|webp|avif))(?:_[^/?#]*)?(?:[?#].*)?$/i);
    if (!m) return u;
    const px = size || 120;
    return m[1] + '_' + px + 'x' + px + '.jpg';
  }

  // Difference hash (dHash) from a grayscale image (Float/Uint array, row-major, w*h).
  // Area-averages down to 9x8, then compares horizontal neighbours -> 64-bit hash as 16 hex chars.
  function dhashFromGray(gray, w, h) {
    const cols = 9, rows = 8, cells = new Float64Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      const y0 = Math.floor(r * h / rows), y1 = Math.max(y0 + 1, Math.floor((r + 1) * h / rows));
      for (let c = 0; c < cols; c++) {
        const x0 = Math.floor(c * w / cols), x1 = Math.max(x0 + 1, Math.floor((c + 1) * w / cols));
        let sum = 0, n = 0;
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { sum += gray[y * w + x]; n++; }
        cells[r * cols + c] = sum / n;
      }
    }
    let hex = '';
    for (let r = 0; r < rows; r++) {
      let byte = 0;
      for (let c = 0; c < 8; c++) {
        byte = (byte << 1) | (cells[r * cols + c] > cells[r * cols + c + 1] ? 1 : 0);
      }
      hex += byte.toString(16).padStart(2, '0');
    }
    return hex;
  }

  function hamming(a, b) {
    if (!a || !b || a.length !== b.length) return null;
    let d = 0;
    for (let i = 0; i < a.length; i += 2) {
      let x = parseInt(a.substr(i, 2), 16) ^ parseInt(b.substr(i, 2), 16);
      while (x) { d += x & 1; x >>= 1; }
    }
    return d;
  }

  // Smallest distance between any hash in A and any hash in B (null if nothing comparable).
  function minDistance(hashesA, hashesB) {
    let best = null;
    for (const a of hashesA || []) for (const b of hashesB || []) {
      const d = hamming(a, b);
      if (d != null && (best == null || d < best)) best = d;
    }
    return best;
  }

  // ---------- search results ----------
  function shipFromOfSearchItem(it) {
    try { return JSON.parse(decodeURIComponent(it.trace.pdpParams.pdp_cdi)).shipFrom || null; } catch (e) { return null; }
  }

  function normalizeSearchItem(it, source) {
    if (!it || !it.productId) return null;
    const sp = (it.sellingPoints || []).map(s => s.sellingPointTagId || '');
    const spText = (it.sellingPoints || []).map(s => (s.materials || []).filter(m => m.type === 'TEXT').map(m => String(m.value)).join(' ')).join(' ');
    const imgs = [];
    if (it.image && it.image.imgUrl) imgs.push(it.image.imgUrl);
    for (const im of it.images || []) if (im && im.imgUrl && !imgs.includes(im.imgUrl)) imgs.push(im.imgUrl);
    return {
      id: String(it.productId),
      title: (it.title && (it.title.displayTitle || it.title.seoTitle)) || '',
      price: it.prices && it.prices.salePrice ? parsePrice(it.prices.salePrice.minPrice) : null,
      img: imgs[0] ? (imgs[0].startsWith('//') ? 'https:' + imgs[0] : imgs[0]) : null,
      imgs: imgs.slice(0, 3),
      sold: (it.trade && it.trade.tradeDesc) || '',
      rating: it.evaluation && it.evaluation.starRating ? Number(it.evaluation.starRating) : null,
      choice: sp.includes('choice_atm'),
      welcome: sp.some(id => /welcome_?deal|new_?user/i.test(id)) || /new shoppers?/i.test(spText),
      freeShipTag: /free shipping/i.test(spText),
      shipFromHint: shipFromOfSearchItem(it),
      sources: [source]
    };
  }

  // Search pages embed their data as: window._dida_config_._init_data_= { data: {...json...} }
  function parseSearchHtml(html) {
    if (!html || typeof html !== 'string') return { captcha: false, items: [], error: 'empty page' };
    const start = html.indexOf('init-data-start--*/');
    if (start < 0) {
      const captcha = /punish|x5secdata|_____tmd_____|captcha|slide to verify/i.test(html);
      return { captcha, items: [], error: captcha ? 'verification required' : 'search data not found' };
    }
    const endMarker = html.indexOf('/*!-->init-data-end', start);
    let chunk = html.slice(start + 'init-data-start--*/'.length, endMarker < 0 ? html.indexOf('</script>', start) : endMarker);
    const a = chunk.indexOf('{ data:');
    if (a < 0) return { captcha: false, items: [], error: 'unexpected search format' };
    chunk = chunk.slice(a + '{ data:'.length).trim().replace(/\}\s*;?\s*$/, '');
    const data = JSON.parse(chunk);
    const fields = data && data.data && data.data.root && data.data.root.fields;
    const list = (fields && fields.mods && fields.mods.itemList && fields.mods.itemList.content) || [];
    const pageInfo = (fields && fields.pageInfo) || {};
    return { captcha: false, items: list, resultType: pageInfo.searchResultType || '', total: pageInfo.totalResults || 0 };
  }

  // ---------- cart ----------
  const stripTags = v => String(v == null ? '' : v).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  // Cart groups ("Shipped by AliExpress", "Bundle deals", stores…) list their cart lines and
  // AliExpress' own promotion text for the group ("Add 2 for C$5.00 off", free-shipping progress).
  function parseCartGroups(renderData) {
    const comps = (renderData && renderData.data) || {};
    const groups = {};
    for (const [key, comp] of Object.entries(comps)) {
      if (!comp || !/group_title_component/.test((comp.compName || '') + ' ' + key) || !comp.fields) continue;
      const f = comp.fields;
      const id = String(f.id || f.parentId || key.replace(/^.*?_(group_|global)/, '$1'));
      const promo = ((f.groupPromotion && f.groupPromotion.promotionTexts) || []).map(x => stripTags(x && x.text)).filter(Boolean);
      const g = { id, title: stripTags(f.title), promo, kind: /choice/i.test(id) ? 'choice' : /_nn$|bundle/i.test(id) ? 'bundle' : 'other' };
      for (const line of f.cartLineIds || []) groups[String(line)] = g;
    }
    return groups;
  }

  function parseCart(renderData) {
    const comps = (renderData && renderData.data) || {};
    const items = [];
    const groups = parseCartGroups(renderData);
    let hasMore = false;
    for (const [key, comp] of Object.entries(comps)) {
      if (/pagination/i.test(key) && comp && comp.hasMore) hasMore = true;
      if (!comp || !/^app_cart_product_component/.test(comp.compName || '') || !comp.fields || !comp.fields.itemView) continue;
      const f = comp.fields, iv = f.itemView, lv = f.logisticsView || {};
      const show = (f.priceViews || []).find(p => p.priceType === 'showPrice') || (f.priceViews || [])[0] || {};
      const free = !!lv.freeShipping || /free shipping/i.test(lv.freightCost || '') ;
      const shipFee = free ? 0 : parsePrice(lv.freightCost || lv.freightDisplayText);
      items.push({
        cartId: String(iv.cartId),
        itemId: String(iv.itemId),
        skuId: iv.skuId ? String(iv.skuId) : '',
        title: iv.title || '',
        image: iv.imageUrl || (iv.sku && iv.sku.pictureUrl) || '',
        skuInfo: (iv.sku && iv.sku.skuInfo) || '',
        url: iv.detailUrl || ('https://www.aliexpress.com/item/' + iv.itemId + '.html'),
        valid: iv.valid !== false && (iv.status || 'VALID') === 'VALID',
        selected: !!(f.checkbox && f.checkbox.selected),
        unitPrice: show.value != null ? Number(show.value) : parsePrice(show.formattedAmount),
        priceLabel: show.formattedAmount || '',
        qty: (f.quantityView && Number(f.quantityView.current)) || 1,
        shipFee,
        shipKnown: shipFee != null,
        deliveryDays: lv.deliveryDays != null ? Number(lv.deliveryDays) : null,
        deliveryText: String(lv.deliveryText || '').replace(/<[^>]+>/g, '').trim(),
        store: (f.shopView && f.shopView.name) || '',
        group: groups[String(iv.cartId)] || null
      });
    }
    return { items, hasMore, groups };
  }

  // ---------- product detail (pdp.pc.query) ----------
  const SHIPS_FROM_PROP = 200007763;

  function skuIndex(result) {
    const sku = (result && result.SKU) || {};
    const props = sku.skuProperties || [];
    const valueNames = {}; // "propId:valId" -> display name
    const shipFromProps = new Set();
    for (const p of props) {
      const isShip = p.skuPropertyId === SHIPS_FROM_PROP || /ships?\s*from/i.test(p.skuPropertyName || '');
      if (isShip) shipFromProps.add(String(p.skuPropertyId));
      for (const v of p.skuPropertyValues || []) {
        const vid = v.propertyValueIdLong != null ? v.propertyValueIdLong : v.propertyValueId;
        valueNames[p.skuPropertyId + ':' + vid] = {
          name: v.propertyValueDisplayName || v.propertyValueName || '',
          country: v.skuPropertySendGoodsCountryCode || null
        };
      }
    }
    const paths = (sku.skuPaths || []).map(pth => {
      const parts = String(pth.skuAttr || pth.path || '').split(';').filter(Boolean);
      let shipFrom = null;
      const names = [];
      for (const part of parts) {
        const [idPart, custom] = part.split('#');
        const [propId, valId] = idPart.split(':');
        const meta = valueNames[propId + ':' + valId] || {};
        if (shipFromProps.has(propId)) { shipFrom = meta.country || (custom || meta.name || null); continue; }
        names.push(custom || meta.name || '');
      }
      return {
        skuIdStr: String(pth.skuIdStr || pth.skuId),
        salable: pth.salable !== false && (pth.skuStock == null || pth.skuStock > 0),
        stock: pth.skuStock,
        name: names.filter(Boolean).join(' / '),
        shipFrom
      };
    });
    return { paths, selected: sku.selectedSkuIdStr ? String(sku.selectedSkuIdStr) : null, hasShipFromProp: shipFromProps.size > 0 };
  }

  function variantTokens(str) {
    const cleaned = String(str || '')
      .replace(/ships?\s*from\s*:?\s*[^,;/]+/ig, ' ')     // warehouse is compared separately
      .replace(/(^|[,;])\s*[^,;:]{1,40}:\s*/g, '$1 ');   // "Color: Black, Size: XL" -> "Black, XL"
    return tokens(cleaned).filter(t => !COUNTRY_WORDS.has(t));
  }

  // Pick the candidate variant(s) that best match the cart variant text.
  function matchVariant(cartSkuInfo, paths) {
    const salable = paths.filter(p => p.salable);
    const pool = salable.length ? salable : paths;
    const C = new Set(variantTokens(cartSkuInfo));
    const distinctNames = new Set(pool.map(p => p.name));
    if (!C.size || distinctNames.size <= 1) {
      return { paths: pool, confidence: distinctNames.size <= 1 ? 'single' : 'unknown', coverage: null };
    }
    let bestJ = -1, best = [];
    let bestCov = 0;
    for (const p of pool) {
      const P = new Set(variantTokens(p.name));
      let inter = 0;
      for (const t of C) if (P.has(t)) inter++;
      const union = new Set([...C, ...P]).size || 1;
      const j = inter / union;
      if (j > bestJ + 1e-9) { bestJ = j; best = [p]; bestCov = inter / C.size; }
      else if (Math.abs(j - bestJ) <= 1e-9) best.push(p);
    }
    let confidence = 'unclear';
    if (bestCov >= 0.999 && bestJ >= 0.5) confidence = 'exact';
    else if (bestCov >= 0.5) confidence = 'partial';
    return { paths: best, confidence, coverage: bestCov };
  }

  function skuPrice(result, skuIdStr) {
    const price = (result && result.PRICE) || {};
    const map = price.skuIdStrPriceInfoMap || price.skuPriceInfoMap || {};
    const info = map[skuIdStr] || (String(skuIdStr) === String(result && result.SKU && result.SKU.selectedSkuIdStr) ? price.targetSkuPriceInfo : null);
    if (!info) return null;
    if (info.salePriceLocal) return parsePrice(info.salePriceLocal);
    if (info.salePriceString) return parsePrice(info.salePriceString);
    if (info.salePrice && info.salePrice.value != null) return Number(info.salePrice.value);
    return null;
  }

  function readShipping(result) {
    const sh = (result && result.SHIPPING) || {};
    const list = sh.deliveryLayoutInfo || sh.originalLayoutResultList || [];
    if (!list.length) return { known: false };
    const chosen = list.find(x => x.bizData && x.bizData.deliveryOptionCode === sh.selectedDeliveryOptionCode) || list[0];
    const b = chosen.bizData || {};
    if (b.unreachable || (b.displayAmount == null && !b.deliveryOptionCode && b.shipFrom)) {
      return { known: true, unreachable: true, from: b.shipFrom || null, fromCode: b.shipFromCode || null };
    }
    let fee = null;
    if (typeof b.displayAmount === 'number') fee = b.displayAmount;
    else if (b.displayAmount != null) fee = parsePrice(b.displayAmount);
    if (String(b.shippingFee).toLowerCase() === 'free') fee = 0;
    return {
      known: fee != null,
      unreachable: false,
      fee,
      from: b.shipFrom || null,
      fromCode: b.shipFromCode || null,
      minDays: b.deliveryDayMin != null ? Number(b.deliveryDayMin) : null,
      maxDays: b.deliveryDayMax != null ? Number(b.deliveryDayMax) : null,
      carrier: b.deliveryProviderName || b.deliveryOptionCode || ''
    };
  }

  function readStore(result) {
    const shop = (result && result.SHOP_CARD_PC) || {};
    const info = {};
    for (const b of shop.benefitInfoList || []) {
      if (/positive/i.test(b.title || '')) info.positive = b.value;
      if (/store rating/i.test(b.title || '')) info.storeRating = b.value;
    }
    info.name = shop.storeName || '';
    const rating = (result && result.PC_RATING) || {};
    info.itemRating = rating.rating || null;
    info.reviews = rating.totalValidNum != null ? rating.totalValidNum : null;
    info.sold = rating.otherText || '';
    return info;
  }

  function readImages(result) {
    const h = (result && result.HEADER_IMAGE_PC) || {};
    return (h.imagePathList || []).slice(0, 3);
  }

  // pdp_npi blob AliExpress uses to pre-select a SKU on the product page.
  function npiForSku(skuIdStr, currency, shipTo) {
    return '6@dis!' + currency + '!1!1!!!1!1!@0!' + skuIdStr + '!sea!' + shipTo + '!0!ABX!1!0!';
  }

  // ---------- price history (pure helpers; storage lives in store.js) ----------
  // point: { t: ms, p: price, s: shipping|null, c: currency, to: shipTo, o: crossed "original" price|null }
  const HOUR = 3600e3;
  function appendPoint(points, pt, maxPoints) {
    const list = Array.isArray(points) ? points.slice() : [];
    const last = list[list.length - 1];
    if (last && last.c === pt.c && last.to === pt.to && last.p === pt.p && last.s === pt.s && pt.t - last.t < 6 * HOUR) return list; // nothing new
    list.push(pt);
    const cap = maxPoints || 150;
    return list.length > cap ? list.slice(list.length - cap) : list;
  }
  const ptTotal = pt => (pt.s == null ? null : pt.p + pt.s);

  // Summary of a history for the current currency/ship-to; `cur` is the price being shown now.
  function summarizeHistory(points, cur) {
    const pts = (points || []).filter(p => !cur || (p.c === cur.c && p.to === cur.to));
    if (!pts.length) return { count: 0 };
    let low = pts[0], high = pts[0];
    for (const p of pts) { if (p.p < low.p) low = p; if (p.p > high.p) high = p; }
    const span = pts[pts.length - 1].t - pts[0].t;
    const out = { count: pts.length, low, high, first: pts[0], last: pts[pts.length - 1], spanDays: span / (24 * HOUR) };
    // fake-sale signal: the crossed-out "original" price was never the actual price we saw
    const claimed = cur && cur.o ? cur.o : out.last.o;
    if (claimed && pts.length >= 3 && out.spanDays >= 7 && high.p < claimed * 0.9) out.inflatedOriginal = claimed;
    if (cur && low.p < cur.p - 0.005) out.wasCheaper = low;
    return out;
  }

  // ---------- "true price" of a listing (bait-price detection) ----------
  function variantPriceSummary(result, baitRatio) {
    const idx = skuIndex(result);
    const rows = idx.paths.filter(p => p.salable).map(p => ({ ...p, price: skuPrice(result, p.skuIdStr) })).filter(p => p.price != null);
    if (!rows.length) return null;
    rows.sort((a, b) => a.price - b.price);
    const prices = rows.map(r => r.price);
    const mid = Math.floor(prices.length / 2);
    const median = prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
    const ratio = baitRatio || 0.5;
    const bait = rows.length >= 3 && prices[0] < median * ratio;
    return { min: prices[0], max: prices[prices.length - 1], median, count: rows.length, cheapest: rows[0], bait };
  }

  // ---------- store reliability (transparent rules, not a black-box score) ----------
  function storeCheck(result) {
    const shop = (result && result.SHOP_CARD_PC) || {};
    const seller = shop.sellerInfo || {};
    const store = readStore(result);
    const checks = [];
    const years = seller.openedYear != null ? Number(seller.openedYear) : null;
    if (years != null) checks.push({ key: 'years', value: years, level: years >= 3 ? 'good' : years >= 1 ? 'ok' : 'bad' });
    const pos = parseNum(store.positive);
    if (pos != null) checks.push({ key: 'positive', value: pos, level: pos >= 95 ? 'good' : pos >= 90 ? 'ok' : 'bad' });
    const sr = parseNum(store.storeRating);
    if (sr != null) checks.push({ key: 'storeRating', value: sr, level: sr >= 4.7 ? 'good' : sr >= 4.4 ? 'ok' : 'bad' });
    const ir = parseNum(store.itemRating), rev = store.reviews;
    if (ir != null) checks.push({ key: 'itemRating', value: ir, reviews: rev, level: ir >= 4.6 && rev >= 20 ? 'good' : ir >= 4.2 ? 'ok' : 'bad' });
    if (seller.topRatedSeller) checks.push({ key: 'topRated', level: 'good' });
    const bad = checks.filter(c => c.level === 'bad').length, good = checks.filter(c => c.level === 'good').length;
    const verdict = !checks.length ? 'unknown' : bad ? 'careful' : good >= Math.ceil(checks.length * 0.6) ? 'solid' : 'mixed';
    return { verdict, checks, name: store.name || shop.storeName || '' };
  }

  function originalPrice(result, skuIdStr) {
    const price = (result && result.PRICE) || {};
    const map = price.skuIdStrPriceInfoMap || price.skuPriceInfoMap || {};
    const info = map[skuIdStr] || price.targetSkuPriceInfo || {};
    return info.originalPrice && info.originalPrice.value != null ? Number(info.originalPrice.value) : null;
  }

  // "C$" from "C$6.73" — taken from the price strings AliExpress formats for your currency
  function currencySymbol(result) {
    const price = (result && result.PRICE) || {};
    const map = price.skuIdStrPriceInfoMap || price.skuPriceInfoMap || {};
    const cands = [price.targetSkuPriceInfo, ...Object.values(map)].filter(Boolean);
    for (const c of cands) {
      const s = String(c.salePriceString || c.salePriceLocal || '').split('|')[0];
      const pre = s.match(/^\s*([^\d.,]*[^\d\s.,])\s*\d/);   // "C$6.73", "US $12.00", "€ 5,00"
      if (pre) return pre[1];
      const post = s.match(/\d[\d\s.,]*?\s*([^\d\s.,]+)\s*$/); // "5,00 €"
      if (post) return post[1];
    }
    return null;
  }


  // ---------- offers on a listing: coupons, bulk prices, sale end, delivery guarantee ----------
  // Coupon texts look like "C$2.00 off on C$15.00", "US $3 off orders over US $29", "5% off on C$20",
  // "2,00 C$ de réduction dès 15,00 C$". The text is always shown as AliExpress wrote it; amounts are
  // only used when both can be read.
  function parseCouponText(text) {
    const s = stripTags(text);
    const nums = s.match(/\d[\d\s.,]*\d|\d/g) || [];
    if (nums.length < 2 || !/\boff\b|réduction|rabais|remise|-\s*\d/i.test(s)) return {};
    const first = s.indexOf(nums[0]) + nums[0].length;
    const pct = /^\s*%/.test(s.slice(first));
    const a = parsePrice(nums[0]), b = parsePrice(nums[1]);
    if (a == null || b == null || b <= 0) return {};
    return pct ? { pct: a, min: b } : { off: a, min: b };
  }

  function readOffers(result, skuIdStr) {
    const out = { coupons: [], bulk: [], saleEnds: null, guarantee: null };
    if (!result) return out;
    const sku = String(skuIdStr || (result.SKU && result.SKU.selectedSkuIdStr) || '');
    const selected = String(result.SKU && result.SKU.selectedSkuIdStr || '');
    const cb = result.COUPON_BLOCK_PC;
    if (cb && !cb.hideCouponBlock) {
      const seen = new Set();
      for (const v of cb.upperCouponBlockViewList || []) {
        const text = stripTags(v && v.text);
        if (!text || seen.has(text)) continue;
        seen.add(text);
        out.coupons.push(Object.assign({ text }, parseCouponText(text)));
      }
    }
    const lp = result.LADDER_PRICE;
    if (lp) {
      const list = ((lp.ladderPriceViewMap || {})[sku]) || (sku === selected ? lp.selectedSkuLadderPriceViewList : null) || [];
      for (const b of list) {
        const qty = Number(b && b.bulkQuantity);
        const price = parsePrice(b && (b.formattedBulkPrice || b.bulkPrice));
        if (qty > 1 && price != null) out.bulk.push({ qty, price, label: stripTags(b.bulkQuantityInfo) });
      }
      out.bulk.sort((x, y) => x.qty - y.qty);
    }
    const pb = result.PRICE_BANNER;
    if (pb) {
      const b = ((pb.skuBannerMap || {})[sku]) || (sku === selected ? pb.targetSkuBanner : null);
      const tm = b && b.endTimer;
      const end = tm && Number(tm.endTime);
      if (end && String(tm.showCountdown) !== 'false') out.saleEnds = end;
    }
    const dg = result.DELIVERY_GUARANTEE_SERVICE;
    if (dg && !dg.hideDeliveryGuaranteeService) {
      const items = (dg.subContents || []).map(x => stripTags(x && x.content)).filter(Boolean);
      const title = stripTags(dg.title || dg.shortTitle);
      if (title || items.length) out.guarantee = { title, items };
    }
    return out;
  }

  // Where a total stands against a coupon's minimum spend.
  function couponProgress(coupon, total) {
    if (!coupon || coupon.min == null || total == null) return null;
    const off = coupon.off != null ? coupon.off : coupon.pct != null ? total * coupon.pct / 100 : null;
    if (total + 1e-9 >= coupon.min) return { qualifies: true, after: off != null ? Math.max(0, total - off) : null };
    return { qualifies: false, short: coupon.min - total };
  }

  // ---------- reviews (feedback.aliexpress.com/pc/searchEvaluation.do) ----------
  const starsOf = ev => { const v = Number(ev); return isFinite(v) && v > 0 ? Math.max(1, Math.min(5, Math.round(v / 20))) : null; };
  const absUrl = u => (u && String(u).startsWith('//') ? 'https:' + u : u || '');

  function normalizeReview(r) {
    if (!r) return null;
    const imgs = (r.images || []).map(absUrl).filter(Boolean);
    const thumbs = (r.thumbnails && r.thumbnails.length ? r.thumbnails : r.images || []).map(absUrl).filter(Boolean);
    const d = Date.parse(r.evalDate);
    return {
      id: String(r.evaluationIdStr || r.evaluationId || ''),
      stars: starsOf(r.buyerEval),
      date: isFinite(d) ? d : null,
      dateText: r.evalDate || '',
      text: stripTags(r.buyerTranslationFeedback || r.buyerFeedback),
      country: String(r.buyerCountry || '').toUpperCase(),
      sku: stripTags(r.skuInfo),
      images: imgs.slice(0, 6), thumbs: thumbs.slice(0, 6),
      helpful: Number(r.upVoteCount) || 0
    };
  }

  // main / local / photos = the endpoint's `data` for filter=all, filter=local and filter=image (any may be null)
  function reviewInsights(main, local, photos, opts) {
    const o = opts || {};
    const stat = (main && main.productEvaluationStatistic) || {};
    const counts = {};
    for (const f of ((main && main.filterInfo && main.filterInfo.filterStatistic) || [])) counts[f.filterCode] = Number(f.filterCount) || 0;
    const total = main && main.totalNum != null ? Number(main.totalNum) : (counts.all != null ? counts.all : 0);
    const list = ((main && main.evaViewList) || []).map(normalizeReview).filter(Boolean);
    const localList = ((local && local.evaViewList) || []).map(normalizeReview).filter(Boolean);
    const photoList = ((photos && photos.evaViewList) || []).map(normalizeReview).filter(Boolean);
    const dist = [5, 4, 3, 2, 1].map(st => {
      const word = ['', 'one', 'two', 'three', 'four', 'five'][st];
      return { stars: st, n: Number(stat[word + 'StarNum']) || 0, rate: Number(stat[word + 'StarRate']) || 0 };
    });
    const mentions = ((main && main.impressionDTOList) || []).filter(x => x && x.content)
      .map(x => ({ text: stripTags(x.content), n: Number(x.num) || 0, positive: Number(x.emotion) !== -1 }))
      .sort((a, b) => b.n - a.n).slice(0, 6);
    for (const l of ((main && main.reviewStructuredLabelDTOList) || []).slice(0, 3)) {
      const text = stripTags(l && l.translateContent);
      if (text) mentions.push({ text, n: Number(l.count) || 0, positive: true, label: true });
    }
    const seen = new Set(), photoUrls = [];
    for (const r of [...photoList, ...list, ...localList]) {
      r.images.forEach((full, i) => { if (!seen.has(full) && photoUrls.length < 12) { seen.add(full); photoUrls.push({ full, thumb: r.thumbs[i] || full, stars: r.stars }); } });
    }
    const byId = new Map();
    for (const r of [...list, ...localList]) if (!byId.has(r.id || r.text + r.date)) byId.set(r.id || r.text + r.date, r);
    const low = [...byId.values()].filter(r => r.stars != null && r.stars <= 3).sort((a, b) => (b.date || 0) - (a.date || 0)).slice(0, 3);
    // reviews of the variant you picked (among the ones sampled)
    let variant = null;
    const vt = variantTokens(o.variantName || '');
    if (vt.length) {
      const mine = list.filter(r => { const rt = new Set(variantTokens(r.sku)); return vt.every(x => rt.has(x)); });
      if (mine.length) variant = { n: mine.length, avg: mine.reduce((s, r) => s + (r.stars || 0), 0) / mine.length };
    }
    // warning signs in the sampled reviews (transparent heuristics, never a verdict)
    const warnings = [];
    const sampled = list.length;
    if (total > 0 && total < 10) warnings.push({ code: 'few', n: total });
    if (sampled >= 10) {
      const empty = list.filter(r => r.text.replace(/[^\p{L}\p{N}]/gu, '').length < 4).length;
      if (empty / sampled >= 0.6) warnings.push({ code: 'noText', pct: Math.round(100 * empty / sampled) });
      const texts = new Map();
      for (const r of list) { const k = r.text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); if (k.length >= 12) texts.set(k, (texts.get(k) || 0) + 1); }
      const dup = [...texts.values()].reduce((s, n) => s + (n > 1 ? n - 1 : 0), 0);
      if (dup >= 3 || dup / sampled >= 0.2) warnings.push({ code: 'dupes', n: dup });
      const days = new Map();
      for (const r of list) if (r.date) { const k = new Date(r.date).toISOString().slice(0, 10); days.set(k, (days.get(k) || 0) + 1); }
      let top = null; for (const [d, n] of days) if (!top || n > top.n) top = { d, n };
      if (top && top.n / sampled >= 0.4) warnings.push({ code: 'burst', n: top.n, date: Date.parse(top.d) });
    }
    return {
      total, avg: stat.evarageStar != null ? Number(stat.evarageStar) : null,
      positiveRate: stat.positiveRate != null ? Number(stat.positiveRate) : null,
      dist, mentions,
      localCount: counts.local != null ? counts.local : localList.length,
      local: localList.filter(r => r.text).slice(0, 3),
      photoCount: counts.image != null ? counts.image : photoUrls.length,
      photos: photoUrls,
      low, variant, sampled, warnings
    };
  }

  function fmtMoney(v, sym) {
    if (v == null || !isFinite(v)) return '?';
    return (sym || '$') + v.toFixed(2);
  }

  root.ACDF = {
    tokens, titleSim, buildQuery, parsePrice, parseSold, parseNum, thumbUrl, dhashFromGray, hamming, minDistance,
    normalizeSearchItem, parseSearchHtml, parseCart, skuIndex, matchVariant, variantTokens,
    skuPrice, readShipping, readStore, readImages, npiForSku, fmtMoney, SHIPS_FROM_PROP,
    appendPoint, ptTotal, summarizeHistory, variantPriceSummary, storeCheck, originalPrice, currencySymbol,
    stripTags, parseCartGroups, parseCouponText, readOffers, couponProgress, normalizeReview, reviewInsights
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
