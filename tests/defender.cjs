'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Synthetic regression inputs for the public, repeatable practice activities.
const labs = [
  ['footprint',{estate:1,vm1:0,vm2:1,vm3:2},{vm3:1},'102',[]],
  ['capacity',{days:'15',budget:'36'},{days:'16'},'120',[]],
  ['network',{nodes:'192.0.2.36',vips:'192.0.2.44',oob:'198.51.100.68'},{vips:'192.0.2.39'},'021',[]],
  ['readiness',{port:1,clock:0,proof:1},{port:0},'102',[]],
  ['create',{short:'depot-jhb-01',domain:'depot.example',gateway:'192.0.2.33',mask:1,members:['J41','J42','J43','J44']},{short:'-test'},'201',[0,1]],
  ['operations',{age:'50',elapsed:'36',decision:1},{age:'5'},'102',[]],
  ['expand',{candidate:2,newnode:'192.0.2.40',newvip:'192.0.2.48',newoob:'198.51.100.72',runway:'10',verify:1},{candidate:1},'201',[1,0]],
  ['upgrade',{minutes:'90',window:2,start:1,mixed:2},{window:0},'102',[1,0,1]]
];

async function fill(page, values) {
  for (const [name, value] of Object.entries(values)) {
    const field = page.locator('#sim [name="'+name+'"]');
    if (Array.isArray(value)) {
      for (const id of value) await page.locator('#sim input[value="'+id+'"]').check();
    } else if (typeof value === 'number') await field.selectOption(String(value));
    else await field.fill(value);
  }
}

module.exports = async ({browser,origin,fixture,site}) => {
  if (fs.existsSync(path.join(site, 'storage-defender/activity.js'))) {
    await require('./defender-activity.cjs')(browser,site);
  }
  const map = fs.readFileSync(path.join(site,'sitemap.xml'),'utf8');
  const base = origin + '/storage-defender/';
  const ctx = await browser.newContext({viewport:{width:390,height:920},reducedMotion:'reduce'});
  ctx.setDefaultTimeout(10000);
  await fixture(ctx,origin);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    for (const slug of ['',...labs.map(l=>l[0]+'/'),'record/','aws/','connectivity/']) {
      const url = 'https://ibm.skunkworksacademy.com/storage-defender/' + slug;
      assert.equal(map.split('<loc>'+url+'</loc>').length,2,url);
    }
    await page.goto(base);
    await require('./defender-connectivity.cjs')(page,base);
    await require('./defender-aws.cjs')(page,base);
    await require('./defender-tools.cjs')(page);
    assert.equal(await page.locator('.map a').count(),8);
    await page.locator('[data-resume]').press('Enter');
    for (const [i,[slug,values,invalid,answers,events]] of labs.entries()) {
      await page.waitForURL(base + slug + '/');
      assert.equal(await page.locator('main h1').count(),1);
      await fill(page,{...values,...invalid});
      await page.locator('#sim button:first-of-type').press('Enter');
      assert.match(await page.innerText('#receipt'),/Review the plan/,slug);
      if (slug === 'network') {
        assert.match(await page.innerText('#receipt'),/collide/);
        for (const ip of ['192.0.2.60','192.0.2.50','192.0.2.33','192.0.2.036','198.51.100.68']) {
          await page.fill('#vips',ip);
          await page.click('#sim button');
          assert.match(await page.innerText('#receipt'),/Review the plan/,ip);
        }
      }
      await fill(page,values);
      await page.click('#sim button');
      for (const correct of events) {
        const actions = page.locator('#event button');
        await actions.nth(1-correct).click();
        assert.ok(await page.innerText('#event [role="status"]'));
        await actions.nth(correct).click();
      }
      assert.match(await page.innerText('#receipt'),/Lab passed/,slug);
      for (const wrong of [true,false]) {
        for (const [index,answer] of [...answers].entries()) {
          const choice = wrong ? (Number(answer)+1)%3 : answer;
          await page.check('#quiz input[name="q'+(index+1)+'"][value="'+choice+'"]');
        }
        await page.click('#quiz button');
        assert.equal(await page.locator('#quiz .result:visible').count(),3);
        assert.ok((await page.innerText('#score')).startsWith(wrong?'0/3':'3/3'),slug);
      }
      assert.equal(await page.locator('progress').getAttribute('value'),String(i+1));
      await page.locator('.forward .cds--btn').click();
    }
    await page.waitForURL(base+'record/');
    await page.reload();
    assert.equal(await page.locator('.map .passed').count(),8);
    await page.evaluate(() => {
      const create = URL.createObjectURL.bind(URL);
      URL.createObjectURL = blob => { window.recordBlob = blob; return create(blob); };
    });
    const [file] = await Promise.all([page.waitForEvent('download'),page.click('#export')]);
    assert.equal(file.suggestedFilename(),'SKA-DP-101-practice.txt');
    const output = await page.evaluate(() => window.recordBlob.text());
    assert.equal(output,await page.inputValue('#copy-text'));
    if (!await file.failure()) assert.equal(fs.readFileSync(await file.path(),'utf8'),output);
    else console.warn('Browser cancelled saving to disk. Verified export bytes and copy fallback.');
    assert.equal(output.split('Best knowledge check: 3/3').length,9);
    await page.locator('details:has(#clear) summary').click();
    await page.click('#clear');
    await page.reload();
    assert.equal(await page.locator('.map .passed').count(),0);
    await ctx.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled');}}));
    await page.goto(base+'capacity/');
    await fill(page,labs[1][1]);
    await page.click('#sim button');
    assert.match(await page.innerText('#receipt'),/Lab passed/);
    assert.match(await page.innerText('[data-saved]'),/Storage unavailable/);
    for (const key of ['swa-theme','ska:dp101:v1:network']) {
      await page.evaluate(key => dispatchEvent(new StorageEvent('storage',{key})),key);
      assert.match(await page.innerText('.next-status'),/Lab passed/);
    }
    await page.evaluate(() => dispatchEvent(new StorageEvent('storage',{key:null})));
    assert.match(await page.innerText('.next-status'),/Lab pending/);
    assert.deepEqual(errors,[]);
    console.log('PASS SKA-DP-101 sitemap, eight labs, seven branching events, 24 checks, retry, record, reset and blocked storage');
  } finally {
    await ctx.close();
  }
};
