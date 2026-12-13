// Watchlist sync between two computers that share one chrome.storage.sync area.
const assert = require('assert');
const { page } = require('./harness');
(async () => {
  let n = 0;
  const shared = {};                               // the Chrome profile's sync area
  const A = await page({ url: 'https://www.aliexpress.com/', syncData: shared, local: {} });
  const B = await page({ url: 'https://www.aliexpress.com/', syncData: shared, local: {} });
  const e = { id: '1', sku: 's', title: 'Hot air nozzle', img: 'https://ae-pic-a1.aliexpress-media.com/kf/x.jpg', variant: '12pcs', currency: 'CAD', shipTo: 'CA', sym: 'C$', lastTotal: 26.99, target: 20 };
  await A.w.ACDF_STORE.watch(e);
  assert(shared['w:1:s'], 'pushed to sync'); assert.strictEqual(shared['w:1:s'].g, 20);
  let r = await B.w.ACDF_STORE.syncWatchlist();
  assert.strictEqual(r.enabled, true);
  let wb = await B.w.ACDF_STORE.watchlist();
  assert.strictEqual(wb['1:s'].title, 'Hot air nozzle'); assert.strictEqual(wb['1:s'].target, 20); assert.strictEqual(wb['1:s'].startTotal, 26.99);
  n++;
  // B changes the alert price -> A picks it up
  await new Promise(r => setTimeout(r, 5));
  await B.w.ACDF_STORE.setTarget('1', 's', 18);
  await A.w.ACDF_STORE.syncWatchlist();
  assert.strictEqual((await A.w.ACDF_STORE.watchlist())['1:s'].target, 18);
  n++;
  // A removes it -> B removes it too
  await new Promise(r => setTimeout(r, 5));
  await A.w.ACDF_STORE.unwatch('1', 's');
  assert(!shared['w:1:s'] && shared.wdel['1:s'], 'removal recorded');
  await B.w.ACDF_STORE.syncWatchlist();
  assert(!(await B.w.ACDF_STORE.watchlist())['1:s']);
  n++;
  // an empty/reset sync area never deletes local items: they are uploaded instead
  const C2 = await page({ url: 'https://www.aliexpress.com/', syncData: {}, local: { watch: { '9:z': { id: '9', sku: 'z', title: 'Kept', added: 1, modified: 1 } } } });
  r = await C2.w.ACDF_STORE.syncWatchlist();
  assert((await C2.w.ACDF_STORE.watchlist())['9:z'], 'kept'); assert(C2.syncData['w:9:z'], 'uploaded'); assert.strictEqual(r.count, 1);
  n++;
  // re-watching an item removed earlier clears the removal record
  await A.w.ACDF_STORE.watch(Object.assign({}, e, { target: null }));
  assert(shared['w:1:s'] && !shared.wdel['1:s']);
  await B.w.ACDF_STORE.syncWatchlist();
  assert((await B.w.ACDF_STORE.watchlist())['1:s'], 'back on B');
  n++;
  // sync turned off: nothing is read or written
  const D = await page({ url: 'https://www.aliexpress.com/', settings: { syncWatchlist: false }, local: {} });
  await D.w.ACDF_STORE.watch(Object.assign({}, e, { id: '2' }));
  assert(!Object.keys(D.syncData).some(k => k.startsWith('w:')));
  assert.strictEqual((await D.w.ACDF_STORE.syncWatchlist()).enabled, false);
  n++;
  console.log('sync: all ' + n + ' scenarios passed');
})().catch(e => { console.error(e); process.exit(1); });
