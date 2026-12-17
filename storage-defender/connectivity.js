// Independent teaching traces. Nothing in this activity contacts a support service.
(() => {
  'use strict';
  const root = document.querySelector('#ibm-learning.dp[data-page="connectivity"]');
  if (!root) return;
  const get = id => root.querySelector('#' + id);
  const ticket = get('ticket'), cause = get('cause'), remedy = get('remedy');
  const output = get('decision-result'), inspect = get('inspect-log'), next = get('next-ticket');
  const lookup = 'DNS    support.lab.example → 192.0.2.40';
  const tcp = 'TCP    Connected to 192.0.2.40 on port 443';
  const secure = 'TLS    Hostname, dates and trust chain verified';
  const incidents = [
    {
      key: 'dns', label: 'DNS resolution', fix: 'Restore DNS settings',
      log: ['DNS    Resolver 10.0.1.9 timed out twice', 'TCP    No address available',
        'PEER   10.0.1.4 used 10.0.1.2 and resolved the name',
        'PLAN   Approved resolver for this subnet is 10.0.1.2'],
      clue: 'The first lookup uses a resolver outside the approved configuration. There is no address for a connection yet.',
      plan: 'Restore the approved resolver on this node and repeat the name lookup.',
      proof: 'DNS    10.0.1.2 returned 192.0.2.40'
    },
    {
      key: 'deny', label: 'Outbound policy deny', fix: 'Review outbound rule',
      log: [lookup, 'TCP    Timeout after 10 s',
        'EDGE   08:15 UTC • 10.0.1.3 → 192.0.2.40 TCP/443 DENY',
        'PLAN   Approved flow missing after a policy refresh'],
      clue: 'The matching deny and approved flow establish a policy mismatch. A timeout on its own would be inconclusive.',
      plan: 'Ask the firewall owner to restore only the approved outbound flow for the documented destination and port.',
      proof: 'EDGE   Matching approved outbound flow allowed'
    },
    {
      key: 'clock', label: 'Node clock skew', fix: 'Resynchronise time',
      log: [lookup, tcp, 'TLS    Certificate is not yet valid', 'CERT   Valid 01 Jun 2026 to 31 May 2027',
        'NODE   02 May 2026 • time source unreachable', 'PEER   17 Dec 2026 • trusted time confirmed'],
      clue: 'The certificate is valid at the trusted date. The node is evaluating it with an earlier clock.',
      plan: 'Restore the approved Network Time Protocol (NTP) source and verify synchronisation before repeating TLS validation.',
      proof: 'TIME   Clock synchronised with trusted source'
    },
    {
      key: 'proxy', label: 'Proxy authentication', fix: 'Review proxy identity',
      log: ['PROXY  Connection to the managed proxy succeeded', 'TUNNEL support.lab.example:443',
        'HTTP   407 Proxy Authentication Required', 'PROXY  Service identity missing from approved group', 'TLS    Origin session never started'],
      clue: 'The proxy answered before a secure session reached the destination. It requires an authorised identity.',
      plan: 'Have the proxy owner verify the supported authentication method and restore approved service access through the credential manager.',
      proof: 'PROXY  Tunnel established with approved identity'
    },
    {
      key: 'route', label: 'Missing route', fix: 'Restore approved route',
      log: [lookup, 'ROUTE  No matching route to 192.0.2.40', 'NODE   Default gateway missing after interface change',
        'PEER   Same subnet • approved gateway present', 'TCP    No connection attempted'],
      clue: 'DNS returned an address. The node has no route to it, so no outbound connection reached the firewall.',
      plan: 'Compare the supported interface and gateway configuration with the subnet plan. Ask the network owner to restore the missing route.',
      proof: 'ROUTE  Approved gateway selected for the destination'
    },
    {
      key: 'service', label: 'Service unavailable', fix: 'Wait and recheck',
      log: [lookup, tcp, secure, 'HTTP   503 Service Unavailable • Retry-After 120 s',
        'PEER   Same 503 response', 'NOTICE Confirmed service maintenance ending at 08:17 UTC'],
      clue: 'The HTTPS exchange reached a responder. A second node and the maintenance notice corroborate a temporary service outage.',
      plan: 'Respect the retry interval, verify service recovery and escalate recurring failures with the response identifier.',
      proof: '08:18 UTC • maintenance ended, retry interval elapsed'
    },
    {
      key: 'trust', label: 'Incomplete trust chain', fix: 'Repair trust chain',
      log: [lookup, tcp, 'TLS    Unable to verify issuer', 'TIME   Within certificate validity window',
        'PEER   Same error on a second node', 'REVIEW Security team confirms a missing intermediate certificate at the gateway'],
      clue: 'The security review confirms a missing issuer certificate on the shared path. A time correction would leave the chain incomplete.',
      plan: 'Ask the gateway owner to restore the verified intermediate certificate through the approved change process. Keep certificate validation enabled.',
      proof: 'TLS    Complete chain presented by the gateway'
    },
    {
      key: 'isolated', label: 'Approved isolation', fix: 'Record restriction',
      log: [lookup, 'TCP    Timeout after 10 s', 'EDGE   Matching outbound deny on the training subnet',
        'PLAN   LAB-08 • external access prohibited', 'OWNER  Isolation confirmed for the entire exercise'],
      clue: 'The deny matches the approved isolation plan. A failed connection is expected here.',
      plan: 'Keep the restriction. Record the impact, owner and approved offline support process. Confirm prerequisites before proceeding.',
      proof: 'POLICY LAB-08 retained\nTCP    External path remains unavailable'
    }
  ];
  // Present causes and actions in different orders, independent of ticket number.
  const choices = (field, label, names) => {
    field.add(new Option(label, ''));
    for (const item of [...incidents].sort((a,b) => a[names].localeCompare(b[names]))) {
      field.add(new Option(item[names], item.key));
    }
  };
  choices(cause, 'Select a cause', 'label');
  choices(remedy, 'Select an action', 'fix');
  remedy.add(new Option('Skip TLS checks', 'skip'));
  const unsafe = 'Keep certificate verification enabled. Skipping it removes evidence of server identity and leaves the cause unresolved.';
  const ticketName = i => 'Ticket ' + String(i+1).padStart(2, '0');
  const states = incidents.map((item, i) => {
    ticket.add(new Option(ticketName(i), item.key));
    return {};
  });
  const current = () => states[ticket.selectedIndex];
  const planText = () => {
    get('plan-note').textContent = remedy.value === 'skip' ? unsafe :
      incidents.find(item => item.key === remedy.value)?.plan || '';
  };
  const disclose = open => {
    get('investigation').hidden = !open;
    inspect.setAttribute('aria-expanded', String(open));
    inspect.textContent = open ? 'Hide verbose output' : 'Show verbose output';
    current().open = open;
  };
  function render() {
    const i = ticket.selectedIndex, item = incidents[i], state = current();
    const total = states.filter(s => s.done).length;
    const passed = state.done && item.key !== 'isolated';
    const count = total + ' of ' + incidents.length + ' handled';
    ticket.options[i].textContent = ticketName(i) + (state.done ? ' · Handled' : '');
    get('ticket-count').textContent = count;
    get('check-status').textContent = passed ? 'Passed' : 'Failed';
    get('check-status').classList.toggle('passed', Boolean(passed));
    get('check-message').textContent = passed ? 'Rerun verified on the original node.' :
      state.done ? 'Expected restriction documented. Connectivity remains unavailable.' :
      'Check verbose output for more information.';
    get('trace').textContent = ['SIMULATED  /  INITIAL CHECK  /  08:15 UTC', 'NODE   10.0.1.3 → support.lab.example:443',
      ...item.log, 'RESULT Failed'].join('\n');
    disclose(!!state.open);
    cause.value = state.cause || '';
    remedy.value = state.action || '';
    planText();
    get('decision').hidden = !!state.done;
    output.classList.toggle('passed', !!passed);
    output.classList.toggle('documented', !!state.done && !passed);
    output.textContent = state.message || '';
    get('retest').hidden = !state.log;
    get('retest').textContent = state.log || '';
    next.hidden = !state.done || total === incidents.length;
    if (state.done && total === incidents.length) output.textContent += ' All tickets handled. Continue to the knowledge checks.';
  }
  ticket.addEventListener('change', render);
  inspect.addEventListener('click', () => disclose(!current().open));
  get('decision').addEventListener('change', () => {
    Object.assign(current(), {cause:cause.value, action:remedy.value, message:'', log:''});
    planText();
    output.textContent = '';
    get('retest').hidden = true;
  });
  get('decision').addEventListener('submit', event => {
    event.preventDefault();
    const state = current(), item = incidents[ticket.selectedIndex];
    state.done = cause.value === item.key && remedy.value === item.key;
    state.log = '';
    if (remedy.value === 'skip') state.message = 'Action blocked. ' + unsafe;
    else if (cause.value !== item.key) state.message = 'Review the diagnosis. ' + item.clue;
    else if (!state.done) state.message = 'Cause identified. That action leaves the failure in place. ' + item.clue;
    else {
      state.message = (item.key === 'isolated' ? 'Restriction documented. ' : 'Check passed. ') + item.clue + ' ' + item.plan;
      state.log = ['SIMULATED  /  RERUN  /  10.0.1.3', item.proof,
        ...(item.key === 'isolated' ? ['RESULT Failed • expected restriction'] :
          [secure, 'HTTP   200 OK', 'RESULT Passed'])].join('\n');
    }
    if (!state.done) state.log = 'SIMULATED  /  CHANGE WITHHELD\nRESULT Failed • original evidence retained';
    render();
    output.focus();
  });
  next.addEventListener('click', () => {
    const start = ticket.selectedIndex;
    for (let offset=1; offset<=states.length; offset++) {
      const i = (start + offset) % states.length;
      if (!states[i].done) { ticket.selectedIndex = i; break; }
    }
    render();
    ticket.focus();
  });
  get('replay-ticket').addEventListener('click', () => {
    states[ticket.selectedIndex] = {};
    render();
    inspect.focus();
  });
  render();

  const quiz = get('connect-quiz'), score = get('connect-score');
  const questions = [...quiz.querySelectorAll('fieldset')];
  function clearAnswers() {
    for (const question of questions) question.querySelector('.result').hidden = true;
    score.textContent = '';
  }
  quiz.addEventListener('change', clearAnswers);
  quiz.addEventListener('reset', clearAnswers);
  quiz.addEventListener('submit', event => {
    event.preventDefault();
    let correct = 0;
    for (const question of questions) {
      const right = question.querySelector('input:checked').value === question.dataset.correct;
      const explanation = question.querySelector('.result');
      explanation.hidden = false;
      explanation.classList.toggle('passed', right);
      explanation.querySelector('strong').textContent = right ? 'Correct.' : 'Try again.';
      if (right) correct++;
    }
    const passed = correct === questions.length;
    score.textContent = correct + ' of ' + questions.length + (passed ? ' correct. Knowledge checks complete.' : ' correct. Review the explanations and retry.');
    score.classList.toggle('passed', passed);
    score.focus();
  });
})();
