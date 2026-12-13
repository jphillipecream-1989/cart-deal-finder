// background.js — service worker.
//  • perceptual hashes of product photos (AliExpress' image CDN doesn't let pages read pixels)
//  • watchlist timer: asks an open AliExpress tab to check prices (it has your session; this worker doesn't)
//  • price-drop notifications + toolbar badge
//  • opens the dashboard
importScripts('core.js');

// ---------------- image hashing ----------------
const cache = new Map(); // url -> Promise<hash|null>
const MAX_CACHE = 3000;
let active = 0;
const queue = [];

function limit(fn) {
  return new Promise((resolve) => {
    const run = async () => {
      active++;
      try { resolve(await fn()); } catch (e) { resolve(null); }
      finally { active--; if (queue.length) queue.shift()(); }
    };
    if (active < 6) run(); else queue.push(run);
  });
}

async function hashUrl(url) {
  const res = await fetch(url, { credentials: 'omit' });
  if (!res.ok) return null;
  const blob = await res.blob();
  const size = 64;
  const bmp = await createImageBitmap(blob, { resizeWidth: size, resizeHeight: size, resizeQuality: 'high' });
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(bmp, 0, 0);
  if (bmp.close) bmp.close();
  const px = ctx.getImageData(0, 0, size, size).data;
  const gray = new Float32Array(size * size);
  for (let i = 0, j = 0; i < px.length; i += 4, j++) gray[j] = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
  return self.ACDF.dhashFromGray(gray, size, size);
}

function getHash(url) {
  if (!url) return Promise.resolve(null);
  if (!cache.has(url)) {
    if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
    cache.set(url, limit(() => hashUrl(url)));
  }
  return cache.get(url);
}

// ---------------- dashboard ----------------
function openDashboard(tab) {
  chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') + (tab ? '#' + tab : '') });
}
chrome.action.onClicked.addListener(() => openDashboard('watchlist'));

// ---------------- watchlist timer ----------------
async function aliexpressTabs() {
  try { return await chrome.tabs.query({ url: ['https://*.aliexpress.com/*'] }); } catch (e) { return []; }
}

async function triggerWatch(force) {
  const tabs = await aliexpressTabs();
  for (const tab of tabs) {
    try { return await chrome.tabs.sendMessage(tab.id, { type: 'acdf-run-watch', force: !!force }); }
    catch (e) { /* tab without our script (still loading, discarded): try the next one */ }
  }
  return { noTab: true };
}

function ensureAlarm() {
  chrome.alarms.get('acdf-watch', a => { if (!a) chrome.alarms.create('acdf-watch', { periodInMinutes: 30, delayInMinutes: 1 }); });
}
chrome.runtime.onInstalled.addListener(details => {
  ensureAlarm();
  if (details.reason === 'install') openDashboard('help'); // first run: show the set-up checklist
});
chrome.runtime.onStartup.addListener(ensureAlarm);
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'acdf-watch') triggerWatch(false); }); // the tab decides whether it's due

// ---------------- notifications + badge ----------------
async function bumpBadge() {
  const { unseenDrops = 0 } = await chrome.storage.local.get('unseenDrops');
  const n = unseenDrops + 1;
  await chrome.storage.local.set({ unseenDrops: n });
  chrome.action.setBadgeBackgroundColor({ color: '#16a34a' });
  chrome.action.setBadgeText({ text: String(Math.min(n, 99)) });
}

chrome.notifications.onClicked.addListener(async id => {
  const key = 'notif:' + id;
  const { [key]: url } = await chrome.storage.session.get(key);
  if (url) chrome.tabs.create({ url });
  chrome.notifications.clear(id);
});

// ---------------- messages ----------------
const isAliImage = u => typeof u === 'string' && /^https:\/\/[a-z0-9.-]+\.(aliexpress-media\.com|alicdn\.com)\//i.test(u);
const isAliUrl = u => typeof u === 'string' && /^https:\/\/([a-z0-9-]+\.)*aliexpress\.com\//i.test(u);

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg.type !== 'string') return false;
  if (msg.type === 'acdf-hash' && Array.isArray(msg.urls)) {
    Promise.all(msg.urls.slice(0, 400).map(u => (isAliImage(u) ? getHash(u) : null))).then(hashes => sendResponse({ hashes }));
    return true;
  }
  if (msg.type === 'acdf-open-dashboard' || msg.type === 'acdf-open-options') { openDashboard(msg.tab || 'settings'); return false; }
  if (msg.type === 'acdf-watch-now') { triggerWatch(true).then(r => sendResponse(r)); return true; }
  if (msg.type === 'acdf-clear-badge') { chrome.storage.local.set({ unseenDrops: 0 }); chrome.action.setBadgeText({ text: '' }); return false; }
  if (msg.type === 'acdf-notify') {
    const url = isAliUrl(msg.url) ? msg.url : null;
    const id = String(msg.id || Date.now()).slice(0, 200);
    chrome.notifications.create(id, {
      type: 'basic', iconUrl: 'icons/icon128.png',
      title: String(msg.title || '').slice(0, 120), message: String(msg.message || '').slice(0, 200),
      contextMessage: String(msg.context || '').slice(0, 120), priority: 1
    });
    if (url) chrome.storage.session.set({ ['notif:' + id]: url });
    bumpBadge();
    return false;
  }
  return false;
});
