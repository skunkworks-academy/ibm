'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const origin = 'https://ibm.skunkworksacademy.com';
const base = '/storage-defender/';
const slugs = ['', 'footprint','capacity','network','readiness','create','operations','expand','upgrade','aws','connectivity','record'];
const key = 'ska:dp101:analytics:v1';
const progress = 'ska:dp101:v1:network';
const analyticsHost = /(^|\.)(googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net|googleadservices\.com|skunkworks-dp101-analytics\.vercel\.app)$/i;

module.exports = async (browser,site) => {
  const legacyFrame = fs.readFileSync(path.join(site,'storage-defender/activity-frame.htm'),'utf8');
  assert.match(legacyFrame,/script-src 'none'/);
  assert.match(legacyFrame,/connect-src 'none'/);
  assert.doesNotMatch(legacyFrame,/<script\b|<iframe\b/i);
  for(const slug of slugs) {
    const html=fs.readFileSync(path.join(site,'storage-defender',slug,'index.html'),'utf8');
    assert.doesNotMatch(html,/id="dp-(privacy|allow|deny)"|activity-frame\.htm|GTM-N9K723H8|G-NWBW8HWEDR/);
  }
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:900}});
  const requests=[], errors=[];
  await context.route('**/*', async route=>{
    const url=new URL(route.request().url());
    if(analyticsHost.test(url.hostname)) requests.push(url.hostname+url.pathname);
    if(url.origin!==origin || !url.pathname.startsWith(base) || !/^\/storage-defender\/[a-z0-9/.-]*$/.test(url.pathname))
      return route.abort();
    const file=path.join(site,url.pathname,url.pathname.endsWith('/')?'index.html':'');
    if(!fs.existsSync(file)) return route.fulfill({status:404,body:'Not found'});
    return route.fulfill({path:file});
  });
  try {
    await context.addCookies([
      {name:'skadp101_ga',value:'legacy',domain:'ibm.skunkworksacademy.com',path:base,secure:true,sameSite:'Lax'},
      {name:'learner',value:'keep',domain:'ibm.skunkworksacademy.com',path:base,secure:true,sameSite:'Lax'},
      {name:'other',value:'keep',domain:'ibm.skunkworksacademy.com',path:'/',secure:true,sameSite:'Lax'}
    ]);
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(({key,progress})=>{
      // Seed legacy consent once per tab, simulating a returning learner.
      if(!sessionStorage.getItem('seeded')){
        sessionStorage.setItem('seeded','yes');
        localStorage.setItem(key,JSON.stringify({allowed:true,until:Date.now()+600000}));
        localStorage.setItem(key+':complete','legacy-completion');
        localStorage.setItem(progress,JSON.stringify({best:0,receipt:'keep-progress'}));
        localStorage.setItem('unrelated-setting','keep');
      }
    },{key,progress});
    for(const slug of slugs){
      await page.goto(origin+base+(slug?slug+'/':''));
      assert.equal(await page.locator('#dp-privacy,iframe[title="Course analytics"]').count(),0,slug);
      const state=await page.evaluate(({key,progress})=>({
        consent:localStorage.getItem(key),marker:localStorage.getItem(key+':complete'),
        receipt:JSON.parse(localStorage.getItem(progress)).receipt,other:localStorage.getItem('unrelated-setting')
      }),{key,progress});
      assert.deepEqual(state,{consent:null,marker:null,receipt:'keep-progress',other:'keep'},slug);
      await page.evaluate(()=>document.querySelector('#ibm-learning.dp').dispatchEvent(new Event('dp:lab_attempt')));
    }
    const cookies=await context.cookies();
    assert.ok(!cookies.some(c=>c.name.startsWith('skadp101_')));
    assert.ok(cookies.some(c=>c.name==='learner'&&c.value==='keep'));
    assert.ok(cookies.some(c=>c.name==='other'&&c.value==='keep'));
    await page.goto(origin+base+'activity-frame.htm');
    assert.equal(await page.locator('script,iframe').count(),0);
    const isolated=await browser.newContext({serviceWorkers:'block'});
    try {
      await isolated.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(analyticsHost.test(url.hostname)) requests.push(url.hostname+url.pathname);
        if(url.origin!==origin || !url.pathname.startsWith(base)) return route.abort();
        const file=path.join(site,url.pathname,url.pathname.endsWith('/')?'index.html':'');
        return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404,body:'Not found'});
      });
      const denied=await isolated.newPage();
      denied.on('pageerror',e=>errors.push(e.message));
      await denied.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
      await denied.goto(origin+base+'network/');
      assert.equal(await denied.locator('#sim').count(),1);
      assert.equal(await denied.locator('#dp-privacy,iframe[title="Course analytics"]').count(),0);
    } finally { await isolated.close(); }
    assert.deepEqual(requests,[],'No analytics destinations should be contacted');
    assert.deepEqual(errors,[]);
  } finally { await context.close(); }
  console.log('PASS DP-101 analytics retired: all 12 pages, legacy consent and cookie cleanup, no network, progress preserved, blocked storage');
};
