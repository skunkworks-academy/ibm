'use strict';

const assert = require('node:assert/strict');

module.exports = async function checkSizingAndCloud(page,base) {
  const result = id => page.innerText('#'+id);
  assert.match(await result('disk-result'),/Exactly at 16/);
  assert.equal(await result('disk-min'),'512 GiB');
  await page.click('[data-disks="12,512"]');
  assert.equal(await result('disk-ratio'),'24 : 1');
  assert.equal(await result('disk-gap'),'256 GiB');
  await page.fill('#disk-y','768');
  assert.match(await result('disk-result'),/Exactly at 16/);
  await page.fill('#disk-y','767.999');
  assert.match(await result('disk-result'),/Above 16/);
  assert.equal(await result('disk-gap'),'1 GiB');
  await page.fill('#disk-y','0');
  assert.ok(await page.isHidden('#disk-metrics'));
  await page.fill('#disk-y','1');
  await page.selectOption('#disk-y-unit','TiB');
  assert.match(await result('disk-result'),/Below 16/);
  await page.selectOption('#disk-x-unit','GiB');
  assert.match(await result('disk-result'),/metadata to be smaller/);
  await page.click('[data-disks="8,512"]');

  await page.locator('nav.jumps a[href$="aws/"]').click();
  await page.waitForURL(base+'aws/');
  assert.match(await result('aws-outcome'),/Short by 8/);
  assert.equal(await result('aws-total'),'72');
  await page.fill('#aws-quota','72');
  await page.selectOption('#aws-ssm','ready');
  await page.selectOption('#aws-bucket','local');
  assert.match(await result('aws-outcome'),/passed.*0 vCPUs remain/);
  await page.selectOption('#aws-bucket','remote');
  assert.match(await result('aws-outcome'),/Advisory/);
  assert.match(await result('aws-outcome'),/passed/);
  await page.selectOption('#aws-profile','Performance');
  assert.equal(await result('aws-total'),'120');
  await page.selectOption('#aws-profile','Entry');
  assert.equal(await result('aws-demand'),'24');
  await page.fill('#aws-nodes','2');
  assert.match(await result('aws-outcome'),/at least three/);
  await page.fill('#aws-nodes','2.5');
  assert.ok(await page.isHidden('#aws-estimate'));
  await page.click('#aws-reset');
  assert.equal(await result('aws-total'),'72');
  const cases=page.locator('form.aws-case');
  assert.equal(await cases.count(),6);
  for (const [i,answer] of [1,2,0,1,2,0].entries()) {
    const c=cases.nth(i);
    await c.locator('input').nth((answer+1)%3).check();
    await c.locator('button').press('Enter');
    assert.match(await c.locator('.receipt').innerText(),/try another/);
    assert.ok(await c.locator('.case-proof').isHidden());
    await c.locator('input').nth(answer).check();
    await c.locator('button').press('Enter');
    assert.ok(await c.locator('.case-proof').isVisible());
  }
  assert.match(await result('aws-score'),/^6 of 6/);
  await page.click('#aws-retry');
  assert.match(await result('aws-score'),/^0 of 6/);
  assert.equal(await page.locator('.aws-case :checked').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(base);
  console.log('PASS per-node sizing, mixed units, AWS planning and six incident retries');
};
