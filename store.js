// store.js — price history and watchlist, kept in chrome.storage.local (on this computer).
// The watchlist is also mirrored, in a compact form, to chrome.storage.sync so it follows the user's
// Chrome profile to other computers (setting "syncWatchlist", on by default). History never syncs.
(function (root) {
  'use strict';
  const C = root.ACDF;
  const HKEY = (id, sku) => 'hist:' + id + ':' + (sku || '');
  const local = () => chrome.storage.local;

  const get = keys => new Promise(r => { try { local().get(keys, v => r(v || {})); } catch (e) { r({}); } });
  const set = obj => new Promise(r => { try { local().set(obj, () => r()); } catch (e) { r(); } });
  const remove = keys => new Promise(r => { try { local().remove(keys, () => r()); } catch (e) { r(); } });

  // meta is stored next to the points so the dashboard can list items without extra lookups
  async function record(id, sku, point, meta, maxPoints) {
    if (!id || point == null || point.p == null || !isFinite(point.p)) return null;
    const key = HKEY(id, sku);
    const cur = (await get(key))[key] || { meta: {}, points: [] };
    const points = C.appendPoint(cur.points, point, maxPoints);
    const next = { meta: Object.assign({}, cur.meta, meta || {}, { id: String(id), sku: String(sku || '') }), points };
    await set({ [key]: next });
    return next;
  }

  async function history(id, sku) {
    const key = HKEY(id, sku);
    return (await get(key))[key] || { meta: {}, points: [] };
  }

  async function allHistory() {
    const all = await get(null);
    return Object.entries(all).filter(([k]) => k.startsWith('hist:')).map(([k, v]) => ({ key: k, ...v }));
  }

  async function deleteHistory(keys) { await remove(keys); }

  // ---- watchlist ----
  const WKEY = (id, sku) => id + ':' + (sku || '');
  async function watchlist() { return (await get('watch')).watch || {}; }
  async function saveWatchlist(w) { await set({ watch: w }); }
  async function watch(entry) {
    const w = await watchlist();
    const k = WKEY(entry.id, entry.sku);
    w[k] = Object.assign({ added: Date.now(), lowest: entry.lastTotal, startTotal: entry.lastTotal }, w[k] || {}, entry, { modified: Date.now() });
    await saveWatchlist(w);
    await pushWatch(w[k]);
    return w[k];
  }
  async function unwatch(id, sku) {
    const w = await watchlist(); delete w[WKEY(id, sku)]; await saveWatchlist(w);
    await dropWatch(id, sku);
  }
  async function setTarget(id, sku, target) {
    const w = await watchlist(); const k = WKEY(id, sku);
    if (!w[k]) return;
    w[k].target = target; w[k].modified = Date.now(); delete w[k].alertedTotal;
    await saveWatchlist(w);
    await pushWatch(w[k]);
  }
  async function isWatched(id, sku) { return !!(await watchlist())[WKEY(id, sku)]; }

  // ---- watchlist sync (chrome.storage.sync: ~100 KB, 8 KB per key, so one small key per item) ----
  // Removals are recorded explicitly ("wdel": key -> time) so an empty or reset sync area never
  // deletes anything here: an item only disappears when another computer actually removed it.
  const SYNC_PREFIX = 'w:';
  const SYNC_MAX = 200;
  const DEL_MAX = 150;
  const syncArea = () => chrome.storage.sync;
  const sget = keys => new Promise(r => { try { syncArea().get(keys, v => r(v || {})); } catch (e) { r({}); } });
  const sset = obj => new Promise(r => { try { syncArea().set(obj, () => { r(!(chrome.runtime && chrome.runtime.lastError)); }); } catch (e) { r(false); } });
  const sremove = keys => new Promise(r => { try { syncArea().remove(keys, () => r()); } catch (e) { r(); } });
  async function syncEnabled() { try { return (await sget('syncWatchlist')).syncWatchlist !== false; } catch (e) { return false; } }
  const stamp = e => e.modified || e.added || 0;
  const compact = e => ({
    id: String(e.id), k: String(e.sku || ''), t: String(e.title || '').slice(0, 90), i: C.thumbUrl(e.img, 120) || '',
    v: String(e.variant || '').slice(0, 60), c: e.currency || '', to: e.shipTo || '', y: e.sym || '',
    g: e.target != null ? e.target : null, a: e.added || Date.now(), s: e.startTotal != null ? e.startTotal : null, m: stamp(e) || Date.now()
  });
  const expand = c => ({
    id: c.id, sku: c.k, title: c.t, img: c.i, variant: c.v, currency: c.c, shipTo: c.to, sym: c.y,
    target: c.g, added: c.a, startTotal: c.s, modified: c.m
  });
  async function remoteState() {
    const all = await sget(null);
    const items = {};
    for (const [k, v] of Object.entries(all)) if (k.startsWith(SYNC_PREFIX) && v && v.id) items[k.slice(SYNC_PREFIX.length)] = v;
    return { items, dels: (all.wdel && typeof all.wdel === 'object') ? all.wdel : {} };
  }
  async function pushWatch(entry) {
    if (!(await syncEnabled())) return false;
    const key = WKEY(entry.id, entry.sku);
    const { items, dels } = await remoteState();
    if (!items[key] && Object.keys(items).length >= SYNC_MAX) return false;
    const upd = { [SYNC_PREFIX + key]: compact(entry) };
    if (dels[key]) { const d = Object.assign({}, dels); delete d[key]; upd.wdel = d; }
    return sset(upd);
  }
  async function dropWatch(id, sku) {
    if (!(await syncEnabled())) return;
    const key = WKEY(id, sku);
    const { dels } = await remoteState();
    const d = Object.assign({}, dels, { [key]: Date.now() });
    const keep = Object.entries(d).sort((a, b) => b[1] - a[1]).slice(0, DEL_MAX);
    await sremove(SYNC_PREFIX + key);
    await sset({ wdel: Object.fromEntries(keep) });
  }

  // Reconcile this computer's watchlist with the synced copy:
  //  • an item watched on another computer is added here (its prices fill in at the next check)
  //  • an item removed on another computer (after it was last changed here) is removed here
  //  • the newer alert price wins
  //  • items only on this computer are uploaded (up to SYNC_MAX)
  async function syncWatchlist() {
    if (!(await syncEnabled())) return { enabled: false };
    const { items, dels } = await remoteState();
    const w = await watchlist();
    const pushNewer = {};
    let changed = false;
    for (const [k, c] of Object.entries(items)) {
      const loc = w[k];
      if (!loc) {
        if (dels[k] && dels[k] >= (c.m || 0)) continue;
        w[k] = expand(c); changed = true; continue;
      }
      if ((c.m || 0) > stamp(loc)) {
        if ((loc.target != null ? loc.target : null) !== c.g) { loc.target = c.g; delete loc.alertedTotal; }
        loc.modified = c.m; changed = true;
      } else if (stamp(loc) > (c.m || 0)) pushNewer[SYNC_PREFIX + k] = compact(loc);
    }
    let count = Object.keys(items).length;
    const push = pushNewer;
    for (const [k, loc] of Object.entries(w)) {
      if (items[k]) continue;
      if (dels[k] && dels[k] >= stamp(loc)) { delete w[k]; changed = true; continue; }
      if (count >= SYNC_MAX) continue;
      push[SYNC_PREFIX + k] = compact(loc); count++;
    }
    if (Object.keys(push).length) await sset(push);
    if (changed) await saveWatchlist(w);
    return { enabled: true, count, max: SYNC_MAX, full: Object.keys(w).length > count };
  }

  // export / import everything the extension stores locally (settings live in sync storage)
  async function exportAll() {
    const all = await get(null);
    return { app: 'cart-deal-finder', version: 1, exported: new Date().toISOString(), data: all };
  }
  async function importAll(obj) {
    if (!obj || obj.app !== 'cart-deal-finder' || !obj.data) throw new Error('not a Cart Deal Finder export');
    const clean = {};
    for (const [k, v] of Object.entries(obj.data)) if (k === 'watch' || k.startsWith('hist:')) clean[k] = v;
    await set(clean);
    await syncWatchlist();
    return Object.keys(clean).length;
  }

  root.ACDF_STORE = {
    record, history, allHistory, deleteHistory, watchlist, saveWatchlist, watch, unwatch, setTarget, isWatched,
    syncWatchlist, SYNC_PREFIX, SYNC_MAX, WKEY, HKEY, exportAll, importAll, get, set
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
