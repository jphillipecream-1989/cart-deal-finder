# Privacy Policy — Cart Deal Finder for AliExpress

_Last updated: December 2026 (version 1.2)_

**The short version:** this extension doesn't collect, sell or send your data anywhere. It has no servers and no analytics. Everything it stores stays in your own browser.

## What the extension accesses

- **AliExpress pages you open** (cart, item pages, search results). The extension reads product, price, shipping, coupon and review information there and asks AliExpress for related listings, shipping quotes and reviews. These requests go **only to AliExpress**, from your own browser tab, using your existing AliExpress session, the same as if you browsed those pages yourself.
- **Product photos** from AliExpress's image servers, to compare whether two listings use the same photo. The comparison happens locally in your browser.

## What is stored, and where

| Data | Where | Why |
|---|---|---|
| Settings | `chrome.storage.sync`, which Chrome syncs across your devices if you have Chrome sync on | Your preferences |
| A compact copy of your watchlist (product id, variant, title, thumbnail link, alert price, date added) | `chrome.storage.sync`, unless you turn off "Sync the watchlist" in Settings | So your watchlist follows you to your other computers |
| Price history (product id, variant, title, thumbnail link, prices and shipping you came across) | `chrome.storage.local`, on this computer only | Price charts, "was cheaper" and fake-sale flags |
| Watchlist (items you chose to watch, your alert prices, last checked price) | `chrome.storage.local`, on this computer | Price-drop alerts |

You can view and delete price history and watched items from the dashboard, export or import them as a JSON file, or remove everything by uninstalling the extension. Scan results exist only in the open tab unless you export them (Copy report / Download CSV).

## What is never done

- No data is sent to the developer or any third party.
- No tracking, analytics, advertising or affiliate links.
- No passwords or payment details are read. The extension never places orders, applies coupons, or changes your cart.

## Permissions

| Permission | Why |
|---|---|
| `storage` | Save settings, price history and the watchlist |
| `alarms` | A timer that asks an open AliExpress tab to re-check watched prices |
| `notifications` | Tell you when a watched item's price drops |
| `*.aliexpress.com` | Read your cart and product pages and look up prices and shipping on AliExpress |
| `*.aliexpress-media.com`, `*.alicdn.com` | Load product photos to compare them |

The image-search links on item pages (Google Lens, Bing, Yandex, TinEye) open only when you click them, and pass only the product photo's public URL.

## Contact

Questions or concerns: open an issue on the project's repository.
