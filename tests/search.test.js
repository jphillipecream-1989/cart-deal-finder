// Search page: true price per listing, bait detection, badges on cards, re-ranking.
const assert = require('assert');
const { page, until, searchItem, pdpResult, shipCN } = require('./harness');
const items = [searchItem('b1', 0.99, 'Soldering station kit (bait)'), searchItem('g1', 12.0, 'Soldering station honest'), searchItem('n1', 3.0, 'Tip that does not ship'), searchItem('g2', 8.0, 'Cheap honest station')];
const init = JSON.stringify({ data: { root: { fields: { mods: { itemList: { content: items } }, pageInfo: { searchResultType: 'normal_result' } } } } });
const body = '<script>/*!-->init-data-start--*/\nwindow._dida_config_._init_data_= { data: ' + init.replace(/</g, '\\u003c') + ' }\n/*!-->init-data-end--*/</script>' +
  items.map(i => '<div class="list--gallery"><a class="search-card-item" href="//www.aliexpress.com/item/' + i.productId + '.html?x=1">' + i.title.displayTitle + '</a></div>').join('');
const P = {
  b1: pdpResult({ paths: ['a', 'b', 'c', 'd'].map(s => ({ skuIdStr: s, skuAttr: '', salable: true })), prices: { a: 0.99, b: 25, c: 26, d: 27 }, ship: shipCN(4.0), selected: 'b' }),
  g1: pdpResult({ paths: [{ skuIdStr: 'x', skuAttr: '', salable: true }], prices: { x: 12 }, ship: shipCN(0), selected: 'x' }),
  n1: pdpResult({ paths: [{ skuIdStr: 'y', skuAttr: '', salable: true }], prices: { y: 3 }, ship: { shipFrom: 'Russian Federation', unreachable: true }, selected: 'y' }),
  g2: pdpResult({ paths: [{ skuIdStr: 'z', skuAttr: '', salable: true }, { skuIdStr: 'z2', skuAttr: '', salable: true }], prices: { z: 8, z2: 9 }, ship: shipCN(2.5), selected: 'z' })
};
(async () => {
  let n = 0;
  const p = await page({ url: 'https://www.aliexpress.com/w/wholesale-soldering-station.html', body, scripts: ['search.js'], api: { pdp: async (c, id) => JSON.parse(JSON.stringify(P[id])) } });
  const st = p.w.__ACDF_SEARCH_STATE__;
  assert.strictEqual(st.items.length, 4, 'parsed results from the page');
  p.shadow('acdf-search').querySelector('.fab').click();
  await until(() => !st.running && st.results.size === 4);
  const b1 = st.results.get('b1');
  assert.strictEqual(b1.sum.bait, true); assert.strictEqual(b1.sum.median, 25.5); assert.strictEqual(b1.typicalTotal, 29.5);
  assert.strictEqual(st.results.get('g1').sum.bait, false);
  assert.strictEqual(st.results.get('n1').unreachable, true);
  n++;
  // badges on the cards
  const badges = [...p.w.document.querySelectorAll('.acdf-badge')].map(b => b.textContent);
  assert.strictEqual(badges.length, 4);
  assert(badges.some(b => b.includes('Bait price')));
  assert(badges.some(b => b.includes("Doesn't ship to CA")));
  n++;
  // ranking by typical total: g2 (8.5+2.5=11) < g1 (12) < b1 (29.5) < n1 (unreachable last)
  const order = [...p.shadow('acdf-search').querySelectorAll('.deal a.link')].map(a => a.getAttribute('href').match(/item\/(\w+)/)[1]);
  assert.deepStrictEqual(order, ['g2', 'g1', 'b1', 'n1']);
  assert(p.text('acdf-search').includes('1 listing(s) advertise a price'));
  n++;
  // hide bait
  const chk = [...p.shadow('acdf-search').querySelectorAll('input[type=checkbox]')][0];
  chk.checked = true; chk.dispatchEvent(new p.w.Event('change'));
  const order2 = [...p.shadow('acdf-search').querySelectorAll('.deal a.link')].map(a => a.getAttribute('href').match(/item\/(\w+)/)[1]);
  assert(!order2.includes('b1'));
  n++;
  // respects the check count
  const q = await page({ url: 'https://www.aliexpress.com/w/wholesale-x.html', body, settings: { searchCheckCount: 5 }, scripts: ['search.js'], api: { pdp: async (c, id) => JSON.parse(JSON.stringify(P[id])) } });
  q.w.ACDF_SETTINGS; // noop
  const st2 = q.w.__ACDF_SEARCH_STATE__; st2.settings.searchCheckCount = 2;
  q.shadow('acdf-search').querySelector('.fab').click();
  await until(() => !st2.running && st2.results.size >= 2);
  assert.strictEqual(q.calls.filter(c => c[0] === 'pdp').length, 2);
  n++;
  console.log('search: all ' + n + ' scenarios passed');
})().catch(e => { console.error(e); process.exit(1); });
