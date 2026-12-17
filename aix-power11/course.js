(() => {
  'use strict';
  const main = document.querySelector('main.aix');
  const id = main.dataset.lesson;
  const get = selector => main.querySelector(selector);
  const all = selector => [...main.querySelectorAll(selector)];
  const key = slug => 'ska-aix-101:v1:' + slug;
  const notice = get('#save-state');
  function unavailable() {
    notice.textContent = 'Browser storage unavailable. Results on this page may be lost when you navigate away.';
  }
  function read(slug) {
    try {
      const value = JSON.parse(localStorage.getItem(key(slug)));
      if (typeof value?.lab === 'boolean' && [0,1,2].includes(value.score)) return value;
    } catch { unavailable(); }
    return {lab: false, score: 0};
  }
  const done = value => value.lab && value.score === 2;
  const status = value => (value.lab ? 'Lab passed' : 'Lab pending') + ' · Best check ' + value.score + '/2';

  if (id === 'checklist') {
    const boxes = all('input[type=checkbox]');
    const update = () => {
      get('#ticks').textContent = boxes.filter(box => box.checked).length + ' of ' + boxes.length + ' items marked';
    };
    main.addEventListener('change', update);
    update();
    get('#print').addEventListener('click', () => window.print());
    return;
  }

  if (!id) {
    const units = all('[data-unit]');
    const activities = all('[data-activity]');
    function practised(slug) {
      try { return localStorage.getItem(key(slug) + ':workshop') === '1'; }
      catch { unavailable(); return false; }
    }
    function render() {
      const completed = activities.filter(link => practised(link.dataset.activity));
      for (const activity of activities) {
        activity.querySelector('small').textContent = completed.includes(activity) ? 'Practised' : '→';
      }
      get('#workshop-count').textContent = completed.length + ' of ' + activities.length + ' prompt exercises completed';
      const results = units.map(link => read(link.dataset.unit));
      const count = results.filter(done).length;
      const next = results.findIndex(value => !done(value));
      get('#copy').hidden = true;
      get('#record').value = '';
      get('#total').textContent = count + ' of ' + units.length + ' lessons complete';
      get('progress').value = count;
      units.forEach((link, i) => {
        const result = results[i];
        link.querySelector('small').textContent = done(result) ? 'Complete' :
          result.lab || result.score ? 'In progress' : '';
      });
      const resume = get('#resume');
      resume.href = next < 0 ? '#lessons' : units[next].href;
      resume.textContent = next < 0 ? 'Review all lessons ↓' :
        (count ? 'Resume lesson ' : 'Start lesson ') + String(next + 1).padStart(2, '0') + ' →';
    }
    render();
    window.addEventListener('pageshow', render);
    window.addEventListener('storage', render);
    get('#clear').addEventListener('click', () => {
      try {
        units.forEach(link => {
          localStorage.removeItem(key(link.dataset.unit));
          localStorage.removeItem(key(link.dataset.unit) + ':workshop');
        });
        notice.textContent = 'Practice results cleared from this browser.';
      } catch { unavailable(); }
      render();
    });
    get('#download').addEventListener('click', () => {
      const rows = units.map(link => {
        const result = read(link.dataset.unit);
        return link.querySelector('h3').textContent + ' — ' + status(result) + (done(result) ? ' · Complete' : '');
      });
      const data = ['Skunkworks Academy / SKA-AIX-101', 'Deploy IBM AIX 7.3 on Power11',
        'Personal practice record · No verified grade or credit', new Date().toISOString(),
        get('#total').textContent, '', ...rows, '', get('#workshop-count').textContent,
        ...activities.filter(link => practised(link.dataset.activity)).map(link => link.href)].join('\n');
      get('#record').value = data;
      get('#copy').hidden = false;
      const url = URL.createObjectURL(new Blob([data], {type: 'text/plain;charset=utf-8'}));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'SKA-AIX-101-practice.txt';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    });
    const outcomes = {
      none: 'Two independent paths reach one boot disk.',
      a: 'One path left via VIOS B and fabric B. Restore A before another test.',
      b: 'One path left via VIOS A and fabric A. Restore B before another test.'
    };
    for (const button of all('[data-loss]')) {
      button.addEventListener('click', () => {
        for (const peer of all('[data-loss]')) peer.setAttribute('aria-pressed', String(peer === button));
        const loss = button.dataset.loss;
        get('.topology').dataset.offline = loss;
        get('#path-state').textContent = outcomes[loss];
      });
    }
    return;
  }

  let best = read(id);
  function showBest() {
    get('#best').textContent = (done(best) ? 'Lesson complete · ' : '') + status(best);
  }
  showBest();
  // Re-read after history navigation, including after clearing results in another tab.
  function refresh() {
    if (!notice.textContent) { best = read(id); showBest(); }
  }
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', refresh);

  const lab = get('#practice');
  if (id === 'capacity') {
    lab.addEventListener('input', () => {
      const vp = get('#f0').valueAsNumber;
      const pu = get('#f1').valueAsNumber;
      const out = get('#bounds');
      if (!Number.isInteger(vp) || vp < 1 || !Number.isFinite(pu)) {
        out.textContent = 'Enter a positive whole VP count and an entitlement.';
        return;
      }
      const min = vp * 5 / 100;
      out.textContent = 'Range ' + min.toFixed(2) + '–' + vp.toFixed(2) + ' PU · Average ' +
        (pu / vp).toFixed(3) + ' PU per VP. ' +
        (pu < min || pu > vp ? 'Outside this profile’s limits.' : 'Within bounds. Compare with workload targets.');
    });
  }
  if (id === 'paths') {
    lab.addEventListener('change', () => {
      const [server, fabric, disk] = [...lab.querySelectorAll('select')].map(s => s.value);
      const out = get('#survival');
      if ([server,fabric,disk].includes('')) {
        out.textContent = 'Choose all three elements to test the paths.';
        return;
      }
      const paths = [['VIOS A', 'Fabric A']];
      if (disk === '0') paths.push([server === '1' ? 'VIOS B' : 'VIOS A', fabric === '1' ? 'Fabric B' : 'Fabric A']);
      out.textContent = ['VIOS A', 'VIOS B', 'Fabric A', 'Fabric B'].map(loss => {
        const survivors = paths.filter(path => !path.includes(loss)).length;
        return 'Lose ' + loss + ' → ' + (survivors ? survivors + ' remaining' : 'boot disk unreachable');
      }).join(' · ');
    });
  }
  for (const form of [lab, get('#quiz')]) {
    const groups = [...form.querySelectorAll('[data-answer]')];
    const summary = form.querySelector('.result');
    form.addEventListener('input', () => {
      summary.textContent = '';
      groups.forEach(group => { group.querySelector('.feedback').hidden = true; });
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const data = new FormData(form);
      let correct = 0;
      for (const group of groups) {
        const field = group.querySelector('select, input');
        const answer = data.get(field.name);
        const pass = answer !== null && answer !== '' && Number(answer) === Number(group.dataset.answer);
        const message = group.querySelector('.feedback');
        message.hidden = false;
        message.querySelector('strong').textContent = pass ? 'Correct.' : 'Try again.';
        if (pass) correct++;
      }
      const passed = correct === groups.length;
      const previous = read(id);
      best.lab = best.lab || previous.lab || (form === lab && passed);
      best.score = Math.max(best.score, previous.score, form === lab ? 0 : correct);
      try { localStorage.setItem(key(id), JSON.stringify(best)); } catch { unavailable(); }
      showBest();
      summary.textContent = correct + ' of ' + groups.length + ' correct. ' +
        (!passed ? 'Review the feedback above and try again.' :
          done(best) ? 'Lesson complete.' : form === lab ? 'Lab passed. Try the knowledge check.' : 'Check passed. Finish the lab.');
    });
  }
})();
