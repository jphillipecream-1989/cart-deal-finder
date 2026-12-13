# Development notes

For working on the code. Not included in the user package.

## Layout

| File | Role |
|---|---|
| `cart.js` | Cart page panel |
| `product.js` | Item-page "Deal check" panel |
| `search.js` | Search-page "True prices" panel and card badges |
| `watch.js` | Runs on all AliExpress pages and checks the watchlist when due |
| `engine.js` | The "cheaper copy after shipping" search, shared by the cart and item pages |
| `api.js` | Signed AliExpress requests from the user's own tab: cart (with pagination), product detail, photo search, keyword search |
| `core.js` | Pure logic: parsing, matching, variant/price/shipping extraction, dHash, history and fake-sale rules, bait detection, store check |
| `store.js` | Price history and watchlist in `chrome.storage.local` |
| `ui.js` | Shared Shadow-DOM panel styles and widgets (deal rows, chips, sparkline) |
| `background.js` | Service worker: photo hashing, watch timer, notifications and badge, opens the dashboard (Help tab on first install) |
| `dashboard.*` | Watchlist / Price history / Settings / Help / About page |
| `settings.js` | Settings schema. One schema drives both the dashboard's Settings tab and the cart's quick settings |
| `i18n.js`, `_locales/` | UI text (EN/FR); store name and description |
| `md5.js` | MD5, for the same request signing AliExpress's web pages use |
| `docs/`, `START-HERE.html`, `COMMENCER-ICI.html` | User guides. The HTML pages are generated from the Markdown |
| `tests/` | Node and jsdom tests (including the add-on's) |
| `companion/order-tracker/` | The optional Order Tracker add-on: a separate extension with its own manifest |
| `tools/build_docs.py` | Builds the HTML guides |
| `tools/package.py` | Builds the user zip and the store-upload zip |

Content scripts load in the order listed in `manifest.json`. `md5, core, settings, i18n, api, store, ui, engine, watch` load on every AliExpress page. Then `cart.js`, `product.js` or `search.js` load on their own pages.

## AliExpress data sources

All requests run from the user's own logged-in tab:

- `mtop.aliexpress.trade.cart.render` and `mtop.aliexpress.trade.cart.async` return the cart and its "load more" pages. The payload is gzip+base64, the same as the cart page sends. Read-only.
- `mtop.aliexpress.pdp.pc.query` returns product detail: per-variant prices, shipping to the user's country and store info. A specific variant or warehouse is selected through `pdpNPI`, the same way product pages do it.
- `mtop.relationrecommend.AliexpressRecommend.recommend` (appId 19587) is the "Find similar" photo search.
- `/w/wholesale-….html` is used for keyword search. On search pages, the extension reads the results embedded in the page.
- `feedback.aliexpress.com/pc/searchEvaluation.do` returns reviews (`filter=all|local|image`), the same request the item page's review section makes. Not signed.
- Product detail modules used for offers: `COUPON_BLOCK_PC`, `LADDER_PRICE`, `PRICE_BANNER`, `DELIVERY_GUARANTEE_SERVICE`. Cart group titles (`app_cart_group_title_component_*`) carry `cartLineIds` and AliExpress' group promotion texts.

Order Tracker add-on (`companion/order-tracker/`):

- `mtop.aliexpress.trade.buyer.order.list` is an "ultron" page. Called with `{}` it returns the first render; switching tab (`statusTab`: `processing`, `shipped`) and paging send `params` = `{data, linkage, hierarchy, endpoint, operator}` built from that render, like the Orders page. See `ordercore.js` (`tabParams`, `pageParams`).
- `mtop.aliexpress.trade.buyer.order.detail` (`tradeOrderId`) gives the auto-confirm time (`gmtTrigger`) and the order's service texts.
- `mtop.ae.ld.querydetail` gives tracking, the delivery estimate and the protection texts. Its receiver block (name, address, phone) is never kept.
- Requests ask for English (`_lang: en_US`) so the dates in service texts can be read; the add-on words everything itself in the user's language.

Requests are signed with `md5(token & t & appKey & data)`, where the token comes from the `_m_h5_tk` cookie.

These are **undocumented internal endpoints**. If AliExpress changes them, the affected feature stops working until it's updated, and the extension shows an error rather than wrong numbers.

Watchlist sync (`store.js`) keeps one small `w:<id>:<sku>` key per item in `chrome.storage.sync`, plus `wdel` (removal times), so an empty or reset sync area never deletes local items.

Watch checks run inside an AliExpress tab, not in the background worker. Chrome doesn't send the Lax session cookie on the worker's requests, so a background check would see guest prices.

## Tests

```bash
npm install     # jsdom (dev only)
npm test        # core logic, API signing/pagination, and cart / item page / search / watchlist scenarios in a simulated browser
```

## Adding a language

1. Copy the `en` block in `i18n.js` and translate the values.
2. Add `_locales/<code>/messages.json`.

The tests check that every key and every `{placeholder}` exists in every language.

## Documentation

1. Edit `docs/USER_GUIDE.md` and `docs/GUIDE_UTILISATEUR.md`.
2. Run `python3 tools/build_docs.py` (needs `pip install markdown`; on Windows use `py` instead of `python3`) to rebuild `START-HERE.html` and `COMMENCER-ICI.html`.

The in-extension Help tab text is in `i18n.js` (`help.*` keys).

## Building the user package

```bash
npm test && python3 tools/build_docs.py && python3 tools/package.py
```

This produces `dist/Cart-Deal-Finder-for-AliExpress-v<version>.zip` (for users) and `dist/store-upload-v<version>.zip`, plus the same pair for the add-on (`Order-Tracker-for-AliExpress-v<version>.zip`, `order-tracker-store-upload-v<version>.zip`). The store zips hold the same files with `manifest.json` at the zip root, as the Chrome Web Store and Edge Add-ons require. The user zip contains the extension, the guides, `PRIVACY.md`, `CHANGELOG.md` and `LICENSE`, but no tests, tools or development files.
