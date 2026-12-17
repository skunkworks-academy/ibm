import {exercises, accepts} from './prompts.mjs';

const root = document.querySelector('#workshop');
const slug = root.closest('main').dataset.lesson;
const get = selector => root.querySelector(selector);
const stages = [...root.querySelectorAll('[data-stage]')];
const notes = [...root.querySelectorAll('[data-note]')];
const viewport = get('.viewport');
const steps = exercises[slug];
const history = [];
const line = get('#line');
const transcript = get('#transcript');
const coach = get('#coach');
let index = 0;
let scene = 0;
let cursor = 0;
let vars = {};
let player;

function select(value) {
  scene = value;
  stages.forEach((button, i) => {
    button.setAttribute('aria-pressed', String(value === i));
    notes[i].hidden = value !== i;
  });
  get('.scene-id span').textContent = stages[value].textContent;
  get('.alternative p').textContent = notes[value].textContent;
  const step = steps[index];
  get('#return-state').textContent = step && value !== step.scene ?
    'Submitting returns the model to “' + stages[step.scene].textContent + '”.' : '';
  player?.select(value);
}

function fallback() {
  viewport.dataset.view = 'summary';
  get('.camera').hidden = true;
  get('#render-info').textContent = '3D unavailable. Use the three states to inspect the same scenario in text.';
}

async function startModel() {
  try {
    const {createPlayer} = await import('./player.mjs');
    player = createPlayer(root, slug, scene, fallback);
  } catch { fallback(); }
}

// Defer graphics work until this lesson aid approaches the visible page.
if ('IntersectionObserver' in window) {
  const start = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    start.disconnect();
    startModel();
  }, {rootMargin: '180px'});
  start.observe(root);
} else startModel();

function example(open) {
  get('#example').hidden = !open;
  get('#hint').textContent = open ? 'Hide example' : 'Show example';
  get('#hint').setAttribute('aria-expanded', String(open));
}

function log(text, kind) {
  const row = document.createElement('div');
  row.className = kind;
  row.textContent = text;
  transcript.append(row);
  transcript.scrollTop = transcript.scrollHeight;
}

function advance() {
  const step = steps[index];
  line.value = '';
  example(false);
  get('#console').hidden = !step;
  get('#console').toggleAttribute('data-reply', Boolean(step?.prompt));
  get('#hint').hidden = !step;
  get('#step').textContent = step ? 'Step ' + (index + 1) + ' / ' + steps.length : 'Completed';
  if (step) {
    select(step.scene);
    get('#prompt').textContent = step.prompt || '$';
    get('#console button').textContent = step.prompt ? 'Enter ↵' : 'Run ↵';
    get('#task').textContent = stages[step.scene].textContent + ' · ' + step.task;
    get('#example code').textContent = step.example;
    line.placeholder = step.prompt ? 'Enter value' : 'Type a command';
    line.inputMode = step.prompt && /^\d+$/.test(step.example) ? 'numeric' : 'text';
  } else {
    get('#task').textContent = 'Exercise complete. Compare the model states or continue to the lesson.';
    try { localStorage.setItem('ska-aix-101:v1:' + slug + ':workshop', '1'); }
    catch { coach.textContent += ' Browser storage is unavailable. Completion was not saved.'; }
    get('#restart').focus({preventScroll: true});
  }
}

function restart() {
  vars = {};
  index = cursor = history.length = 0;
  transcript.replaceChildren();
  log('AIX 7.3  /  ksh  ·  Guided simulation', 'banner');
  coach.textContent = 'Use Enter to submit. ↑ and ↓ recall previous commands. Show example gives you the syntax.';
  advance();
}

stages.forEach((button, i) => button.addEventListener('click', () => select(i)));
get('#hint').addEventListener('click', () => example(get('#example').hidden));
get('#insert').addEventListener('click', () => {
  line.value = steps[index].example;
  line.focus();
});
get('#restart').addEventListener('click', () => { restart(); line.focus(); });
line.addEventListener('keydown', event => {
  if (event.isComposing || steps[index]?.prompt || !history.length || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  cursor = Math.max(0, Math.min(history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
  line.value = history[cursor] || '';
});
get('#console').addEventListener('submit', event => {
  event.preventDefault();
  const step = steps[index];
  if (!step) return;
  const answer = line.value.trim();
  select(step.scene);
  if (!accepts(step, answer)) {
    coach.textContent = step.prompt ?
      'The shell is waiting for a value. Check the snapshot and enter the requested value without a command.' :
      answer.startsWith('$ ') ? 'Leave off the $ prompt. Type only the command.' :
      'Try the requested command. Check flags, spaces and quotes, or open Show example. Other commands are unavailable.';
    line.select();
    return;
  }
  if (step.prompt) vars[step.name] = answer;
  else { history.push(answer); cursor = history.length; }
  log((step.prompt || '$ ') + answer, 'entered');
  const output = typeof step.output === 'function' ? step.output(vars) : step.output;
  if (output) log(output, 'answer');
  coach.textContent = step.feedback;
  index++;
  advance();
  if (steps[index]) line.focus({preventScroll: true});
});
restart();
root.dataset.ready = 'true';
