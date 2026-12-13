# Changelog

## 1.2.0
- **Coupons & bulk prices** in Deal check: the coupons AliExpress shows for a listing, how much more you'd need to use each one (or your total after it), bulk prices, when a sale ends, and the delivery guarantee. Nothing is entered or applied for you.
- **Review insights** in Deal check: star breakdown, what buyers mention, reviews from buyers in your country, buyer photos, recent low ratings and simple warning signs (near-identical texts, review bursts, empty reviews, too few reviews).
- **Cart offers**: AliExpress' own group offers (bundle deals, free-shipping totals) at the top of the panel, coupon and bulk-price tags on your items and on cheaper copies, and a caution when replacing an item could change a group offer.
- **Watchlist sync**: watched items and alert prices follow your Chrome profile to your other computers (setting, on by default). Price history stays on each computer.
- New optional add-on, **Order Tracker** (separate extension): your orders on their way, tracking, and reminders before refund and buyer-protection deadlines.

## 1.1.1
- **User guide** in English and French with screenshots: open `START-HERE.html` (or `COMMENCER-ICI.html`) in the extension folder.
- New **Help** tab in the dashboard: set-up checklist, where each tool is, alerts, troubleshooting. It opens automatically after a first install.

## 1.1.0
- **Item pages: "Deal check"**: delivered cost per variant, price history with "was cheaper" and fake-sale flags, watch + alert price, store check, cheaper copies, photo search on other sites.
- **Search results: "True prices"**: real price range across variants plus shipping, card badges, bait-price flags, re-ranking by true total.
- **Price history and watchlist** stored locally; **price-drop notifications** and a toolbar badge. Checks run in an open AliExpress tab so they use your real account prices.
- **Dashboard** (toolbar icon): Watchlist, Price history, Settings, About (export/import data).
- **Cart: all pages are now scanned** (AliExpress loads about 10 items per page).
- New settings for the tools, history and alerts; more robust currency-symbol detection.
- Internals: shared scan engine and UI kit; tests for the API layer, item page, search page and watchlist.

## 1.0.0
- Cart scan: cheaper copies of each item compared on total cost including shipping, photo matching, exact-variant pricing per warehouse, filters, CSV/text export, EN/FR, light/dark.
