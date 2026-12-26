// ==UserScript==
// @name         LockerVault Epic Locker Importer
// @namespace    https://skycloudi.github.io/Fortnite/
// @version      1.2.0
// @description  Import owned Fortnite cosmetics into LockerVault using Epic Device Code login.
// @match        https://skycloudi.github.io/Fortnite/*
// @grant        GM_xmlhttpRequest
// @connect      account-public-service-prod.ol.epicgames.com
// @connect      fortnite-public-service-prod11.ol.epicgames.com
// @license      MIT
// @run-at       document-idle
// ==/UserScript==

// Epic Device Code flow and Fortnite QueryProfile request pattern are adapted
// from the MIT-licensed Fortnite.gg Locker Importer by ItsReepze:
// https://github.com/ItsReepze/fngg-locker-importer
// This independent script sends only cosmetic template IDs to the LockerVault
// page. It does not send Epic passwords, access tokens, or account credentials
// to LockerVault or any third-party server.

(function () {
  'use strict';

  if (window.top !== window.self || document.getElementById('lv-epic-importer')) return;

  window.postMessage({source:'lockervault-epic-helper',type:'READY'},location.origin);

  const EPIC = 'https://account-public-service-prod.ol.epicgames.com';
  const FORTNITE = 'https://fortnite-public-service-prod11.ol.epicgames.com';
  const CLIENT = 'OThmN2U0MmMyZTNhNGY4NmE3NGViNDNmYmI0MWVkMzk6MGEyNDQ5YTItMDAxYS00NTFlLWFmZWMtM2U4MTI5MDFjNGQ3';
  const LOGIN_INTERVAL = 3000;
  let accessToken = null;
  let accountId = null;
  let deviceCode = null;
  let pollTimer = null;
  let expiresAt = 0;
  let busy = false;

  const request = (method, url, headers = {}, data = null) => new Promise((resolve, reject) => {
    GM_xmlhttpRequest({
      method, url, headers, data,
      timeout: 25000,
      onload: r => {
        let parsed = {};
        try { parsed = JSON.parse(r.responseText || '{}'); } catch (_) {}
        resolve({ status: r.status, data: parsed });
      },
      onerror: () => reject(new Error('Network request failed')),
      ontimeout: () => reject(new Error('Request timed out'))
    });
  });

  const panel = document.createElement('section');
  panel.id = 'lv-epic-importer';
  panel.innerHTML = `
    <div class="lv-head"><b>LOCKERVAULT <span>EPIC SYNC</span></b><button id="lv-close" title="Hide">×</button></div>
    <p id="lv-status">Import your owned cosmetics directly from your Epic account.</p>
    <button id="lv-connect" class="lv-primary">Connect Epic Account</button>
    <button id="lv-import" class="lv-primary" disabled>Import Locker</button>
    <button id="lv-logout" class="lv-secondary" disabled>Disconnect</button>
    <small>Your Epic password is entered only on Epic's official website. The access token stays in this tab and is cleared after import.</small>`;
  const style = document.createElement('style');
  style.textContent = `
    #lv-epic-importer{display:none!important;position:fixed;z-index:2147483646;right:18px;bottom:18px;width:min(330px,calc(100vw - 36px));padding:16px;border:1px solid #34415d;border-radius:14px;background:#0c1220;color:#eef3ff;box-shadow:0 12px 45px #0009;font:14px/1.45 system-ui,sans-serif}
    #lv-epic-importer .lv-head{display:flex;align-items:center;justify-content:space-between;font-size:13px;letter-spacing:1px}
    #lv-epic-importer .lv-head span{color:#60a5fa}
    #lv-epic-importer p{color:#c0cbe0;min-height:40px}
    #lv-epic-importer button{cursor:pointer;border:0;border-radius:8px;padding:10px 12px;font-weight:650}
    #lv-epic-importer .lv-primary{display:block;width:100%;margin:8px 0;background:#2563eb;color:white}
    #lv-epic-importer .lv-secondary{width:100%;margin-top:4px;background:#263247;color:#e5e7eb}
    #lv-epic-importer button:disabled{opacity:.45;cursor:not-allowed}
    #lv-epic-importer #lv-close{background:transparent;color:#aab7cc;font-size:22px;padding:0 5px}
    #lv-epic-importer small{display:block;margin-top:12px;color:#91a0b9;font-size:11px}
    #lv-epic-importer.lv-hidden{display:none}`;
  document.head.append(style);
  document.body.append(panel);

  const $ = id => panel.querySelector('#' + id);
  const status = message => { $('lv-status').textContent = message; window.postMessage({source:'lockervault-epic-helper',type:'STATUS',message},location.origin); };
  const buttons = (connected, working = false) => {
    $('lv-connect').disabled = connected || working;
    $('lv-import').disabled = !connected || working;
    $('lv-logout').disabled = !connected || working;
  };
  $('lv-close').onclick = () => panel.classList.add('lv-hidden');

  async function startLogin() {
    if (busy) return;
    busy = true;
    const loginWindow = window.open('about:blank', '_blank');
    $('lv-connect').disabled = true;
    status('Contacting Epic Games…');
    try {
      const client = await request('POST', EPIC + '/account/api/oauth/token', {
        Authorization: 'Basic ' + CLIENT,
        'Content-Type': 'application/x-www-form-urlencoded'
      }, 'grant_type=client_credentials');
      if (client.status !== 200 || !client.data.access_token) throw new Error('Epic client authentication failed (' + client.status + ')');

      const device = await request('POST', EPIC + '/account/api/oauth/deviceAuthorization', {
        Authorization: 'Bearer ' + client.data.access_token,
        'Content-Type': 'application/x-www-form-urlencoded'
      }, 'prompt=login');
      if (device.status !== 200 || !device.data.device_code) throw new Error('Epic device authorization failed (' + device.status + ')');

      deviceCode = device.data.device_code;
      expiresAt = Date.now() + (Number(device.data.expires_in) || 600) * 1000;
      const verify = device.data.verification_uri_complete || device.data.verification_uri;
      if (loginWindow) { loginWindow.location.href = verify; } else { window.postMessage({source:'lockervault-epic-helper',type:'LOGIN_URL',url:verify},location.origin); }
      status('Epic sign-in opened. Approve access on Epic’s official website…');
      const loginLink = document.createElement('a');
      loginLink.href = verify;
      loginLink.target = '_blank';
      loginLink.rel = 'noopener';
      loginLink.textContent = 'Open Epic sign-in';
      loginLink.style.cssText = 'display:inline-block;margin-left:6px;color:#93c5fd;text-decoration:underline;font-weight:700';
      $('lv-status').append(' ', loginLink);
      pollTimer = setInterval(pollLogin, LOGIN_INTERVAL);
    } catch (e) {
      status(e.message || 'Could not start Epic sign-in.');
      buttons(false);
      busy = false;
    }
  }

  async function pollLogin() {
    if (Date.now() > expiresAt) {
      clearInterval(pollTimer); pollTimer = null; deviceCode = null;
      status('The Epic login code expired. Please connect again.');
      buttons(false); busy = false; return;
    }
    try {
      const r = await request('POST', EPIC + '/account/api/oauth/token', {
        Authorization: 'Basic ' + CLIENT,
        'Content-Type': 'application/x-www-form-urlencoded'
      }, 'grant_type=device_code&device_code=' + encodeURIComponent(deviceCode));
      if (r.status === 200 && r.data.access_token && r.data.account_id) {
        clearInterval(pollTimer); pollTimer = null;
        accessToken = r.data.access_token;
        accountId = r.data.account_id;
        deviceCode = null;
        status('Epic account verified. Reading your Fortnite locker automatically…');
        busy = false;
        await importLocker();
      } else if (r.data && /expired/i.test(r.data.errorCode || r.data.error || '')) {
        clearInterval(pollTimer); pollTimer = null; deviceCode = null;
        status('The Epic login code expired. Please connect again.');
        buttons(false); busy = false;
      } else if (r.status !== 400 && r.status !== 0) {
        status('Epic sign-in returned HTTP ' + r.status + '. Please try again.');
        clearInterval(pollTimer); pollTimer = null; buttons(false); busy = false;
      }
    } catch (_) {
      status('Waiting for Epic confirmation…');
    }
  }

  async function queryProfile(profileId) {
    const url = FORTNITE + '/fortnite/api/game/v2/profile/' + encodeURIComponent(accountId) +
      '/client/QueryProfile?profileId=' + encodeURIComponent(profileId) + '&rvn=-1';
    const r = await request('POST', url, {
      Authorization: 'Bearer ' + accessToken,
      'Content-Type': 'application/json'
    }, '{}');
    if (r.status !== 200) throw new Error('Fortnite profile request failed (' + r.status + ')');
    const profile = r.data && r.data.profileChanges && r.data.profileChanges[0] && r.data.profileChanges[0].profile;
    if (!profile || !profile.items) throw new Error('Epic returned an empty ' + profileId + ' profile.');
    return profile.items;
  }

  async function importLocker() {
    if (!accessToken || !accountId || busy) return;
    busy = true; buttons(true, true);
    $('lv-import').textContent = 'Importing…';
    status('Reading your Fortnite locker…');
    try {
      const [athena, commonCore] = await Promise.all([
        queryProfile('athena'),
        queryProfile('common_core').catch(() => ({}))
      ]);
      const seen = new Set();
      const items = [];
      for (const source of [athena, commonCore]) {
        for (const item of Object.values(source || {})) {
          const template = String(item && item.templateId || '');
          const separator = template.indexOf(':');
          if (separator < 0) continue;
          const id = template.slice(separator + 1);
          if (!id || seen.has(id.toLowerCase())) continue;
          seen.add(id.toLowerCase());
          items.push({ id });
        }
      }
      if (!items.length) throw new Error('No cosmetic items were found in the returned profiles.');
      status('Found ' + items.length.toLocaleString() + ' profile items. Matching them with the LockerVault catalogue…');
      window.postMessage({ source: 'lockervault-epic-importer', type: 'IMPORT_LOCKER', items }, location.origin);
      status('Locker data sent to this page. Check the import result in LockerVault.');
      accessToken = null; accountId = null;
      buttons(false);
      $('lv-connect').textContent = 'Connect Epic Account';
    } catch (e) {
      status(e.message || 'Locker import failed.');
      buttons(!!accessToken);
    } finally {
      busy = false;
      $('lv-import').textContent = 'Import Locker';
    }
  }

  function logout() {
    accessToken = null; accountId = null; deviceCode = null;
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = null;
    status('Disconnected. No Epic token is retained.');
    buttons(false);
  }

  const epicButton = document.getElementById('epicLoginBtn');
  if (epicButton) epicButton.addEventListener('click', startLogin);
  $('lv-connect').onclick = startLogin;
  $('lv-import').onclick = importLocker;
  $('lv-logout').onclick = logout;
  window.addEventListener('beforeunload', logout, { once: true });
})();
