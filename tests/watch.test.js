// Watchlist checker: due logic, drop + target notifications, history, lock.
const assert = require('assert');
const { page, until, tick, pdpResult, shipCN } = require('./harness');
const H = 3600e3;
const res = (price, ship) => pdpResult({ paths: [{ skuIdStr: 's1', skuAttr: '', salable: true }], prices: { s1: price }, ship: shipCN(ship), selected: 's1' });
const entry = extra => Object.assign({ id: '123', sku: 's1', title: 'Thing', img: '', variant: '', currency: 'CAD', shipTo: 'CA', sym: 'C$', lastPrice: 10, lastShip: 2, lastTotal: 12, startTotal: 12, lowest: 12, added: Date.now() - 48 * H }, extra || {});
async function run(local, price, ship, msgForce) {
  const p = await page({ url: 'https://www.aliexpress.com/', local, scripts: ['watch.js'], api: { pdp: async () => res(price, ship) } });
  const r = await p.w.__ACDF_RUN_WATCH__(!!msgForce);
  return Object.assign(p, { r });
}
(async () => {
  let n = 0;
  // 1. due + 25% drop -> notification, entry updated, history recorded
  { const p = await run({ watch: { '123:s1': entry() }, watchMeta: { lastRun: Date.now() - 7 * H } }, 7, 2);
    assert.deepStrictEqual(Object.assign({}, p.r), { checked: 1, drops: 1 });
    const note = p.messages.find(m => m.type === 'acdf-notify');
    assert(note && note.title.includes('C$9.00'), 'drop notification'); assert(note.context.includes('C$12.00'));
    assert(/\/item\/123\.html\?pdp_npi=/.test(note.url));
    const e = p.localData.watch['123:s1']; assert.strictEqual(e.lastTotal, 9); assert.strictEqual(e.lowest, 9);
    assert.strictEqual(p.localData['hist:123:s1'].points.length, 1);
    assert(p.localData.watchMeta.lastRun > Date.now() - 5000 && p.localData.watchMeta.lock === 0);
    n++; }
  // 2. not due yet -> skipped
  { const p = await run({ watch: { '123:s1': entry() }, watchMeta: { lastRun: Date.now() - 1 * H } }, 7, 2);
    assert.strictEqual(p.r.skipped, 'not due'); n++; }
  // 3. forced (Check now) runs even if not due
  { const p = await run({ watch: { '123:s1': entry() }, watchMeta: { lastRun: Date.now() - 1 * H } }, 12, 0, true);
    assert.strictEqual(p.r.checked, 1); assert.strictEqual(p.r.drops, 0, 'no drop'); n++; }
  // 4. small drop below threshold: no notification; target reached: notification once
  { const p = await run({ watch: { '123:s1': entry({ target: 11.9 }) } }, 9.8, 2, true); // 11.80: -1.7% but under target
    assert.strictEqual(p.r.drops, 1); assert(p.messages.find(m => m.type === 'acdf-notify').title.includes('Below your alert price'));
    const again = await run({ watch: p.localData.watch }, 9.8, 2, true);
    assert.strictEqual(again.r.drops, 0, 'target alert not repeated at the same price'); n++; }
  // 5. locked by another tab
  { const p = await run({ watch: { '123:s1': entry() }, watchMeta: { lock: Date.now() - 60e3 } }, 7, 2, true);
    assert.strictEqual(p.r.skipped, 'locked'); n++; }
  // 6. notifications off
  { const p = await page({ url: 'https://www.aliexpress.com/', local: { watch: { '123:s1': entry() } }, settings: { notifications: false }, scripts: ['watch.js'], api: { pdp: async () => res(5, 1) } });
    const r = await p.w.__ACDF_RUN_WATCH__(true); assert.strictEqual(r.drops, 0); assert(!p.messages.some(m => m.type === 'acdf-notify')); n++; }
  // 7. different currency: recorded, not compared
  { const p = await run({ watch: { '123:s1': entry({ currency: 'USD' }) } }, 1, 1, true);
    assert.strictEqual(p.r.drops, 0); assert.strictEqual(p.localData.watch['123:s1'].lastTotal, 12); n++; }
  console.log('watch: all ' + n + ' scenarios passed');
})().catch(e => { console.error(e); process.exit(1); });
