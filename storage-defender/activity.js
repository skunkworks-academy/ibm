// SKA-DP-101 analytics is retired. Keep this old URL as a cleanup-only migration
// for returning learners and cached course documents. Never load a collector.
(() => {
  'use strict';
  const base = '/storage-defender/';
  const root = document.querySelector('#ibm-learning.dp');
  const slug = root?.dataset.page;
  if (window.top !== window || location.origin !== 'https://ibm.skunkworksacademy.com' ||
      !['','record','aws','connectivity','footprint','capacity','network','readiness','create','operations','expand','upgrade'].includes(slug) ||
      location.pathname !== base + (slug ? slug + '/' : '')) return;

  function cleanup() {
    // Removing the old affirmative preference also notifies any other open
    // same-origin course tab running the legacy storage-event listener.
    try {
      localStorage.removeItem('ska:dp101:analytics:v1');
      localStorage.removeItem('ska:dp101:analytics:v1:complete');
    } catch { /* Storage denial must not affect learning. */ }
    try {
      // The previous implementation used host-only, course-path cookies.
      for (const cookie of document.cookie.split(';')) {
        const name = cookie.trim().split('=')[0];
        if (/^skadp101_[A-Za-z0-9_-]+$/.test(name)) {
          document.cookie = name + '=; Max-Age=0; Path=' + base + '; Secure; SameSite=Lax';
        }
      }
    } catch { /* No network or analytics fallback. */ }
  }
  cleanup();
  window.addEventListener('pageshow', event => { if (event.persisted) cleanup(); });
})();
