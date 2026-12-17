const assert = require('node:assert/strict');

// Independent learner transcripts. Include alternate quoting and compact arithmetic.
const sessions = {
  compatibility: [['uname -n', 'level=$(oslevel -s)', 'print "$level"'], '7300-03-01-2520'],
  management: [['uname -n', 'read frame?"Frame ID: "', 'JHB-01', 'print "Inspect $frame"'], 'Inspect JHB-01'],
  capacity: [['lparstat -i', 'lsattr -El sys0 -a realmem', "read 'kb?Memory KB: '", '16777216', 'print $((kb/1048576))'], '16'],
  paths: [["read disk?'Boot disk: '", 'hdisk1', 'lspath -l "$disk"', 'lspath -s failed', 'lspath -l $disk'], 'Enabled hdisk1 fscsi0\nFailed  hdisk1 fscsi1'],
  install: [['lspv', "read boot?'Target: '", 'hdisk1', 'print $boot'], 'hdisk1'],
  validation: [['ifconfig -a', 'netstat -nr', 'netstat -nr'], 'default       192.0.2.1'],
  recovery: [['lsvg', 'lsvg -p appvg', 'read loss?"Lost minutes:"', '16', 'print $((loss - 10))'], '6'],
  handover: [["read revert?'Switch minutes: '", '25', 'reserve=$((revert + 15 + 5))', 'print "$reserve"', 'print $((60-reserve))'], '15'],
};

module.exports = async function workshop({browser, origin, fixture, requireGL = false}) {
  const context = await browser.newContext({viewport:{width:390, height:844}, reducedMotion:'reduce'});
  try {
    await fixture(context, origin);
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const root = origin + '/aix-power11/';
    const find = selector => page.locator('#workshop ' + selector);
    const input = find('#line');
    const submit = async value => {
      await input.fill(value);
      await input.press('Enter');
    };
    await page.addInitScript(() => {
      // Simulate first layout and the anchor jump arriving in one callback.
      // The earlier offscreen observation must not freeze the visible model.
      window.IntersectionObserver = class extends IntersectionObserver {
        constructor(callback, options) {
          super((entries, observer) => {
            const last = entries[entries.length - 1];
            if (last.isIntersecting && last.target.matches('#workshop .viewport')) {
              callback([{target:last.target, isIntersecting:false}, last], observer);
            } else callback(entries, observer);
          }, options);
        }
      };
      window.draws = 0;
      if (!window.WebGL2RenderingContext) return;
      const proto = WebGL2RenderingContext.prototype;
      const original = proto.drawArraysInstanced;
      proto.drawArraysInstanced = function(...args) {
        original.apply(this, args);
        if (args[3] > 0 && this.canvas.closest('#workshop')) window.draws++;
      };
    });
    const visit = async slug => {
      await page.goto(root + slug + '/#workshop');
      await page.locator('#workshop[data-ready]').waitFor();
      await find('.viewport').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('#workshop .viewport').dataset.view !== 'waiting');
      return find('.viewport').getAttribute('data-view');
    };
    let graphics;
    for (const [slug, [commands, expected]] of Object.entries(sessions)) {
      const view = await visit(slug);
      if (graphics === undefined) graphics = requireGL || await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
      assert.equal(view, graphics ? 'webgl' : 'summary', slug);
      assert.equal(await find('[data-stage]').count(), 3);
      if (graphics) {
        assert.ok(await page.evaluate(() => window.draws > 0));
        assert.equal(await find('#motion').innerText(), 'Play');
        assert.ok(await find('.tags span').count() > 0);
        if (slug === 'paths') {
          const initial = await find('.tags span').first().evaluate(el => el.style.transform);
          await find('#right').click();
          await page.waitForFunction(before => document.querySelector('#workshop .tags span').style.transform !== before, initial);
          await find('#home-view').click();
          await page.waitForFunction(before => document.querySelector('#workshop .tags span').style.transform === before, initial);
          await find('#motion').click();
          await page.waitForFunction(() => window.draws >= 7);
          await find('#motion').click();
          assert.equal(await find('#motion').innerText(), 'Play');
        }
      }
      await find('[data-stage="2"]').click();
      assert.equal(await find('[data-stage="2"]').getAttribute('aria-pressed'), 'true');
      assert.match(await find('#return-state').textContent(), /Submitting/);
      await submit('print unexpected-input');
      assert.match(await find('#coach').innerText(), /unavailable/);
      assert.equal(await find('[data-stage="0"]').getAttribute('aria-pressed'), 'true');
      assert.equal(await find('#transcript .entered').count(), 0);
      if (slug === 'paths') {
        await submit('read disk');
        assert.equal(await find('#prompt').innerText(), '$');
        await find('#hint').click();
        await find('#insert').click();
        assert.equal(await input.inputValue(), commands[0]);
        await input.press('Enter');
        assert.match(await find('#prompt').innerText(), /Boot disk/);
        await submit('hdisk0');
        assert.match(await find('#coach').innerText(), /waiting for a value/);
        await find('#restart').click();
        assert.equal(await find('#transcript .entered').count(), 0);
      }
      for (const [i, cmd] of commands.entries()) {
        assert.equal(await find('#step').innerText(), 'Step ' + (i+1) + ' / ' + commands.length, slug);
        if (slug === 'validation' && i === 2) {
          await input.press('ArrowUp');
          assert.equal(await input.inputValue(), cmd);
          await input.press('Enter');
        } else await submit(cmd);
        if (slug === 'paths' && i === 2) {
          assert.equal(await find('[data-stage="1"]').getAttribute('aria-pressed'), 'true');
          assert.match(await find('[data-note="1"]').innerText(), /fscsi1/);
        }
      }
      assert.equal(await find('#step').innerText(), 'Completed', slug);
      assert.ok((await find('#transcript .answer').last().textContent()).includes(expected), slug);
      assert.equal(await find('#console').isVisible(), false);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    await page.goto(root);
    assert.equal(await page.locator('#workshop-count').innerText(), '8 of 8 prompt exercises completed');
    assert.equal(await page.locator('#total').innerText(), '0 of 8 lessons complete');
    const data = await page.evaluate(() => Object.entries(localStorage).filter(([key]) => key.startsWith('ska-aix-101:')));
    assert.equal(data.length, 8);
    assert.ok(data.every(([k,v]) => k.endsWith(':workshop') && v === '1'));
    await page.locator('main.aix summary').click();
    await page.locator('#clear').click();
    assert.match(await page.locator('#workshop-count').innerText(), /^0 of 8/);
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type === 'webgl2' ? null : original.call(this, type, ...args);
      };
    });
    await page.setViewportSize({width:320,height:720});
    assert.equal(await visit('paths'), 'summary');
    await find('[data-stage="1"]').click();
    assert.match(await find('.alternative').innerText(), /fscsi1/);
    for (const command of sessions.paths[0]) await submit(command);
    assert.equal(await find('#step').innerText(), 'Completed');
    assert.deepEqual(errors, []);
    console.log('PASS SKA-AIX-101 workshops, 8 transcripts, ' + (graphics ? 'WebGL2, ' : '') + 'text fallback, history and separate completion');
  } finally {
    await context.close();
  }
};
