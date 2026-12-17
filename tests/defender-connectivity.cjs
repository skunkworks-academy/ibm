'use strict';

const assert = require('node:assert/strict');

module.exports = async function connectivity(page, base) {
  await page.locator('nav.jumps a[href$="connectivity/"]').click();
  await page.waitForURL(base+'connectivity/');
  const text = id => page.innerText('#'+id);
  const run = () => page.click('#decision button');
  const incidents = [
    ['dns', 'Resolver'], ['deny', 'DENY'], ['clock', 'not yet valid'],
    ['proxy', '407'], ['route', 'No matching route'], ['service', '503'],
    ['trust', 'missing intermediate'], ['isolated', 'LAB-08']
  ];
  assert.equal(await text('ticket-count'), '0 of 8 handled');
  for (const [i,[key, clue]] of incidents.entries()) {
    assert.equal(await page.inputValue('#ticket'), key);
    assert.equal(await text('check-status'), 'Failed');
    assert.ok(await page.isHidden('#investigation'));
    await page.locator('#inspect-log').press('Enter');
    assert.equal(await page.getAttribute('#inspect-log','aria-expanded'), 'true');
    assert.ok((await text('trace')).includes(clue));
    assert.match(await text('trace'),/SIMULATED.*\nNODE +10\.0\.1\.3/);
    if (!i) {
      await page.selectOption('#cause', 'clock');
      await page.selectOption('#remedy', 'skip');
      await run();
      assert.match(await text('decision-result'), /Action blocked/);
      await page.selectOption('#remedy', 'dns');
      await run();
      assert.match(await text('decision-result'), /Review the diagnosis/);
      await page.selectOption('#ticket', 'service');
      await page.selectOption('#ticket', key);
      assert.equal(await page.inputValue('#cause'), 'clock');
    }
    await page.selectOption('#cause', key);
    await page.selectOption('#remedy', i ? 'dns' : 'route');
    await run();
    assert.match(await text('decision-result'), /Cause identified/);
    assert.equal(await text('check-status'), 'Failed');
    assert.equal(await text('ticket-count'), i+' of 8 handled');
    await page.selectOption('#remedy', key);
    await run();
    const restricted = key === 'isolated';
    assert.equal(await text('check-status'), restricted ? 'Failed' : 'Passed');
    assert.match(await text('retest'), restricted ? /Failed .* expected restriction/ : /200 OK\nRESULT Passed/);
    assert.equal(await text('ticket-count'), (i+1)+' of 8 handled');
    assert.match(await page.innerText('#ticket option:checked'), /Handled/);
    assert.equal(await page.isHidden('#next-ticket'), restricted);
    if (!restricted) await page.click('#next-ticket');
  }
  await page.selectOption('#ticket','dns');
  assert.equal(await text('check-status'), 'Passed');
  await page.click('#replay-ticket');
  assert.equal(await text('ticket-count'), '7 of 8 handled');
  assert.equal(await page.innerText('#ticket option:checked'), 'Ticket 01');
  assert.equal(await text('check-status'), 'Failed');
  assert.ok(await page.isHidden('#investigation'));

  const answer = (i, value) => page.check('#connect-quiz [name=q'+i+'][value="'+value+'"]');
  for (const [i,v] of [0,2,0,1,2].entries()) await answer(i+1, v);
  const grade = () => page.click('#connect-quiz button:not([type=reset])');
  await grade();
  assert.match(await text('connect-score'), /4 of 5 correct/);
  assert.equal(await page.locator('#connect-quiz .result:visible').count(), 5);
  await answer(1,1);
  assert.equal(await text('connect-score'), '');
  await grade();
  assert.match(await text('connect-score'), /5 of 5 correct/);
  await page.click('#connect-quiz button[type=reset]');
  assert.equal(await page.locator('#connect-quiz :checked, #connect-quiz .result:visible').count(), 0);
  assert.equal(await page.innerText('[data-progress]'), '0 of 8 lessons complete');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1));
  await page.goto(base);
  console.log('PASS support check, eight incident paths, restricted network, five questions and retries');
};
