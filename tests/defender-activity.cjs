'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');

// Serve the staged files at their canonical origin. Block all real analytics and shell traffic.
module.exports = async function testActivity(browser, site) {
  const hub = 'https://ibm.skunkworksacademy.com/storage-defender/';
  const stream = 'G-NWBW8HWEDR';
  const key = 'ska:dp101:analytics:v1';
  for (const locale of ['en-ZA','en-GB','de-DE','en-US']) {
    const context = await browser.newContext({locale, serviceWorkers:'block', viewport:{width:390,height:900}});
    context.setDefaultTimeout(10000);
    let tags = 0, frames = 0;
    const errors = [];
    context.on('page', page => page.on('pageerror', e => errors.push(e.message)));
    await context.route('**/*', r => {
      const url = new URL(r.request().url());
      if (url.href === 'https://www.googletagmanager.com/gtm.js?id=GTM-N9K723H8') {
        tags++;
        return r.fulfill({contentType:'application/javascript', body:
          'document.cookie = "skadp101_ga=sample; Path=/storage-defender/; Secure";'});
      }
      if (!url.href.startsWith(hub) || !/^\/storage-defender\/[a-z0-9/.-]*$/.test(url.pathname)) return r.abort();
      if (url.pathname.endsWith('activity-frame.htm')) frames++;
      const file = path.join(site, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
      return r.fulfill({path:file});
    });
    const page = await context.newPage();
    const queue = () => page.evaluate(() =>
      [...document.querySelector('iframe[title="Course analytics"]').contentWindow.dataLayer].map(item=>
        item.event ? [item.event] : [...item]));
    const events = async () => (await queue()).filter(a=>a[0]==='event').map(a=>a[1]);
    const ready = () => page.waitForFunction(()=>document.cookie.includes('skadp101_ga=sample') &&
      document.querySelector('iframe[title="Course analytics"]')?.contentWindow.dataLayer?.length);
    try {
      await page.goto(hub+'?utm_source=PRIVATE_SOURCE#PRIVATE_FRAGMENT');
      assert.ok(await page.isVisible('#dp-allow'));
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key), null);
      assert.equal(frames,0);
      await page.click('#dp-deny');
      await page.reload();
      await page.click('[data-label="D1"]');
      assert.equal(tags,0);
      assert.equal(frames,0);
      await page.click('#dp-privacy summary');
      await page.locator('#dp-allow').press('Enter');
      await ready();
      assert.equal(tags,1);
      assert.deepEqual((await queue()).slice(0,4).map(item=>item[0]),['consent','gtm.js','js','config']);
      assert.deepEqual(await events(),['page_view']);
      const config = (await queue()).find(a=>a[0]==='config');
      assert.equal(config[1],stream);
      assert.equal(config[2].page_location,hub);
      assert.equal(config[2].send_page_view,false);
      assert.equal(config[2].allow_google_signals,false);
      assert.equal(config[2].cookie_domain,'none');
      assert.equal(config[2].cookie_path,'/storage-defender/');
      assert.ok(config[2].cookie_expires<=90*86400);
      assert.equal((await queue())[0][2].ad_storage,'denied');
      await page.click('[data-label="D2"]');
      await page.click('[data-label="D3"]');
      assert.deepEqual(await events(),['page_view','dp101_fragments_used']);
      assert.ok(!JSON.stringify(await queue()).includes('PRIVATE_'));
      if (locale === 'en-ZA') {
        await page.evaluate(() => {
          for (const slug of ['footprint','network','readiness','create','operations','expand','upgrade']) {
            localStorage.setItem('ska:dp101:v1:'+slug,JSON.stringify({best:3,receipt:'PRIVATE_RECEIPT'}));
          }
        });
        await page.goto(hub+'capacity/',{referer:'https://www.skunkworksacademy.com/PRIVATE_REFERRER'});
        await ready();
        assert.deepEqual(await events(),['page_view','dp101_lesson_view']);
        for (const [i,n] of [1,2,0].entries()) await page.check('#quiz [name=q'+(i+1)+'][value="'+n+'"]');
        await page.click('#quiz button');
        await page.fill('#days','16');
        await page.fill('#budget','36');
        await page.click('#sim button');
        assert.ok(!(await events()).includes('dp101_course_complete'));
        await page.fill('#days','15');
        await page.click('#sim button');
        await page.click('#quiz button');
        const recorded = await events();
        for (const name of ['lab_pass','lesson_complete','course_complete']) {
          assert.equal(recorded.filter(k=>k==='dp101_'+name).length,1,name);
        }
        assert.equal(recorded.filter(e=>e==='dp101_lab_attempt').length,2);
        assert.equal(recorded.filter(e=>e==='dp101_quiz_pass').length,2);
        assert.ok(!JSON.stringify(await queue()).includes('PRIVATE_'));
        await page.reload();
        await ready();
        assert.deepEqual(await events(),['page_view','dp101_lesson_view']);
        await page.goto(hub+'connectivity/');
        await ready();
        await page.selectOption('#ticket','isolated');
        await page.click('#inspect-log');
        await page.selectOption('#cause','isolated');
        await page.selectOption('#remedy','isolated');
        await page.click('#decision button');
        assert.deepEqual(await events(),['page_view','dp101_trace_open','dp101_incident_attempt','dp101_incident_documented']);
        assert.doesNotMatch(JSON.stringify(await queue()), /10\.0\.1\.3|isolated|LAB-08/);
        await page.goto(hub+'aws/');
        await ready();
        const incident = page.locator('.aws-case').first();
        await incident.locator('input').nth(1).check();
        await incident.locator('button').click();
        assert.deepEqual(await events(),['page_view','dp101_incident_attempt','dp101_incident_resolved']);
      }

      const other = await context.newPage();
      await other.goto(hub+'operations/');
      await other.waitForSelector('iframe[title="Course analytics"]',{state:'attached'});
      await other.click('#dp-privacy summary');
      await other.click('#dp-deny');
      await page.waitForSelector('iframe[title="Course analytics"]',{state:'detached'});
      assert.equal((await context.cookies()).filter(c=>c.name.startsWith('skadp101_')).length,0);
      await other.close();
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
  console.log('PASS DP-101 consent defaults, withdrawal, expiry, GPC, completion deduplication and event minimisation');
};
