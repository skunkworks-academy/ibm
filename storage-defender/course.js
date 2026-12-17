/* Local formative practice only. No service requests or credential fields. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const root = $('#ibm-learning.dp');
  if (!root) return;
  const page = root.dataset.page;
  const slugs = all('[data-state]').map(el => el.dataset.state);
  const key = 'ska:dp101:v1:';
  const memory = new Map();
  let persistent = true;
  function read(slug) {
    let raw;
    try {
      raw = localStorage.getItem(key + slug);
    } catch { persistent = false; }
    if (memory.has(slug)) return memory.get(slug);
    try {
      const data = JSON.parse(raw);
      return {
        best: [0, 1, 2, 3].includes(data.best) ? data.best : 0,
        receipt: typeof data.receipt === 'string' ? data.receipt.slice(0, 600) : ''
      };
    } catch { return {best: 0, receipt: ''}; }
  }
  function save(values) {
    const previous = read(page);
    const next = {...previous, ...values};
    memory.set(page, next);
    try { localStorage.setItem(key + page, JSON.stringify(next)); }
    catch { persistent = false; }
    paint();
    // Report transitions only. Rendering saved progress must never create completions.
    if (next.receipt && next.best === 3 && !(previous.receipt && previous.best === 3)) {
      root.dispatchEvent(new Event('dp:lesson_complete'));
      if (slugs.length === 8 && slugs.every(slug => {
        const result = read(slug);
        return result.best === 3 && result.receipt;
      })) root.dispatchEvent(new Event('dp:course_complete'));
    }
  }
  function paint() {
    let count = 0;
    let next;
    for (const [i, el] of all('[data-state]').entries()) {
      const {best, receipt} = read(el.dataset.state);
      const done = best === 3 && receipt;
      if (done) count++;
      else if (!next) next = {i, href: el.closest('a').href};
      el.textContent = done ? '✓ Complete' : (receipt || best) ? (receipt ? 'Lab passed' : 'Lab pending') + ' · ' + best + '/3' : '';
      el.classList.toggle('passed', Boolean(done));
    }
    $('[data-progress]').textContent = count + ' of 8 lessons complete';
    $('progress').value = count;
    $('[data-saved]').textContent = persistent ? 'Progress stays in this browser.' : 'Storage unavailable. Results last only on this page. Copy your receipt before leaving.';
    const resume = $('[data-resume]');
    if (resume) {
      resume.href = next ? next.href : '/storage-defender/record/';
      resume.firstChild.nodeValue = next ? ((count || next.i ? 'Resume lesson ' : 'Start lesson ') + String(next.i + 1).padStart(2, '0')) : 'Review record';
      resume.hidden = !next && page === 'record';
    }
    if ($('.next-status')) {
      const {receipt, best} = read(page);
      $('.next-status').textContent = (receipt ? 'Lab passed' : 'Lab pending') + ' · Best score ' + best + '/3 · ' +
        (receipt && best === 3 ? 'Lesson complete.' : receipt ? 'Correct all answers to finish.' : 'Pass the lab to finish this lesson.');
    }
  }

  // Subnet and reservation checks apply to every member of each proposed block.
  function range(value, prefix, lo, hi, blocked, label, issues) {
    const host = value.split('.').pop();
    const n = Number(host);
    if (value !== prefix + host || !/^(0|[1-9]\d{0,2})$/.test(host) || n < lo || n + 3 > hi) {
      issues.push(label + ' needs four consecutive hosts within ' + prefix + lo + '–' + hi + '.');
      return [];
    }
    const block = [n, n + 1, n + 2, n + 3];
    for (const ip of block) if (blocked.includes(ip)) issues.push(label + ' uses reserved address ' + prefix + ip + '.');
    return block.map(ip => prefix + ip);
  }
  function evaluate(data) {
    const v = Object.fromEntries(Array.from(data, ([k,x]) => [k, x.trim()]));
    const issues = [];
    const test = (ok,why) => { if (!ok) issues.push(why); };
    let result = '';
    switch (page) {
      case 'footprint': {
        const hosts = [v.vm1, v.vm2, v.vm3];
        const loss = Math.max(...hosts.map(h => hosts.filter(x => x === h).length));
        result = 'Largest single-host loss at the branch: ' + loss + ' of 3 virtual nodes.';
        test(v.estate === '1', 'The depot needs independent on-site equipment through the WAN outage and virtual estate replacement.');
        test(loss === 1, 'Several guests share a host. Move them until each has a separate failure domain.');
        if (!issues.length) result += ' Depot placed on dedicated Ready Nodes. Branch placement: ' + hosts.map(h => 'ABC'[h]).join(' / ') + '.';
        break;
      }
      case 'capacity': {
        const used = 22 + (Number(v.days) - 1);
        const free = 36 - used;
        result = v.days + ' days require ' + used + ' TiB. ' + Math.abs(free) + ' TiB ' + (free < 0 ? 'over budget.' : 'left in the working budget.');
        test(+v.budget === 36, 'Apply the 25% reserve after dividing 96 TiB between two copies.');
        test(free === 0, free < 0 ? 'Reduce retention without consuming the reserve.' : 'Another complete daily change still fits. Find the limit.');
        break;
      }
      case 'network': {
        const subnet = '192.0.2.';
        const a = range(v.nodes, subnet, 33, 62, [33,50], 'Node block', issues);
        const b = range(v.vips, subnet, 33, 62, [33,50], 'VIP block', issues);
        const c = range(v.oob, '198.51.100.', 65, 78, [65], 'Controller block', issues);
        const shared = a.filter(ip => b.includes(ip));
        test(!shared.length, 'Node and VIP ranges collide at ' + shared.join(', ') + '. Move one entire block.');
        if (!issues.length) result = '12 unique reservations. Node / VIP / controller\n' + a.map((ip,i) => [ip,b[i],c[i]].join(' / ')).join('\n');
        break;
      }
      case 'readiness':
        test(v.port === '1', 'Trace J44 to B2. Altering a neighbour’s port does not bring J44 into the intended segment.');
        test(v.clock === '0', 'J42 already appears on the target VLAN. Its missing time peer needs a separate fix.');
        test(v.proof === '1', 'Verify identities and synchronisation, not just a device count.');
        if (!issues.length) result = 'VLAN 42 · J41, J42, J43 and J44 verified. Clock checks 4/4. K17 excluded from the build.';
        break;
      case 'create':
        test(/^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/i.test(v.short), 'Use 1–32 letters, digits or internal hyphens.');
        test(v.short === 'depot-jhb-01' && v.domain === 'depot.example', 'Match the reserved short name and domain in separate fields.');
        test(v.gateway === '192.0.2.33', 'The controller gateway belongs on a separate subnet. Find the first host in the cluster block.');
        test(v.mask === '1', 'A /27 has 32 addresses per block. Subtract 32 from 256 for the final mask octet.');
        test(data.getAll('members').sort().join(',') === 'J41,J42,J43,J44', 'Include every approved J-series asset and exclude the neighbouring asset.');
        if (!issues.length) result = 'Setup SIM-401 complete. depot-jhb-01.depot.example · 4 members · VIPs 192.0.2.44–47. Management endpoint responding. Confirm the claim and baseline next.';
        break;
      case 'operations':
        test(+v.age === 50, 'Measure from the last verified dispatch point to 06:00. Ignore payroll and failed jobs.');
        test(+v.elapsed === 36, 'Include the nine minutes of application validation after copying.');
        test(v.decision === '1', 'A new claim cannot repair a missed source backup. Assign the source connection fault.');
        if (!issues.length) result = 'RPO missed by 20 min. Service usable in 36 min, 9 min inside RTO. Source repair and verification pending.';
        break;
      case 'expand':
        test(v.candidate === '2', 'Check ownership, release compatibility and availability together.');
        test(v.newnode === '192.0.2.40', 'Use the next member address after .39.');
        test(v.newvip === '192.0.2.48', 'The last reserved VIP is .47. Use the next address.');
        test(v.newoob === '198.51.100.72', 'Use the next controller address after .71 on the management network.');
        test(+v.runway === 10, 'Divide the remaining 5 TiB by daily retained growth.');
        test(v.verify === '1', 'Verify identity, stable membership and workload operation before closing.');
        if (!issues.length) result = '10 days of runway before admission. J45 joined JHB-01. Simulated redistribution finished, 5/5 healthy and dispatch protection verified.';
        break;
      case 'upgrade':
        test(+v.minutes === 90, 'Include update time, verification and contingency.');
        test(v.window === '2', 'Compare the total time with each stable window. Redistribution must have finished.');
        test(v.start === '1', 'The cluster coordinates the update once initiated. Avoid concurrent launches.');
        test(v.mixed === '2', 'A member is still updating. Observe its progress and escalate a stall through the approved path.');
        if (!issues.length) result = 'Window C · 5 minutes spare beyond contingency. One coordinated update. Final simulated checks: 5/5 at target, no new alerts, dispatch backup and isolated restore verified.';
        break;
      default: throw new Error('Missing lab');
    }
    return {ok: !issues.length, message: [result,...issues].filter(Boolean).join('\n')};
  }
  function feedback(el, text, ok) {
    el.textContent = text;
    el.classList.toggle('passed', ok);
    el.focus();
  }
  // A valid configuration still needs an operator response to new evidence.
  const incidents = {
    create: [
      ['Setup SIM-401 · Membership committed. The browser timed out while opening the service address. What next?',
        'Check setup status and the service record', 'Initialise the four members again', 0,
        'Membership has already changed. Verify state before repeating any operation.'],
      ['The setup reports ready. DNS returns .28, outside the approved VIP block. The reserved VIPs respond.',
        'Change the subnet to include .28', 'Have DNS corrected and repeat the lookup', 1,
        'The reserved service endpoints respond. The resolver has an obsolete address.']
    ],
    expand: [
      ['Join received · The inventory now lists five serials. Redistribution is at 38% and estimated usable space is fluctuating.',
        'Start maintenance on the oldest member', 'Monitor redistribution to completion', 1,
        'Additional maintenance could reduce resilience during redistribution.'],
      ['Redistribution finished. A sample protection run reports a source timeout. Membership is healthy.',
        'Investigate the source path and repeat the run', 'Remove J45 immediately', 0,
        'The source path needs investigation. Membership alone does not implicate J45.']
    ],
    upgrade: [
      ['Preflight · The change ticket and downloaded file have different digests. The source team offers to resend the package.',
        'Proceed on the strength of the ticket', 'Hold and revalidate the replacement package', 1,
        'The integrity check failed. Reconfirm provenance and re-evaluate the window before resuming.'],
      ['Replacement verified in a fresh approved window. The first four members have updated. The last member is still progressing normally.',
        'Wait for the last member and check all versions', 'Force the member to restart', 0,
        'A coordinated update is already progressing. Do not interrupt it.'],
      ['All five members now report the target. No new alerts. The dispatch job ran successfully.',
        'Close the change immediately', 'Test an isolated restore with the application owner', 1,
        'No recovery has yet been verified. A completed job alone is insufficient.']
    ]
  };
  const sim = $('#sim');
  if (sim) {
    const receipt = $('#receipt');
    const quiz = $('#quiz');
    const past = read(page).receipt;
    if (past) {
      receipt.textContent = 'Previous pass · ' + past;
      receipt.classList.add('passed');
    }
    const panel = $('#event');
    function advance(step, message) {
      panel.replaceChildren();
      const sequence = incidents[page] || [];
      if (step >= sequence.length) {
        panel.hidden = true;
        save({receipt:message});
        root.dispatchEvent(new Event('dp:lab_pass'));
        feedback(receipt, 'Lab passed\n' + message, true);
        return;
      }
      panel.hidden = false;
      const [prompt, first, second, correct, hint] = sequence[step];
      const title = document.createElement('h3');
      title.textContent = 'Event ' + (step + 1) + ' of ' + sequence.length;
      title.tabIndex = -1;
      const text = document.createElement('p');
      text.textContent = prompt;
      const actions = document.createElement('div');
      actions.className = 'ibm-actions';
      const advice = document.createElement('p');
      advice.setAttribute('role','status');
      [first,second].forEach((label,index) => {
        const choice = document.createElement('button');
        choice.className = 'cds--btn cds--btn--tertiary';
        choice.textContent = label;
        choice.addEventListener('click', () => {
          if (index === correct) advance(step + 1, message);
          else advice.textContent = hint;
        });
        actions.append(choice);
      });
      panel.append(title,text,actions,advice);
      title.focus();
    }
    for (const event of ['input','reset']) sim.addEventListener(event, () => {
      receipt.textContent = '';
      panel.replaceChildren();
      panel.hidden = true;
    });
    sim.addEventListener('submit', event => {
      event.preventDefault();
      root.dispatchEvent(new Event('dp:lab_attempt'));
      const {ok,message} = evaluate(new FormData(sim));
      receipt.textContent = '';
      if (ok) advance(0, message);
      else feedback(receipt, 'Review the plan\n' + message, false);
    });
    quiz.addEventListener('change', event => {
      event.target.closest('fieldset').querySelector('.result').hidden = true;
      $('#score').textContent = '';
    });
    quiz.addEventListener('submit', event => {
      event.preventDefault();
      let score = 0;
      const answers = new FormData(quiz);
      for (const group of all('#quiz fieldset')) {
        const ok = answers.get(group.querySelector('input').name) === group.dataset.correct;
        if (ok) score++;
        const result = group.querySelector('.result');
        result.querySelector('strong').textContent = ok ? 'Correct.' : 'Try again.';
        result.classList.toggle('passed',ok);
        result.hidden = false;
      }
      root.dispatchEvent(new Event('dp:quiz_attempt'));
      if (score === 3) root.dispatchEvent(new Event('dp:quiz_pass'));
      save({best: Math.max(score,read(page).best)});
      feedback($('#score'), score + '/3 · ' + (score === 3 ? 'All correct.' : 'Read the explanations above and retry the missed questions.'),score===3);
    });
  }
  $('#export')?.addEventListener('click', () => {
    const lines = ['Skunkworks Academy · SKA-DP-101 · Personal practice record',new Date().toISOString(),
      'Simulated results only. No verified grade or credential.', $('[data-progress]').textContent];
    slugs.forEach((slug,i) => {
      const data = read(slug);
      lines.push('',(i+1) + '. ' + all('.map h3')[i].textContent, 'Best knowledge check: ' + data.best + '/3', data.receipt || 'Lab pending');
    });
    const text = lines.join('\n');
    $('#copy-text').value = text;
    $('#copy-record').hidden = false;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    link.download = 'SKA-DP-101-practice.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href),60000);
  });
  $('#clear')?.addEventListener('click', () => {
    try {
      slugs.forEach(slug => localStorage.removeItem(key+slug));
      root.dispatchEvent(new Event('dp:clear'));
      memory.clear();
      $('#copy-text').value = '';
      $('#copy-record').hidden = true;
      paint();
      $('[data-saved]').textContent = 'Course results cleared.';
    } catch { $('[data-saved]').textContent = 'Storage unavailable. Could not confirm removal.'; }
  });
  addEventListener('pageshow', paint);
  addEventListener('storage', event => {
    if (event.key === null) memory.clear();
    else if (event.key.startsWith(key)) memory.delete(event.key.slice(key.length));
    else return;
    paint();
  });
  paint();
})();
