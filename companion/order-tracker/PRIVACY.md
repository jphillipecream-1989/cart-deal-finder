# Privacy Policy — Order Tracker for AliExpress (Cart Deal Finder add-on)

_Last updated: December 2026_

**The short version:** this add-on doesn't collect, sell or send your data anywhere. It has no servers and no analytics. What it stores stays in your own browser.

## What the add-on accesses

- **Your AliExpress orders that are being processed or shipped.** The add-on reads them from AliExpress in your own AliExpress tab, using your existing session, with the same requests AliExpress' Orders, Order details and Tracking pages make. Requests go **only to AliExpress**.
- **Parcel tracking** for those orders, from the same tracking page data.

## What is stored, and where

| Data | Where | Why |
|---|---|---|
| Your active orders: order number, date, status, store name, total, product titles, images and variants, tracking number, delivery estimate, tracking events, and AliExpress' service deadlines | `chrome.storage.local`, on this computer only | The Orders page and reminders |
| Which reminders were already shown | `chrome.storage.local`, on this computer only | So a reminder isn't repeated |
| Settings | `chrome.storage.sync`, synced by Chrome if Chrome sync is on | Your preferences |

**Never stored:** delivery addresses, names, phone numbers or any payment information. The tracking data AliExpress returns includes the receiver's details; the add-on discards that part.

Orders drop off the list once they are no longer being processed or shipped. Removing the add-on deletes everything it stored.

## What is never done

- No data is sent to the developer or any third party.
- No tracking, analytics, advertising or affiliate links.
- The add-on never confirms receipt, opens disputes, places orders or changes anything on AliExpress.

## Permissions

| Permission | Why |
|---|---|
| `storage` | Keep your orders, reminders and settings |
| `alarms` | Hourly timer that asks an open AliExpress tab to check your orders when due |
| `notifications` | Remind you before a deadline, or when a parcel is late |
| Access to `*.aliexpress.com` | Read your orders, order details and tracking from your AliExpress tab |

## Contact

Questions: open an issue on the project's page.
