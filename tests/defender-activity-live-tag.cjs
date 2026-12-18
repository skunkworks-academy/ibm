'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const collectorConfig = require('../scripts/defender-collector-vercel.json');
function collectorHeaders(url) {
  return Object.fromEntries(collectorConfig.headers
    .filter(rule=>rule.source.endsWith(':path*') || rule.source===url.pathname)
    .flatMap(rule=>rule.headers.map(h=>[h.key.toLowerCase(),h.value])));
}

// Exercise the published GTM/GA4 JavaScript against staged course bytes, never
// against the live learning site. Only approved HTTPS script downloads leave the
// test browser; every collection attempt is intercepted before delivery.
module.exports = async function testLiveTag(browser, site) {
  const origin = 'https://ibm.skunkworksacademy.com';
  const hub = origin + '/storage-defender/';
  const collector = 'https://skunkworks-dp101-analytics.vercel.app';
  const tagOrigin = 'https://www.googletagmanager.com';
  const container = 'GTM-N9K723H8';
  const stream = 'G-NWBW8HWEDR';
  const key = 'ska:dp101:analytics:v1';
  const context = await browser.newContext({locale:'en-ZA',serviceWorkers:'block',viewport:{width:390,height:900}});
  context.setDefaultTimeout(15000);
  const scriptReads = [], scriptErrors = [], hits = [], unexpected = [];
  let withdrawn = false;
  const page = await context.newPage();
  const runtimeErrors = [], failedRequests = [];
  page.on('pageerror', error=>runtimeErrors.push(error.message.slice(0,200).replace(/PRIVATE_\w+/g,'[sentinel]')));
  page.on('requestfailed', req=>{
    const url = new URL(req.url());
    if (url.hostname.includes('google-analytics') || url.hostname.includes('googletagmanager')) failedRequests.push(url.hostname+url.pathname+': '+req.failure()?.errorText);
  });
  // Do not expose arbitrary request payloads in CI logs.
  const isAnalyticsHost = hostname => /(^|\.)(google-analytics\.com|analytics\.google\.com|googletagmanager\.com)$/.test(hostname);
  const isCollector = url => url.protocol === 'https:' && isAnalyticsHost(url.hostname) && ['/g/collect','/collect'].includes(url.pathname);
  await context.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === collector && ['/storage-defender/activity-frame.htm','/storage-defender/activity-clear.htm'].includes(url.pathname)) {
      return route.fulfill({path:path.join(site,url.pathname),headers:collectorHeaders(url)});
    }
    if (url.origin === origin && url.pathname.startsWith('/storage-defender/') &&
        /^\/storage-defender\/[a-z0-9/.-]*$/.test(url.pathname) &&
        !url.pathname.split('/').includes('..')) {
      return route.fulfill({path:path.join(site,url.pathname,url.pathname.endsWith('/')?'index.html':'')});
    }
    // Never forward a request body, cookies, referrer, arbitrary script path or redirect.
    const id = url.searchParams.get('id');
    const approvedScript = url.origin === tagOrigin && req.method() === 'GET' &&
      req.resourceType() === 'script' &&
      ((url.pathname === '/gtm.js' && id === container) ||
       (['/gtag/js','/gtag/destination'].includes(url.pathname) && id === stream)) &&
      !/PRIVATE_/i.test(decodeURIComponent(url.href));
    if (approvedScript) {
      scriptReads.push({path:url.pathname,id});
      try {
        // Node fetch has no browser cookie jar. No browser request headers, referrer,
        // request body, Set-Cookie or redirect are forwarded.
        const response = await fetch(url.href,{redirect:'error',credentials:'omit',
          signal:AbortSignal.timeout(10000),
          headers:{accept:'*/*','user-agent':req.headers()['user-agent'] || 'Mozilla/5.0'}});
        if (!response.ok) throw new Error('HTTP '+response.status);
        return route.fulfill({status:200,contentType:'application/javascript',
          body:Buffer.from(await response.arrayBuffer())});
      } catch (error) {
        scriptErrors.push(url.pathname+': '+error.message.split('\n')[0]);
        return route.abort();
      }
    }
    if (isCollector(url)) {
      const base = new URLSearchParams(url.search);
      // GA4 may batch multiple event lines in a POST body.
      const lines = req.postData()?.split('\n').filter(Boolean) || [];
      for (const line of lines.length ? lines : ['']) {
        const params = new URLSearchParams(base);
        for (const [name,value] of new URLSearchParams(line)) params.set(name,value);
        hits.push({host:url.hostname,params,containsPrivate:/PRIVATE_/i.test([...params.values()].join(' ')),
          revoked:withdrawn});
      }
      return route.fulfill({status:204,headers:{'access-control-allow-origin':'*'}});
    }
    // Flag any other Google collection or tag request (including advertising), but
    // ordinary Academy shell requests are intentionally blocked without failing CI.
    if (isAnalyticsHost(url.hostname) || /(^|\.)(doubleclick\.net|googleadservices\.com)$/.test(url.hostname) ||
        (/(^|\.)google\.[a-z.]+$/.test(url.hostname) && req.resourceType() !== 'stylesheet')) {
      unexpected.push(url.hostname+url.pathname);
    }
    return route.abort();
  });
  async function waitForEvent(name, coursePage) {
    const deadline = Date.now()+30000;
    while (Date.now()<deadline && !scriptErrors.length) {
      const hit = hits.find(h=>h.params.get('en')===name && h.params.get('ep.course_page')===coursePage);
      if (hit) return hit.params;
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    throw new Error('Real-tag delivery missing: '+name+' / '+coursePage+
      '; scripts='+JSON.stringify(scriptReads)+'; errors='+JSON.stringify(scriptErrors)+
      '; observed events='+JSON.stringify(hits.map(h=>h.params.get('en')))+
      '; other destinations='+JSON.stringify(unexpected)+'; runtime='+JSON.stringify(runtimeErrors)+'; failed requests='+JSON.stringify(failedRequests));
  }
  try {
    await page.goto(hub+'?utm_source=PRIVATE_QUERY#PRIVATE_FRAGMENT',{referer:'https://www.skunkworksacademy.com/PRIVATE_REFERRER'});
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.value='PRIVATE_INPUT';
      document.body.prepend(input);
      localStorage.setItem('ska:dp101:v1:network',JSON.stringify({best:0,receipt:'PRIVATE_RECEIPT'}));
      document.cookie='learner=PRIVATE_COOKIE; Path=/storage-defender/; Secure';
    });
    assert.equal(scriptReads.length,0,'No tag script before explicit consent');
    assert.equal(hits.length,0,'No collection before explicit consent');
    await page.click('#dp-allow');
    const view = await waitForEvent('page_view','overview');
    assert.equal(view.get('dl'),hub);
    const cid = view.get('cid');
    assert.match(cid || '',/^\d+\.\d+$/);
    assert.ok((await context.cookies()).some(c=>c.name==='skadp101_client' && c.value===cid));
    await page.click('[data-label="D2"]');
    await waitForEvent('dp101_fragments_used','overview');
    await page.goto(hub+'network/');
    const lesson = await waitForEvent('dp101_lesson_view','network');
    assert.equal(lesson.get('dl'),hub+'network/');
    assert.equal(lesson.get('cid'),cid,'Course client ID stable across consented navigation');
    // Finish all positive assertions before withdrawal; the only new action afterward
    // is an event emitted on the trusted course root, which must not reach the tag.
    await page.click('#dp-privacy summary');
    await page.click('#dp-deny');
    withdrawn = true;
    await page.waitForSelector('iframe[title="Course analytics"]',{state:'detached'});
    await page.waitForSelector('iframe[title="Clear course analytics"]',{state:'detached'});
    await page.evaluate(()=>document.querySelector('#ibm-learning.dp').dispatchEvent(new Event('dp:quiz_attempt')));
    await page.waitForTimeout(1000);
    assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).allowed,key),false);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ska:dp101:v1:network')).receipt),'PRIVATE_RECEIPT');
    assert.ok(!(await context.cookies()).some(c=>c.name.startsWith('skadp101_')));
    assert.ok(!(hits.some(h=>h.revoked && h.params.get('en')==='dp101_quiz_attempt')));
    const readsAfterWithdrawal = scriptReads.length;
    await page.reload();
    await page.waitForTimeout(500);
    assert.equal(scriptReads.length,readsAfterWithdrawal,'Denied preference survives reload');
    assert.equal(await page.locator('iframe[title="Course analytics"]').count(),0);
    assert.deepEqual(scriptErrors,[]);
    assert.deepEqual(unexpected,[],'Unexpected tag or advertising destination');
    assert.ok(scriptReads.some(s=>s.id===container),'Actual approved GTM loader requested');
    assert.ok(hits.length>=3);
    for (const hit of hits) {
      assert.equal(hit.params.get('tid'),stream,'Only the approved stream');
      assert.equal(hit.containsPrivate,false,'No private sentinel in collection parameters');
      assert.ok(!hit.params.has('uid'),'No account or learner user ID');
      assert.ok(!hit.params.has('ep.receipt'),'No receipt field');
      const name = hit.params.get('en') || '';
      if (name === 'page_view' || name.startsWith('dp101_')) {
        assert.equal(hit.params.get('ep.course_id'),'SKA-DP-101');
        assert.ok([hub,hub+'network/'].includes(hit.params.get('dl')));
      }
    }
    assert.equal(hits.filter(h=>h.params.get('en')==='page_view' && h.params.get('dl')===hub).length,1);
    assert.equal(hits.filter(h=>h.params.get('en')==='page_view' && h.params.get('dl')===hub+'network/').length,1);
    console.log('PASS DP-101 actual GTM/GA4 collection intercepted: '+hits.length+
      ' request events; destination, page and event scope, client continuity and withdrawal verified; zero hits forwarded');
  } finally { await context.close(); }
};
