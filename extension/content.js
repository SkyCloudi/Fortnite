'use strict';
(() => {
  if (window.top !== window.self || window.__LOCKERVAULT_EXTENSION_READY__) return;
  window.__LOCKERVAULT_EXTENSION_READY__ = true;
  window.postMessage({ source: 'lockervault-epic-helper', type: 'READY' }, location.origin);
})();
