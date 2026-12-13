# Cart Deal Finder for AliExpress: User Guide

*Version 1.2 · [Version française](GUIDE_UTILISATEUR.md)*

Cart Deal Finder helps you pay less on AliExpress. It always compares what you **actually pay**: the item price × quantity **plus shipping to your address**. A listing with a lower price but higher shipping is never shown as a deal.

**What it does**

- **In your cart:** finds the same items sold cheaper, shipping included.
- **On item pages:** shows your delivered cost, the coupons and bulk prices AliExpress offers, price history, review insights and a store check, and lets you watch an item for price drops.
- **On search results:** shows each listing's real price (many listings advertise the price of a cheap accessory).
- **On all your computers:** your watchlist follows your Chrome profile.

An optional add-on, **Order Tracker**, follows your orders and reminds you before refund and buyer-protection deadlines. See [section 13](#13-optional-add-on-order-tracker).

**What you need**

- A computer with **Google Chrome**, **Microsoft Edge**, **Brave** or another Chromium-based browser. Phones and Firefox/Safari aren't supported.
- An **AliExpress account**, signed in. The extension works on `aliexpress.com` and its regional versions (for example `fr.aliexpress.com`). It doesn't work on `aliexpress.us` or `aliexpress.ru`.

> **Not affiliated with AliExpress.** The extension never buys anything, never changes your cart and never applies coupons. It only reads prices and shipping, from your own browser.

---

## Contents

1. [Install the extension](#1-install-the-extension)
2. [First-time setup](#2-first-time-setup)
3. [Your cart: Find better deals](#3-your-cart-find-better-deals)
4. [Item pages: Deal check](#4-item-pages-deal-check)
5. [Search results: True prices](#5-search-results-true-prices)
6. [Watchlist and price-drop alerts](#6-watchlist-and-price-drop-alerts)
7. [The dashboard](#7-the-dashboard)
8. [Settings](#8-settings)
9. [Updating to a new version](#9-updating-to-a-new-version)
10. [Uninstalling](#10-uninstalling)
11. [Troubleshooting and FAQ](#11-troubleshooting-and-faq)
12. [Privacy](#12-privacy)
13. [Optional add-on: Order Tracker](#13-optional-add-on-order-tracker)

---

## 1. Install the extension

It takes about 5 minutes.

1. **Unzip** the file you received. You get a folder called `Cart-Deal-Finder-for-AliExpress`.
2. **Move that folder somewhere permanent**, for example `Documents\Cart Deal Finder`. Chrome runs the extension from this folder, so don't leave it in Downloads or in a temporary folder, and don't delete it later.
3. In Chrome, type **`chrome://extensions`** in the address bar and press Enter. (Edge: `edge://extensions`. Brave: `brave://extensions`.)
4. Turn on **Developer mode** ①. It's at the top right in Chrome and Brave, and in the left-hand menu in Edge.
5. Click **Load unpacked** ② and select the `Cart-Deal-Finder-for-AliExpress` folder: the one that directly contains `manifest.json`, not a folder above it.
6. **Cart Deal Finder for AliExpress** appears in the list ③. Make sure its switch is on. A **Help** page opens with a short set-up checklist.
7. **Pin it** so it's easy to reach: click the puzzle-piece icon in Chrome's toolbar, then the pin next to *Cart Deal Finder*.

![Chrome's extensions page: ① Developer mode, ② Load unpacked, ③ the extension, ④ reload button](images/install-extensions-page.png)

> **Why "Developer mode"?** Extensions that don't come from a web store are installed this way. **Keep Developer mode on.** Recent versions of Chrome turn these extensions off when Developer mode is switched off. Chrome may also remind you now and then that developer-mode extensions are enabled; that's normal for extensions installed this way.

The reload button ④ is what you use when [updating](#9-updating-to-a-new-version).

---

## 2. First-time setup

1. **Sign in to AliExpress** in the same browser.
2. **Check your ship-to country and currency** at the top of any AliExpress page. All prices and shipping costs are calculated for that country and currency. To use different ones, set them in *Settings → Location & currency*.
3. **Allow notifications** if you want price-drop alerts:
   - **Windows:** *Settings → System → Notifications* → make sure **Google Chrome** (or your browser) is on.
   - **macOS:** *System Settings → Notifications → Google Chrome* → **Allow notifications**.
4. **Optional:** choose your language (English/Français) and theme (light/dark) in *Settings → General*.

---

## 3. Your cart: Find better deals

Open your **AliExpress cart**. A **Find better deals** button appears at the bottom right of the page.

![The "Find better deals" button on the cart page](images/cart-button.png)

Click it to start the scan. For each item in your cart (every page of it), the extension:

1. reads what you pay now: price × quantity + shipping, delivery time;
2. searches for the same product with AliExpress's own photo search ("Find similar") and a keyword search;
3. compares the product photos to tell **identical** items from merely **similar** ones;
4. prices **your exact variant** (colour, size, model…) on the best matches, with shipping to you, in every warehouse the listing ships from;
5. shows only listings that **ship to you** and cost **less in total**.

It takes about **10–20 seconds per item**. You can keep browsing in other tabs, and you can press **Stop** and later **Continue**.

![Results in the cart panel](images/cart-panel.png)

**Reading the results**

- The green box at the top shows your **potential savings** across the cart.
- Each cart item shows **what you pay now** (price × quantity + shipping · where it ships from · delivery time).
- Each deal shows its **total**, how much you **save**, the price and shipping breakdown, the **variant** it found, the store's rating, orders, and **tags**:

| Tag | Meaning |
|---|---|
| **Same photo** | The listing uses the same product photos: very likely the same factory item. |
| **Very similar** | Photos or title are very close. Check the listing. |
| **Similar product — verify** | A similar product, not necessarily the same one. Shown only if it offers your exact variant (or if you chose *Loose* matching). |
| **Ships to CA ✓** | Confirmed deliverable to your country, with a known shipping cost. |
| **Domestic warehouse** | Ships from inside your country (usually faster). |
| **Choice** | An AliExpress Choice item. |
| **Variant: close match — check** / **Variant unclear — check** | Your exact colour/size/model couldn't be matched with certainty. Check before buying. |
| **Shipping est. for 1 unit** | You ordered more than one. The shipping shown is AliExpress's quote for one unit. |
| **New-shopper price** | A welcome price that usually only applies to a first order. |

- **Open listing ↗** opens the cheaper listing with your variant already selected. If you buy it, remember to remove the original from your cart.
- Below each item, a grey line explains what was checked (listings found, matches, how many were priced in detail and why some were rejected).

**Offers in your cart.** The cart panel also shows what AliExpress offers on your items:

- **AliExpress offers in your cart** lists AliExpress' own messages for groups of items, such as *Bundle deals: Add 1 more for C$2.00 off* or *Add C$3.10 more to get free shipping*.
- On each item: **Coupon: C$2.00 off on C$15.00** (a coupon on your listing) and **Buy 3+: C$6.10 each** (a bulk price above the quantity you have).
- **In "Bundle deals": replacing it may change that offer** appears on an item that has a cheaper copy but belongs to a group with a discount or free-shipping total. Switching to the cheaper copy can change that offer, so compare at checkout.
- A **Coupon** tag on a cheaper copy means that listing has a coupon too.

**Other buttons:** **Copy report** copies a text summary with links. **Download CSV** gives a spreadsheet. **Quick settings** lets you change the most-used options without leaving the cart.

---

## 4. Item pages: Deal check

On any AliExpress item page, click **Deal check** (bottom right).

![Deal check: delivered cost, coupons and bulk prices, price history](images/deal-check.png)

- **Your cost, delivered:** price + shipping to you = total, where it ships from and delivery time. If the listing has variants, pick yours from the list. If the item can't ship to you, the panel says so.
- **Coupons & bulk prices:** the offers AliExpress shows for this listing, worked out against your total:
  - each coupon, with what's left to reach its minimum (*Add C$5.51 more to the same order to use it*) or your approximate total after it;
  - bulk prices (*≥ 2 pieces: C$23.49 each*) and how much each unit saves;
  - when the sale price ends, and the delivery guarantee (for example a coupon if the parcel is late).

  AliExpress applies coupons and bulk prices at checkout. The extension never enters codes or changes your cart.
- **Price history:** a chart of the prices the extension has seen for this item, with the lowest and highest price and their dates. It also flags:
  - **Was cheaper:** the item was cheaper on a given date;
  - **Suspicious "sale":** the crossed-out "original" price was never the actual price seen.

  History starts empty and fills in as you visit items, scan your cart and check searches. See [Watchlist](#6-watchlist-and-price-drop-alerts).
- **Watch this item** / **Alert below:** add the item to your watchlist, optionally with an alert price.
- **Reviews:** a summary of what buyers say, from the same reviews the item page shows:
  - average rating, number of reviews and a star breakdown;
  - what buyers mention most (*heats up fast*, *good value*…);
  - reviews from buyers in **your country**, and buyer photos (click one to open it full size);
  - recent low ratings, so problems are easy to spot;
  - **warning signs** among the latest reviews, such as many near-identical texts, many reviews posted on the same day, mostly empty reviews, or too few reviews to judge. These are simple checks, not proof of fake reviews.

  AliExpress translates the reviews into your language.

![Reviews in Deal check](images/deal-check-reviews.png)

- **Store check:** a simple, transparent checklist (green = good, amber = OK, red = weak):
  - years open (3+ good, 1–2 OK)
  - positive feedback (95%+ good, 90–95% OK)
  - store rating (4.7+ good, 4.4–4.7 OK)
  - this item's rating and number of reviews

  The overall result is *Looks solid*, *Mixed* or *Be careful*. It's based only on what AliExpress shows and isn't a guarantee.
- **Cheaper copies:** the same search as in the cart, for this item.
- **Search this photo elsewhere:** opens Google Lens, Bing, Yandex or TinEye with the product photo, to compare outside AliExpress.

![Cheaper copies and photo search](images/deal-check-copies.png)

---

## 5. Search results: True prices

Search results show each listing's **cheapest variant**, which is often a spare part or accessory (called "bait pricing"). On a search page, click **True prices** (bottom right).

![True prices on a search page](images/true-prices.png)

- The extension checks the first results (20 by default) and puts a **badge** on each card: **True ≈ C$…** is the typical variant price plus shipping. A red **Bait price** badge means the advertised price only applies to a much cheaper variant.
- The panel **re-ranks** the results by true total. It shows each listing's variant price range and shipping, and the name of the cheapest variant when it's bait (for example *"Spare tip only"*).
- **Sort** by typical total or by cheapest variant + shipping, and tick **Hide bait prices** to remove them from the list.
- *"Typical"* uses the median variant price. Shipping is for the listing's default variant. Open a listing to price your exact choice.

Each listing checked is one request to AliExpress. To check more or fewer, change *Settings → Product & search pages → Search results to check*.

---

## 6. Watchlist and price-drop alerts

1. On an item page, open **Deal check** and click **Watch this item**.
2. Optionally type an **alert price** (total, with shipping) and click **Save**.

**How checks work:** watched items are re-checked about every **6 hours** while an **AliExpress tab is open**. The checks run inside that tab so they use *your* signed-in prices. If no AliExpress tab is open, the check runs the next time you visit AliExpress.

You get a **desktop notification** and a green **number on the toolbar icon** when:

- the total drops by **5 % or more** since the last check (adjustable), or
- the total goes **below your alert price**.

Click the notification to open the item. Change the interval and threshold in *Settings → Price history & alerts*.

**On several computers.** Your watchlist syncs with your Chrome profile: items you watch on one computer appear on your other computers signed in to the same Chrome profile (with Chrome sync on), with the same alert prices. Each computer checks prices on its own, and price history stays on each computer. Turn this off in *Settings → Price history & alerts*.

![The Watchlist tab](images/dashboard-watchlist.png)

---

## 7. The dashboard

Click the extension's icon in the toolbar to open the dashboard.

- **Watchlist:** each watched item's current total, its change since you added it (▼ green / ▲ red), lowest total, last check, and your alert price (editable). **Check now** runs a check immediately, as long as an AliExpress tab is open. **Remove** stops watching.
- **Price history:** every item the extension has seen, with a mini chart, current price and range. Use **Filter** to search by title. **Delete** removes one item, **Clear all history** removes everything.
- **Settings:** all options (see below).
- **Help:** the set-up checklist and troubleshooting.
- **About:** privacy information, and **Export data / Import data** to back up or move your watchlist and history.

![The Price history tab](images/dashboard-history.png)

---

## 8. Settings

Open the dashboard → **Settings**. Changes are saved instantly and apply to open AliExpress tabs straight away. Tick **Show advanced settings** to see the advanced ones. The cart panel also has **Quick settings** for the most-used options.

![Settings](images/dashboard-settings.png)

| Setting | What it does | Default |
|---|---|---|
| **General** | | |
| Language | Auto (follows your browser), English or Français | Auto |
| Theme | Auto (follows your computer), Light or Dark | Auto |
| Button position | Bottom right or bottom left of the page | Bottom right |
| Scan automatically when I open my cart | Starts the cart scan without clicking | Off |
| Only scan ticked cart items | Skips items not ticked in your cart | Off |
| **Location & currency** | | |
| Ship-to country | Override, as a 2-letter code (CA, US, FR…). Blank = your AliExpress setting | Blank |
| Currency | Override (CAD, USD, EUR…). Blank = your AliExpress setting | Blank |
| Extra searches limited to ships-from countries | Extra searches for listings in specific warehouses, e.g. "CA, US". Deals must still ship to you and be cheaper in total | Blank |
| **Finding listings** | | |
| Use AliExpress photo search | The best way to find identical items | On |
| Photo search results per item | How many similar listings to look at | 40 |
| Also run a keyword search | Finds more listings (one extra request per item) | On |
| Title words used for the keyword search | | 8 |
| Listings to price in detail per item | More = slower but more thorough | 4 |
| Warehouses to check per listing | Some listings ship the same item from several countries | 3 |
| **Matching** | | |
| Matching strictness | **Strict**: same photo only. **Balanced**: identical-looking, plus similar listings with your exact variant. **Loose**: anything similar | Balanced |
| Require an exact variant match | Hides deals whose variant couldn't be confirmed | Off |
| *Same-photo / very-similar thresholds, title similarity* | *Advanced:* how close photos and titles must be | 10 / 18 / 0.5 |
| **Deal filters** | | |
| Minimum saving after shipping | In your currency | 0.50 |
| Minimum saving (%) | | 0 |
| Minimum store rating / positive feedback / orders | 0 = any | 0 |
| Maximum delivery time (days) | 0 = any | 0 |
| Ignore new-shopper prices | Hides welcome prices that usually apply only to first orders | Off |
| Deals shown per item | | 3 |
| Sort deals by | Biggest saving, lowest total or fastest delivery | Biggest saving |
| **Product & search pages** | | |
| Show "Deal check" on item pages | | On |
| Show "True prices" on search pages | | On |
| Show review insights in Deal check | 1–3 extra requests when you open Deal check | On |
| Show coupons and bulk prices | In Deal check and the cart panel | On |
| Search results to check | One request each | 20 |
| Check search results automatically | | Off |
| *Bait-price threshold* | *Advanced:* flag when the cheapest variant costs less than this fraction of the typical one | 0.5 |
| **Price history & alerts** | | |
| Record price history | Saves prices you come across, on this computer only | On |
| Check watched items every (hours) | Runs while an AliExpress tab is open | 6 |
| Notify when the total drops by at least (%) | 0 = any drop | 5 |
| Desktop notifications | | On |
| Sync the watchlist with your Chrome profile | Watched items and alert prices follow you to your other computers | On |
| *Max prices kept per item* | *Advanced* | 150 |
| **Speed** | | |
| Pause between requests (ms) | Raise it if AliExpress keeps asking you to verify you're human | 900 |

---

## 9. Updating to a new version

Chrome identifies an extension installed with *Load unpacked* by **the folder it was loaded from**. To keep your settings, watchlist and price history, **update in the same folder**:

1. *(Recommended)* Dashboard → **About** → **Export data**, as a backup.
2. Unzip the new version somewhere temporary.
3. Open your existing `Cart-Deal-Finder-for-AliExpress` folder, **delete its contents**, and copy in the **contents** of the new version.
4. Go to `chrome://extensions` and click the **reload button** ④ on the Cart Deal Finder card.

> If you load the new version from a **different folder**, Chrome treats it as a separate extension: settings and price history start empty, and the watchlist comes back only if watchlist sync is on. Remove the old one, then use **About → Import data** with your backup.

---

## 10. Uninstalling

1. *(Optional)* Dashboard → **About** → **Export data** to keep your watchlist and history.
2. `chrome://extensions` → **Remove** on the Cart Deal Finder card.
3. Delete the extension folder.

Removing the extension deletes everything it stored in the browser.

---

## 11. Troubleshooting and FAQ

**The button doesn't appear on the page.**
Reload the page. Check that the extension is on in `chrome://extensions` and that you're on a `*.aliexpress.com` page: cart, item page or search results. Check that *Show "Deal check"* / *Show "True prices"* are on in Settings.

**The extension turned itself off, or disappeared after restarting the browser.**
Developer mode was probably turned off. Turn **Developer mode** back on in `chrome://extensions`, then turn the extension's switch on. If it shows an error about a missing folder, the folder was moved or deleted. Reinstall it from a permanent folder (see [Install](#1-install-the-extension)).

**"Error: … Make sure you are signed in to AliExpress."**
Sign in to AliExpress, reload the page and try again.

**AliExpress asks "are you human" / shows a slider.**
The panel pauses and shows **Open verification page**. Complete the check yourself, then press **Continue**. If it keeps happening, raise *Settings → Speed → Pause between requests* (try 1500–2000 ms).

**The scan is slow.**
Each item needs several requests to AliExpress, spaced out so AliExpress doesn't block you. To speed it up, lower *Listings to price in detail per item* or turn off *Also run a keyword search*.

**The price at checkout is different from the extension's total.**
Coupons, coins, store promotions and the Choice free-shipping threshold are applied at checkout, so the final amount can be lower (or higher). Also check:

- whether the deal had a **New-shopper price** tag (you can hide these in Settings);
- that your **ship-to country and currency** are right.

**A "Same photo" deal isn't actually the same product.**
Some sellers reuse photos. Always check the listing before buying. Set *Matching strictness* and *Require an exact variant match* to suit how careful you want to be.

**I don't get price-drop alerts.**

- An **AliExpress tab must be open** for checks to run.
- Check that *Desktop notifications* is on in Settings, and that your computer allows notifications from your browser (see [First-time setup](#2-first-time-setup)).
- Test it: open an AliExpress page, then press **Check now** on the Watchlist tab.

**The price history is empty.**
History only contains prices the extension has seen on this computer. It fills in as you visit items, scan your cart, check searches and watch items.

**A feature suddenly stopped working.**
The extension reads AliExpress's own pages. If AliExpress changes them, a feature can stop working until the extension is updated. It shows an error rather than wrong prices.

**Does it work on my phone, in Firefox or Safari, or on aliexpress.us?**
No. It works in Chromium-based browsers on a computer (Chrome, Edge, Brave…), on `aliexpress.com` and its regional versions.

**Can it buy things, apply coupons or change my cart?**
No. It reads prices, shipping, coupons and reviews, and shows you what AliExpress offers. AliExpress applies coupons at checkout. Adding a cheaper listing to your cart, or removing the old one, is always up to you.

**Why doesn't it find promo codes like other extensions?**
Promo-code lists come from third-party databases. Extensions that offer them usually pay for that with affiliate links or by collecting browsing data. Cart Deal Finder only shows the coupons AliExpress itself offers you, so it needs no servers and collects nothing.

**How do I switch to French?**
Dashboard → **Settings** → **Language** → *Français*. In *Auto* mode, it follows your browser's language.

![The cart panel in French with the dark theme](images/cart-fr-dark.png)

---

## 12. Privacy

- No servers, no analytics, no data collection.
- The extension only talks to AliExpress, from your own AliExpress tabs, with your own session.
- Your price history is stored **only on your computer**. Your settings and watchlist (item, title, picture, alert price) sync with your Chrome profile if Chrome sync is on; turn watchlist sync off in Settings if you prefer.

Full details: [PRIVACY.md](../PRIVACY.md).

---

## 13. Optional add-on: Order Tracker

**Order Tracker** is a separate, optional extension that works alongside Cart Deal Finder, or on its own. It follows your orders once you've paid:

- each order being processed or shipped, with its delivery estimate, tracking number and latest tracking event;
- the deadlines AliExpress gives for the order: refund if not delivered, late-delivery coupon, the date your receipt is confirmed automatically (open a dispute before then if something is wrong), and free returns;
- a notification and a number on its toolbar icon when a deadline is close, a parcel is late, or tracking hasn't moved for 10 days.

![The Order Tracker page](images/order-tracker.png)

It's installed the same way as Cart Deal Finder: load its `Order-Tracker-for-AliExpress` folder with **Load unpacked**. Its README explains the rest. It never changes anything on AliExpress; to confirm receipt or open a dispute, use **Order details**.
