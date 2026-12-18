// SKA-DP-101 only. The standalone course, previews and every other IBM course stay unmeasured.
(() => {
  'use strict';
  const root = document.querySelector('#ibm-learning.dp');
  const origin = 'https://ibm.skunkworksacademy.com';
  const collectorOrigin = 'https://skunkworks-dp101-analytics.vercel.app';
  const base = '/storage-defender/';
  const slug = root?.dataset.page;
  const lessons = ['footprint','capacity','network','readiness','create','operations','expand','upgrade'];
  const path = base + (slug ? slug + '/' : '');
  if (window.top !== window || location.origin !== origin || location.pathname !== path ||
      !['','record','aws','connectivity',...lessons].includes(slug)) return;

  const stream = 'G-NWBW8HWEDR';
  const key = 'ska:dp101:analytics:v1';
  const completion = key + ':complete';
  const lifetime = 90 * 86400000;
  const prefix = 'skadp101';
  const panel = root.querySelector('#dp-privacy');
  if (!panel) return;
  const allow = panel.querySelector('#dp-allow');
  const deny = panel.querySelector('#dp-deny');
  const status = panel.querySelector('#dp-status');
  const note = root.querySelector('#dp-note');
  let frame, port, gtag, expiryTimer, loadTimer, cleanupFrame, cleanupTimer, hadCollector = false, sessionBlocked = false;
  const used = new Set();

  function preference() {
    if (sessionBlocked || navigator.globalPrivacyControl === true ||
        window.SkunkworksAnalyticsConsent === false) return {blocked:true};
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (typeof saved?.allowed === 'boolean' && Number.isSafeInteger(saved.until) &&
          saved.until > Date.now() && saved.until <= Date.now() + lifetime) return saved;
      if (saved !== null) localStorage.removeItem(key);
    } catch { return {blocked:true}; }
    return {};
  }

  function removeCleanup() {
    clearTimeout(cleanupTimer);
    cleanupFrame?.remove();
    cleanupFrame = undefined;
  }

  function clearCollector() {
    // Remove the tag first. A separate inert document clears only the collector's
    // own origin state. Never open this endpoint for an initially unconsented visit.
    if (!hadCollector || cleanupFrame) return;
    hadCollector = false;
    const target = document.createElement('iframe');
    cleanupFrame = target;
    target.setAttribute('sandbox','allow-scripts allow-same-origin');
    target.setAttribute('aria-hidden','true');
    target.tabIndex = -1;
    target.style.display = 'none';
    target.title = 'Clear course analytics';
    target.referrerPolicy = 'no-referrer';
    target.src = collectorOrigin + base + 'activity-clear.htm';
    target.addEventListener('load', () => { if (cleanupFrame === target) removeCleanup(); }, {once:true});
    cleanupTimer = setTimeout(() => { if (cleanupFrame === target) removeCleanup(); },5000);
    document.body.append(target);
  }

  function stop(clearCookies = true) {
    clearTimeout(expiryTimer);
    clearTimeout(loadTimer);
    port?.close();
    port = undefined;
    gtag = undefined;
    used.clear();
    if (frame) {
      frame.remove();
      frame = undefined;
    }
    if (!clearCookies) return;
    clearCollector();
    try { localStorage.removeItem(completion); } catch { /* Storage may be unavailable. */ }
    try {
      for (const cookie of document.cookie.split(';')) {
        const name = cookie.trim().split('=')[0];
        if (name.startsWith(prefix + '_')) {
          document.cookie = name + '=; Max-Age=0; Path=' + base + '; Secure; SameSite=Lax';
        }
      }
    } catch { /* Cookies may be disabled. The tag has already been removed. */ }
  }

  function track(action, once = false) {
    if (!gtag || (once && used.has(action))) return;
    if (!preference().allowed) { sync(); return; }
    if (once) used.add(action);
    gtag('event', action === 'page_view' ? action : 'dp101_' + action, {
      send_to:stream, course_id:'SKA-DP-101', course_page:slug || 'overview'
    });
  }

  // A separate-site collector cannot read the course cookie. Keep the approved
  // browser identifier in the parent, with the same opt-in lifetime and scope.
  function clientId(until) {
    const name = prefix + '_client';
    try {
      const saved = document.cookie.split(';').map(c => c.trim()).find(c => c.startsWith(name + '='));
      const id = saved?.slice(name.length + 1);
      if (/^\d{1,10}\.\d{1,10}$/.test(id || '')) return id;
      const fresh = [...crypto.getRandomValues(new Uint32Array(2))].join('.');
      document.cookie = name + '=' + fresh + '; Max-Age=' +
        Math.max(1, Math.floor((until-Date.now())/1000)) + '; Path=' + base + '; Secure; SameSite=Lax';
      return fresh;
    } catch { return undefined; } // Cookie restrictions must not interrupt learning.
  }

  function failed(target) {
    if (target !== frame) return;
    stop(false);
    note.textContent = 'Analytics could not load. Your course still works normally.';
  }

  function connect(target, queue) {
    if (target !== frame) return;
    if (!preference().allowed) { sync(); return; }
    const channel = new MessageChannel();
    port = channel.port1;
    // No window-level response handler and no course data in the handshake. Only
    // the port transferred to the sandbox's bootstrap can request the queued commands.
    port.onmessage = ({data}) => {
      if (target !== frame || port !== channel.port1) return;
      if (!preference().allowed) { sync(); return; }
      if (data === 'failed') { failed(target); return; }
      if (data !== 'tag-ready') return;
      clearTimeout(loadTimer);
      port.onmessage = null;
      gtag = (...args) => port.postMessage([args]);
      port.postMessage(queue);
      queue.length = 0;
    };
    // Transfer only the port, not the queue, to the exact dedicated origin.
    // Redirects to any other origin cannot receive the port or course commands.
    target.contentWindow.postMessage('dp101:connect', collectorOrigin, [channel.port2]);
  }

  function start(until) {
    // The fixed, dedicated origin contains no course data and is not the IBM origin.
    // Its own origin is needed for GA4; the sandbox still blocks top navigation,
    // forms, popups and downloads. The same-origin policy protects the course.
    removeCleanup();
    hadCollector = true;
    frame = document.createElement('iframe');
    frame.setAttribute('sandbox','allow-scripts allow-same-origin');
    frame.setAttribute('aria-hidden','true');
    frame.tabIndex = -1;
    frame.style.cssText = 'visibility:hidden;position:fixed;left:0;top:0;width:1px;height:1px;border:0;pointer-events:none';
    frame.title = 'Course analytics';
    frame.referrerPolicy = 'no-referrer';
    const queue = [];
    gtag = (...args) => queue.push(args);
    gtag('consent', 'default', {
      analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'
    });
    queue.push({'gtm.start': Date.now(), event:'gtm.js'});
    gtag('js', new Date());
    let referrer = '';
    try {
      const from = new URL(document.referrer);
      if (['www.skunkworksacademy.com','skunkworksacademy.com','learn.skunkworksacademy.com',
        'catalog.skunkworksacademy.com','ibm.skunkworksacademy.com','www.google.com',
        'www.google.co.za','www.bing.com','www.linkedin.com','github.com'].includes(from.hostname)) {
        referrer = 'https://' + from.hostname + '/';
      }
    } catch { /* No referring page. */ }
    gtag('config', stream, {
      send_page_view:false, page_location:origin + path, page_referrer:referrer,
      page_title:document.title, allow_google_signals:false, allow_ad_personalization_signals:false,
      client_id:clientId(until), cookie_prefix:prefix, cookie_domain:'none', cookie_path:base, cookie_update:false,
      cookie_flags:'SameSite=Lax;Secure', cookie_expires:Math.max(1,Math.floor((until-Date.now())/1000))
    });
    const target = frame;
    frame.addEventListener('load', e => connect(e.currentTarget, queue), {once:true});
    let firstLoad = true;
    frame.addEventListener('load', () => {
      if (firstLoad) { firstLoad = false; return; }
      if (target === frame) failed(target);
    });
    loadTimer = setTimeout(() => failed(target), 15000);
    frame.src = collectorOrigin + base + 'activity-frame.htm';
    document.body.append(frame);
    track('page_view');
    if (lessons.includes(slug)) track('lesson_view');
  }

  function sync() {
    clearTimeout(expiryTimer);
    const choice = preference();
    const on = choice.allowed === true;
    if (!on) stop();
    if (choice.until) expiryTimer = setTimeout(sync, Math.min(86400000, Math.max(1,choice.until-Date.now())));
    panel.hidden = false;
    status.textContent = on ? 'On' : choice.blocked ? 'Off by browser or privacy setting' : 'Off';
    allow.hidden = on || !!choice.blocked;
    deny.textContent = on ? 'Turn off analytics' : 'Keep off';
    panel.open = !choice.until && !choice.blocked;
    if (on && !frame) start(choice.until);
  }

  function choose(allowed) {
    if (allowed && preference().blocked) { sync(); return; }
    try {
      localStorage.setItem(key, JSON.stringify({allowed, until:Date.now()+lifetime}));
    } catch {
      sessionBlocked = true;
      try { localStorage.removeItem(key); } catch { /* unavailable */ }
    }
    sync();
    panel.querySelector('summary').focus({preventScroll:true});
    note.textContent = sessionBlocked ? 'Analytics is off on this page. The browser could not save your choice.' : '';
  }
  allow.addEventListener('click', () => choose(true));
  deny.addEventListener('click', () => choose(false));
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) sync();
  });
  window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
  // Keep frozen history entries from resuming a previously consented tag.
  window.addEventListener('pagehide', e => {
    if (e.persisted) stop(false);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !preference().allowed && frame) sync();
  });

  // Only fixed event names cross the boundary. Never serialise form fields, answers or receipts.
  for (const name of ['lab_attempt','lab_pass','quiz_attempt','quiz_pass','lesson_complete']) {
    root.addEventListener('dp:' + name, () => track(name));
  }
  // Two tabs can both observe the last two saved lessons. Claim the transition once.
  // The marker has the same lifetime as the explicit opt-in and carries no learner data.
  root.addEventListener('dp:course_complete', () => {
    if (!gtag || !preference().allowed) return;
    const claim = () => {
      const choice = preference();
      if (!choice.allowed || !gtag || !lessons.every(slug => {
        const value = JSON.parse(localStorage.getItem('ska:dp101:v1:' + slug));
        return value?.best === 3 && value.receipt;
      })) return;
      if (localStorage.getItem(completion) === String(choice.until)) return;
      localStorage.setItem(completion, String(choice.until));
      track('course_complete');
    };
    // Best effort on older browsers. Storage failure must never interfere with learning.
    try {
      if (navigator.locks) navigator.locks.request(completion, claim).catch(() => {});
      else claim();
    } catch { /* No persistent progress to count. */ }
  });
  root.addEventListener('dp:clear', () => {
    try { localStorage.removeItem(completion); } catch { /* No stored marker. */ }
  });
  root.addEventListener('submit', e => {
    const form = e.target;
    if (form.id === 'decision') {
      track('incident_attempt');
      if (form.hidden) track(root.querySelector('#check-status').classList.contains('passed')
        ? 'incident_resolved' : 'incident_documented');
    } else if (form.classList.contains('aws-case')) {
      track('incident_attempt');
      if (!form.querySelector('.case-proof').hidden) track('incident_resolved');
    } else if (form.id === 'connect-quiz') {
      track('quiz_attempt');
      if (root.querySelector('#connect-score').classList.contains('passed')) track('quiz_pass');
    }
  });
  const tools = [
    ['#sizing','sizing_used'], ['#fragments','fragments_used'], ['#storage','storage_used'],
    ['#support','support_guide_used'], ['#aws-plan','aws_planner_used']
  ];
  function measureTool(e) {
    if (!e.target.closest('input,select,button')) return;
    for (const [selector, name] of tools) {
      if (e.target.closest(selector)) track(name, true);
    }
  }
  root.addEventListener('change', measureTool);
  root.addEventListener('click', e => {
    const target = e.target.closest('a,button');
    if (!target) return;
    if (target.matches('[data-resume]')) track('start_or_resume');
    else if (target.matches('a[download]')) track('workbook_click');
    else if (target.matches('#export')) track('record_export');
    else if (target.matches('#inspect-log[aria-expanded="true"]')) track('trace_open');
    else if (target.matches('a[href*="/course-registration/"]')) track('enquiry_click');
    else if (target.matches('.sources a')) track('reference_click');
    else measureTool(e);
  });
  sync();
})();
