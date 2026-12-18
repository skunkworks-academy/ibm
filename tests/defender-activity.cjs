'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const collectorConfig = require('../scripts/defender-collector-vercel.json');
function collectorHeaders(url) {
  return Object.fromEntries(collectorConfig.headers
    .filter(rule=>rule.source.endsWith(':path*') || rule.source===url.pathname)
    .flatMap(rule=>rule.headers.map(h=>[h.key.toLowerCase(),h.value])));
}

// Serve the staged files at their canonical origin. Block all real analytics and shell traffic.
async function testActivity(browser, site) {
  const hub = 'https://ibm.skunkworksacademy.com/storage-defender/';
  const collector = 'https://skunkworks-dp101-analytics.vercel.app';
  const stream = 'G-NWBW8HWEDR';
  const key = 'ska:dp101:analytics:v1';
  require('./defender-activity-bridge.cjs')(path.join(site,'storage-defender'));
  for (const locale of ['en-ZA','en-GB','de-DE','en-US']) {
    const context = await browser.newContext({locale, serviceWorkers:'block', viewport:{width:390,height:900}});
    context.setDefaultTimeout(10000);
    let tags = 0, frames = 0, cleanups = 0;
    const deliveries = [];
    let delayTag, tagStarted;
    const errors = [];
    context.on('page', page => page.on('pageerror', e => errors.push(e.message)));
    await context.route('**/*', async r => {
      const url = new URL(r.request().url());
      if (url.href === 'https://www.googletagmanager.com/gtm.js?id=GTM-N9K723H8') {
        const tagIndex = ++tags;
        if (delayTag) { tagStarted?.(tagIndex); await delayTag; }
        return r.fulfill({contentType:'application/javascript', body:
          `// Execute with the exact privileges of a real third-party tag.
          const probes = {
            parentDOM: () => parent.document.querySelector('input').value,
            parentStorage: () => parent.localStorage.getItem('ska:dp101:v1:network'),
            parentCookie: () => parent.document.cookie,
            parentLocation: () => parent.location.href
          };
          window.isolation = Object.fromEntries(Object.entries(probes).map(([k,probe]) => {
            try { probe(); return [k,'accessible']; } catch (e) { return [k,e.name]; }
          }));
          window.isolation.frameElement = frameElement === null;
          window.isolation.origin = self.origin;
          // The dedicated collector may use its own partitioned state, but must
          // never see the course's stored input or cookies.
          try { window.isolation.learnerStorage = localStorage.getItem('ska:dp101:v1:network'); localStorage.setItem('dp101:probe','collector-only'); }
          catch { window.isolation.learnerStorage = null; }
          try { window.isolation.learnerCookie = document.cookie.includes('PRIVATE_COOKIE'); document.cookie = 'skadp101_probe=collector-only; Path=/storage-defender/; Secure; SameSite=None; Partitioned'; }
          catch { window.isolation.learnerCookie = false; }
          // A synthetic collector exercises actual cross-frame delivery, not Google's tag.
          const push = dataLayer.push.bind(dataLayer);
          dataLayer.push = function (...items) {
            for (const item of items) {
              if (item[0] !== 'event') continue;
              const url = new URL('https://www.google-analytics.com/g/collect');
              url.searchParams.set('test_tag',String(${tagIndex}));
              url.searchParams.set('tid',item[2].send_to);
              url.searchParams.set('en',item[1]);
              url.searchParams.set('params',JSON.stringify(item[2]));
              fetch(url,{mode:'no-cors'}).catch(()=>{});
            }
            return push(...items);
          };`});
      }
      if (url.origin === 'https://www.google-analytics.com' && url.pathname === '/g/collect') {
        deliveries.push(Object.fromEntries(url.searchParams));
        return r.fulfill({status:204});
      }
      if (url.origin === collector && ['/storage-defender/activity-frame.htm','/storage-defender/activity-clear.htm'].includes(url.pathname)) {
        if (url.pathname.endsWith('activity-frame.htm')) frames++;
        else cleanups++;
        return r.fulfill({path:path.join(site,url.pathname),headers:collectorHeaders(url)});
      }
      if (!url.href.startsWith(hub) || !/^\/storage-defender\/[a-z0-9/.-]*$/.test(url.pathname)) return r.abort();
      const file = path.join(site, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
      return r.fulfill({path:file});
    });
    const page = await context.newPage();
    // Playwright evaluates in the child context. The parent page cannot inspect it.
    const frame = async (tab = page) => {
      const element = await tab.waitForSelector('iframe[title="Course analytics"]',{state:'attached'});
      return element.contentFrame();
    };
    const queue = async (tab = page) => (await frame(tab)).evaluate(() =>
      [...(window.dataLayer || [])].map(item => item.event ? [item.event] : [...item]));
    const events = async (tab = page) => (await queue(tab)).filter(a=>a[0]==='event').map(a=>a[1]);
    const ready = async (tab = page) => (await frame(tab)).waitForFunction(() =>
      window.dataLayer?.some(item=>item[1]==='page_view'));
    const expectEvents = async (expected, tab = page) => {
      await (await frame(tab)).waitForFunction(expected =>
        window.dataLayer?.filter(item=>item[0]==='event').length >= expected.length,expected);
      assert.deepEqual(await events(tab),expected);
    };
    const checkIsolation = async () => {
      assert.equal(await page.locator('iframe[title="Course analytics"]').getAttribute('sandbox'),'allow-scripts allow-same-origin');
      assert.equal(await page.evaluate(() => {
        try { return document.querySelector('iframe[title="Course analytics"]').contentWindow.document ? 'accessible' : 'empty'; }
        catch (e) { return e.name; }
      }),'SecurityError');
      const result = await (await frame()).evaluate(()=>window.isolation);
      for (const name of ['parentDOM','parentStorage','parentCookie','parentLocation']) assert.equal(result[name],'SecurityError',name);
      assert.equal(result.frameElement,true);
      assert.equal(result.origin,collector);
      assert.equal(result.learnerStorage,null);
      assert.equal(result.learnerCookie,false);
    };
    try {
      // A direct visit must not load the collector, even though the file is public.
      await page.goto(collector+'/storage-defender/activity-frame.htm');
      assert.equal(tags,0);
      await page.goto(hub+'activity-frame.htm');
      assert.equal(tags,0);
      await page.goto(hub+'?utm_source=PRIVATE_SOURCE#PRIVATE_FRAGMENT');
      const initialFrames = frames;
      await page.evaluate(() => {
        localStorage.setItem('ska:dp101:v1:network',JSON.stringify({best:0,receipt:'PRIVATE_RECEIPT'}));
        document.cookie = 'learner=PRIVATE_COOKIE; Path=/storage-defender/; Secure';
      });
      assert.ok(await page.isVisible('#dp-allow'));
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key), null);
      assert.equal(frames,initialFrames);
      assert.equal(cleanups,0);
      await page.click('#dp-deny');
      await page.reload();
      await page.click('[data-label="D1"]');
      assert.equal(tags,0);
      assert.equal(frames,initialFrames);
      await page.evaluate(() => {
        const sentinel = document.createElement('input');
        sentinel.type = 'hidden';
        sentinel.value = 'PRIVATE_INPUT';
        document.body.prepend(sentinel);
      });
      await page.click('#dp-privacy summary');
      await page.locator('#dp-allow').press('Enter');
      await ready();
      assert.equal(tags,1);
      await checkIsolation();
      assert.deepEqual((await queue()).slice(0,4).map(item=>item[0]),['consent','gtm.js','js','config']);
      await expectEvents(['page_view']);
      const config = (await queue()).find(a=>a[0]==='config');
      assert.ok((await queue()).filter(row=>row[0]==='event').every(row=>row[2].send_to===stream));
      assert.equal(config[1],stream);
      assert.equal(config[2].page_location,hub);
      assert.equal(config[2].send_page_view,false);
      assert.equal(config[2].allow_google_signals,false);
      assert.equal(config[2].cookie_domain,'none');
      assert.equal(config[2].cookie_path,'/storage-defender/');
      const client = config[2].client_id;
      assert.match(client,/^\d+\.\d+$/);
      assert.ok((await context.cookies()).some(c=>c.name==='skadp101_client' && c.value===client &&
        c.path==='/storage-defender/' && c.secure && c.sameSite==='Lax' && c.expires<=Date.now()/1000+90*86400));
      assert.ok(config[2].cookie_expires<=90*86400);
      assert.equal((await queue())[0][2].ad_storage,'denied');
      await page.click('[data-label="D2"]');
      await page.click('[data-label="D3"]');
      await expectEvents(['page_view','dp101_fragments_used']);
      assert.ok(!JSON.stringify(await queue()).includes('PRIVATE_'));
      if (locale === 'en-ZA') {
        await page.evaluate(() => {
          for (const slug of ['footprint','network','readiness','create','operations','expand','upgrade']) {
            localStorage.setItem('ska:dp101:v1:'+slug,JSON.stringify({best:3,receipt:'PRIVATE_RECEIPT'}));
          }
        });
        await page.goto(hub+'capacity/',{referer:'https://www.skunkworksacademy.com/PRIVATE_REFERRER'});
        await ready();
        await checkIsolation();
        assert.equal((await queue()).find(a=>a[0]==='config')[2].client_id,client);
        await expectEvents(['page_view','dp101_lesson_view']);
        for (const [i,n] of [1,2,0].entries()) await page.check('#quiz [name=q'+(i+1)+'][value="'+n+'"]');
        await page.click('#quiz button');
        await page.fill('#days','16');
        await page.fill('#budget','36');
        await page.click('#sim button');
        assert.ok(!(await events()).includes('dp101_course_complete'));
        await page.fill('#days','15');
        await page.click('#sim button');
        await page.click('#quiz button');
        // Completion is dispatched under a lock; the later quiz submission travels
        // over the asynchronous port independently. Wait for both before counting.
        await (await frame()).waitForFunction(()=>window.dataLayer.some(item=>item[1]==='dp101_course_complete') &&
          window.dataLayer.filter(item=>item[1]==='dp101_quiz_pass').length>=2);
        const recorded = await events();
        for (const name of ['lab_pass','lesson_complete','course_complete']) {
          assert.equal(recorded.filter(k=>k==='dp101_'+name).length,1,name);
        }
        assert.equal(recorded.filter(e=>e==='dp101_lab_attempt').length,2);
        assert.equal(recorded.filter(e=>e==='dp101_quiz_pass').length,2);
        assert.ok(recorded.includes('dp101_quiz_attempt'));
        // Reproduce concurrent observations of the same transition behind one lock.
        const peer = await context.newPage();
        await peer.goto(hub+'upgrade/');
        await ready(peer);
        await peer.evaluate(k=>localStorage.removeItem(k+':complete'),key);
        await Promise.all([page,peer].map(tab=>tab.evaluate(async k=>{
          document.querySelector('main').dispatchEvent(new Event('dp:course_complete'));
          await navigator.locks.request(k+':complete',()=>{});
        },key)));
        // Wait for asynchronous channel delivery in whichever tab won the lock.
        await Promise.race([page,peer].map(async tab => (await frame(tab)).waitForFunction(
          n=>window.dataLayer.filter(item=>item[1]==='dp101_course_complete').length===n,tab===page?2:1)));
        const simultaneous = await Promise.all([page,peer].map(async tab =>
          (await events(tab)).filter(e=>e==='dp101_course_complete').length));
        assert.equal(simultaneous[0]+simultaneous[1],2); // Original completion plus one new transition.
        await peer.close();
        assert.ok(!JSON.stringify(await queue()).includes('PRIVATE_'));
        await page.reload();
        await ready();
        await expectEvents(['page_view','dp101_lesson_view']);
        await page.goto(hub+'connectivity/');
        await ready();
        await page.selectOption('#ticket','isolated');
        await page.click('#inspect-log');
        await page.selectOption('#cause','isolated');
        await page.selectOption('#remedy','isolated');
        await page.click('#decision button');
        await expectEvents(['page_view','dp101_trace_open','dp101_incident_attempt','dp101_incident_documented']);
        assert.doesNotMatch(JSON.stringify(await queue()), /10\.0\.1\.3|isolated|LAB-08/);
        await page.goto(hub+'aws/');
        await ready();
        const incident = page.locator('.aws-case').first();
        await incident.locator('input').nth(1).check();
        await incident.locator('button').click();
        await expectEvents(['page_view','dp101_incident_attempt','dp101_incident_resolved']);
        await page.goto(hub+'record/');
        await page.locator('details:has(#clear) summary').click();
        await page.click('#clear');
        assert.equal(await page.evaluate(k=>localStorage.getItem(k+':complete'),key),null);
      }

      // Intercepted network traffic is synthetic and never sent to the live property.
      await page.waitForTimeout(100);
      assert.ok(deliveries.length>0);
      assert.ok(deliveries.every(d=>d.tid===stream && d.params && !/PRIVATE_|receipt|isolated|LAB-08/.test(d.params)));
      assert.ok(deliveries.some(d=>d.en==='page_view' && JSON.parse(d.params).course_id==='SKA-DP-101'));
      assert.ok(deliveries.some(d=>d.en==='dp101_fragments_used'));
      const progressBefore = await page.evaluate(() => {
        const progress = JSON.stringify({best:3,receipt:'PRIVATE_RECEIPT'});
        localStorage.setItem('ska:dp101:v1:network',progress);
        return progress;
      });
      const other = await context.newPage();
      await other.goto(hub+'operations/');
      await ready(other);
      await other.click('#dp-privacy summary');
      await other.click('#dp-deny');
      await page.waitForSelector('iframe[title="Course analytics"]',{state:'detached'});
      await page.waitForSelector('iframe[title="Clear course analytics"]',{state:'detached'});
      await other.waitForSelector('iframe[title="Course analytics"]',{state:'detached'});
      await other.waitForSelector('iframe[title="Clear course analytics"]',{state:'detached'});
      assert.ok(cleanups>0);
      assert.deepEqual((await context.cookies()).filter(c=>c.name.startsWith('skadp101_')).map(c=>({name:c.name,domain:c.domain,path:c.path,partitionKey:c.partitionKey})),[]);
      assert.equal(await page.evaluate(()=>localStorage.getItem('ska:dp101:v1:network')),progressBefore);
      assert.ok((await context.cookies()).some(c=>c.name==='learner' && c.value==='PRIVATE_COOKIE'));
      await other.close();
      // Hold the tag response and change the preference without delivering a storage event.
      let release;
      delayTag = new Promise(resolve=>{release=resolve;});
      await page.click('#dp-privacy summary');
      const waiting = page.waitForRequest('https://www.googletagmanager.com/gtm.js?id=GTM-N9K723H8');
      const started = new Promise(resolve=>{tagStarted=resolve;});
      await page.click('#dp-allow');
      await waiting;
      const pendingTag = await started;
      assert.deepEqual(await queue(),[]);
      // A spoofed window-level response cannot release the queued events.
      await page.evaluate(()=>window.postMessage('tag-ready','*'));
      assert.deepEqual(await queue(),[]);
      await page.evaluate(k=>localStorage.removeItem(k),key);
      release();
      await page.waitForSelector('iframe[title="Course analytics"]',{state:'detached'});
      await page.waitForSelector('iframe[title="Clear course analytics"]',{state:'detached'});
      assert.ok(cleanups>0);
      assert.deepEqual((await context.cookies()).filter(c=>c.name.startsWith('skadp101_')).map(c=>({name:c.name,domain:c.domain,path:c.path,partitionKey:c.partitionKey})),[]);
      assert.ok(!deliveries.some(d=>Number(d.test_tag)===pendingTag));
      const previous = tags;
      await page.reload();
      assert.equal(tags,previous);
      await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({allowed:true,until:Date.now()-1})),key);
      await page.reload();
      assert.equal(tags,previous);
      await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({allowed:true,until:Date.now()+60000})),key);
      await page.addInitScript(()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true}));
      await page.reload();
      assert.equal(await page.isVisible('#dp-allow'),false);
      assert.equal(tags,previous);
      const blocked = await context.newPage();
      await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
      await blocked.goto(hub+'network/');
      assert.equal(await blocked.isVisible('#dp-allow'),false);
      assert.equal(await blocked.locator('iframe[title="Course analytics"]').count(),0);
      assert.equal(tags,previous);
      assert.deepEqual(errors,[]);
    } finally { await context.close(); }
  }
  console.log('PASS DP-101 consent defaults, withdrawal, expiry, GPC, completion deduplication, dedicated-origin isolation and event minimisation');
}

module.exports = async (browser,site) => {
  // Report both independent gates even if one fails. Neither failure is waived.
  const results = await Promise.allSettled([testActivity(browser,site),require('./defender-activity-live-tag.cjs')(browser,site)]);
  const failures = results.filter(result=>result.status==='rejected');
  for (const result of failures) console.error(result.reason);
  if (failures.length) throw new Error('DP-101 release gates failed: '+failures.length+' of 2');
};
