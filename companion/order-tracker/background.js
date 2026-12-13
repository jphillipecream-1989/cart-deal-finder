// background.js — Order Tracker service worker: hourly nudge to an open AliExpress tab (it has your
// session; this worker doesn't), notifications, toolbar badge, and opening the Orders page.
function openPage(hash) {
  chrome.tabs.create({ url: chrome.runtime.getURL('orders.html') + (hash ? '#' + hash : '') });
}
chrome.action.onClicked.addListener(() => openPage('orders'));

async function refreshViaTab(force) {
  let tabs = [];
  try { tabs = await chrome.tabs.query({ url: ['https://*.aliexpress.com/*'] }); } catch (e) { /* none */ }
  for (const tab of tabs) {
    try { return await chrome.tabs.sendMessage(tab.id, { type: 'aot-refresh', force: !!force }); }
    catch (e) { /* tab without our script yet: try the next */ }
  }
  return { noTab: true };
}

function ensureAlarm() {
  chrome.alarms.get('aot-refresh', a => { if (!a) chrome.alarms.create('aot-refresh', { periodInMinutes: 60, delayInMinutes: 2 }); });
}
chrome.runtime.onInstalled.addListener(d => { ensureAlarm(); if (d.reason === 'install') openPage('help'); });
chrome.runtime.onStartup.addListener(ensureAlarm);
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'aot-refresh') refreshViaTab(false); });

chrome.notifications.onClicked.addListener(async id => {
  const map = (await chrome.storage.session.get('urls')).urls || {};
  if (map[id]) chrome.tabs.create({ url: map[id] });
  chrome.notifications.clear(id);
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg) return false;
  if (msg.type === 'aot-refresh-now') { refreshViaTab(true).then(sendResponse); return true; }
  if (msg.type === 'aot-notify') {
    chrome.notifications.create(msg.id, { type: 'basic', iconUrl: 'icons/icon128.png', title: msg.title, message: msg.message || '', priority: 1 });
    chrome.storage.session.get('urls').then(v => {
      const urls = (v && v.urls) || {};
      urls[msg.id] = msg.url;
      const keys = Object.keys(urls); if (keys.length > 50) delete urls[keys[0]];
      chrome.storage.session.set({ urls });
    });
    return false;
  }
  if (msg.type === 'aot-badge') {
    chrome.action.setBadgeBackgroundColor({ color: '#d97706' });
    chrome.action.setBadgeText({ text: msg.n ? String(msg.n) : '' });
    return false;
  }
  return false;
});
