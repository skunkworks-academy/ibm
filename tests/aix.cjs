'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Independent expected outcomes. Numbers are option indexes, strings are allocations.
const lessons = [
  ['compatibility', [1, 2, 0], [1, 0]],
  ['management', [1, 0], [2, 0]],
  ['capacity', ['4', '2', '16', '100'], [1, 2]],
  ['paths', [1, 1, 0], [1, 0]],
  ['install', [1, 0, 2], [0, 1]],
  ['validation', [1, 2, 0], [1, 2]],
  ['recovery', [1, '38', '16', 2], [0, 1]],
  ['handover', [1, 0, 2], [1, 2]],
];

module.exports = async function aix({browser, origin, fixture, site}) {
  const root = '/aix-power11/';
  const sitemap = fs.readFileSync(path.join(site, 'sitemap.xml'), 'utf8');
  assert.equal(sitemap.split('ibm.skunkworksacademy.com' + root).length - 1, 10);
  for (const hub of ['index.html', 'infrastructure-power/index.html']) {
    assert.ok(fs.readFileSync(path.join(site, hub), 'utf8').includes('href="' + root + '"'));
  }
  const context = await browser.newContext({viewport: {width: 390, height: 900}, reducedMotion: 'reduce'});
  context.setDefaultTimeout(12000);
  await fixture(context, origin);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const find = selector => page.locator('main.aix ' + selector);
  const input = async (i, value) => {
    const field = find('#f' + i);
    if (typeof value === 'string') await field.fill(value);
    else await field.selectOption(String(value));
  };
  try {
    await page.goto(origin + root);
    await find('[data-loss="a"]').press('Enter');
    assert.match(await find('#path-state').innerText(), /left via VIOS B/);
    await find('[data-loss="b"]').click();
    assert.match(await find('#path-state').innerText(), /left via VIOS A/);
    await find('#resume').click();
    for (const [slug, fields, checks] of lessons) {
      await page.waitForURL(origin + root + slug + '/');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, slug);
      for (const [i, value] of fields.entries()) await input(i, value);
      if (slug === 'capacity') {
        await input(1, '0.10');
        assert.match(await find('#bounds').innerText(), /0.20.*4.00.*Outside/);
        await input(1, '2');
      }
      if (slug === 'paths') {
        await input(1, 0);
        assert.match(await find('#survival').innerText(), /Lose Fabric A → boot disk unreachable/);
        await input(1, 1);
        assert.doesNotMatch(await find('#survival').innerText(), /unreachable/);
        await input(2, 1);
        assert.match(await find('#survival').innerText(), /Lose VIOS A → boot disk unreachable/);
        await input(2, 0);
      }
      const wrong = typeof fields[0] === 'string' ? '1' : 1 - fields[0];
      await input(0, wrong);
      await find('#practice button').click();
      assert.match(await find('#practice .feedback').first().innerText(), /Try again/);
      assert.match(await find('#best').innerText(), /pending/);
      await input(0, fields[0]);
      await find('#practice button').click();
      assert.match(await find('#best').innerText(), /Lab passed/);
      for (const [i, value] of checks.entries()) {
        await find('input[name="q' + (i + 1) + '"][value="' + (i ? value : (value + 1) % 3) + '"]').check();
      }
      await find('#quiz button').click();
      assert.match(await find('#best').innerText(), /1\/2/);
      await find('input[name="q1"][value="' + checks[0] + '"]').check();
      await find('#quiz button').click();
      assert.match(await find('#best').innerText(), /Lesson complete/);
      await find('summary').click();
      assert.equal(await find('details p').isVisible(), true);
      await find('nav[aria-label="Lesson navigation"] a').last().click();
    }
    await page.reload();
    assert.equal(await find('#total').innerText(), '8 of 8 lessons complete');
    const [download] = await Promise.all([page.waitForEvent('download'), find('#download').click()]);
    assert.equal((fs.readFileSync(await download.path(), 'utf8').match(/Lab passed/g) || []).length, 8);
    assert.match(await find('#record').inputValue(), /8 of 8 lessons complete/);
    await page.evaluate(() => localStorage.setItem('other-course', 'keep'));
    await find('summary').click();
    await find('#clear').click();
    assert.equal(await find('#total').innerText(), '0 of 8 lessons complete');
    assert.equal(await find('#record').inputValue(), '');
    assert.equal(await page.evaluate(() => localStorage.getItem('other-course')), 'keep');
    await page.goto(origin + root + 'checklist/');
    await find('.sheet input').first().check();
    assert.match(await find('#ticks').innerText(), /^1 of /);
    assert.equal(await find('.sheet').count(), 4);
    await page.emulateMedia({media: 'print'});
    assert.equal(await find('#print').isVisible(), false);
    const pdf = await page.pdf({format: 'A4', preferCSSPageSize: true});
    assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 4, 'One A4 page per sheet');
    await page.emulateMedia({media: 'screen'});
    await page.addInitScript(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key.startsWith('ska-aix-101:')) throw new Error('Storage unavailable');
        return original.call(this, key, value);
      };
    });
    await page.goto(origin + root + 'management/');
    await input(0, 1);
    await input(1, 0);
    await find('#practice button').click();
    assert.match(await find('#save-state').innerText(), /unavailable/);
    assert.match(await find('#best').innerText(), /Lab passed/);
    assert.deepEqual(errors, []);
    console.log('PASS SKA-AIX-101: eight labs, corrections, single failures, progress, export, reset, print and storage failure');
  } finally {
    await context.close();
  }
};
