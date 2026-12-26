'use strict';

const ALLOWED_HOSTS = new Set([
  'account-public-service-prod.ol.epicgames.com',
  'fortnite-public-service-prod11.ol.epicgames.com'
]);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'LOCKERVAULT_EPIC_REQUEST') return;
  (async () => {
    try {
      const url = new URL(message.url);
      if (!ALLOWED_HOSTS.has(url.hostname)) throw new Error('Blocked request host.');
      if (!['POST'].includes(message.method)) throw new Error('Unsupported request method.');
      const response = await fetch(url.href, {
        method: 'POST',
        headers: message.headers || {},
        body: message.body ?? '',
        cache: 'no-store',
        credentials: 'omit'
      });
      const text = await response.text();
      let data = {};
      try { data = JSON.parse(text || '{}'); } catch {}
      sendResponse({ ok: true, status: response.status, data });
    } catch (error) {
      sendResponse({ ok: false, error: error?.message || 'Network request failed.' });
    }
  })();
  return true;
});
