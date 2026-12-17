import {renderer} from './renderer.mjs';
import {scene} from './scenes.mjs';

export function createPlayer(root, slug, initial, fallback) {
  const find = selector => root.querySelector(selector);
  const panel = find('.viewport'), canvas = find('canvas'), camera = find('.camera');
  const motion = find('#motion'), info = find('#render-info');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl2', {alpha:true, antialias:true, powerPreference:'low-power'});
  if (!gl) throw new Error('WebGL2 unavailable');
  let gpu = renderer(gl);
  let state = initial, paused = reduced.matches, visible = true, lost = false;
  let frame = 0, last = 0, elapsed = 0, drag = null, dirty = true;
  const weights = [0,0,0];
  weights[state] = 1;
  const yaw0 = slug === 'handover' ? -0.22 : 0.32, pitch0 = slug === 'paths' ? 0.35 : 0.45;
  let yaw = yaw0, pitch = pitch0;
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  const labels = [];
  let width, height;
  function resize() {
    width = panel.clientWidth;
    height = panel.clientHeight;
    const ratio = Math.min(1.6, devicePixelRatio || 1, 1280/width, 900/height);
    canvas.width = Math.round(width*ratio);
    canvas.height = Math.round(height*ratio);
    dirty = true;
    request();
  }
  function place(tags, project) {
    while (labels.length < tags.length) {
      const badge = document.createElement('span');
      find('.tags').append(badge);
      labels.push(badge);
    }
    const taken = [];
    labels.forEach((badge, i) => {
      const tag = tags[i];
      badge.hidden = !tag;
      if (!tag) return;
      if (badge.textContent !== tag.text) {
        badge.textContent = tag.text;
        badge.style.color = '#' + tag.ink.toString(16).padStart(6,'0');
      }
      const [u,v] = project(tag.pos);
      const w = badge.offsetWidth, h = badge.offsetHeight;
      const x = clamp(u - w/2,5,width-w-5);
      let y = clamp(v - h/2,28,height-60-h);
      const conflicts = top => taken.some(r => x < r.x + r.w+3 && x+w+3 > r.x && top < r.y+h+2 && top+h+2 > r.y);
      for (let n=1; n<=8 && conflicts(y); n++) {
        y = clamp(v-h/2 + (n%2 ? 1 : -1) * Math.ceil(n/2)*(h+3),28,height-60-h);
      }
      taken.push({x,y,w});
      badge.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    });
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = last = 0;
  }
  function request() {
    if (!frame && visible && !document.hidden && !lost && (dirty || !paused)) frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    frame = 0;
    if (!width || !height || lost || !visible || document.hidden) return;
    if (!dirty && now-last < 1000/30-1) { request(); return; }
    const dt = last ? clamp((now-last)/1000,0,0.07) : 0;
    last = now;
    if (!paused) elapsed += dt;
    for (let i=0;i<3;i++) {
      const target = Number(i === state);
      weights[i] = paused || Math.abs(target-weights[i]) < 0.001 ? target :
        target + (weights[i]-target) * Math.exp(-7*dt);
    }
    try {
      const data = scene(gpu.box,slug,state,weights,elapsed);
      const project = gpu.draw(width,height,yaw,pitch,data.span,data.centre);
      place(data.tags,project);
    } catch {
      lost = true;
      stop();
      gpu.dispose();
      fallback();
      return;
    }
    if (panel.dataset.view !== 'webgl') {
      panel.dataset.view = 'webgl';
      camera.hidden = false;
      info.textContent = 'Drag sideways to turn, or use the arrows. Moving lights illustrate flow or activity. Models are schematic.';
    }
    dirty = false;
    request();
  }
  function update() { dirty = true; request(); }
  function pause(value) {
    paused = value;
    motion.textContent = paused ? 'Play' : 'Pause';
    stop();
    update();
  }
  function turn(amount) {
    yaw = clamp(yaw + amount,-1.12,1.12);
    update();
  }
  find('#left').addEventListener('click', () => turn(-0.26));
  find('#right').addEventListener('click', () => turn(0.26));
  find('#home-view').addEventListener('click', () => { yaw = yaw0; pitch = pitch0; update(); });
  motion.addEventListener('click', () => pause(!paused));
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) { drag = null; return; }
    canvas.setPointerCapture(event.pointerId);
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY};
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    if (event.pointerType === 'mouse') pitch = clamp(pitch+(event.clientY-drag.y)/height*1.2,0.2,0.69);
    turn((drag.x-event.clientX)*3/width);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  reduced.addEventListener('change', () => pause(reduced.matches));
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : update());
  window.addEventListener('pagehide', event => {
    stop();
    if (!event.persisted) { lost = true; gpu.dispose(); }
  });
  window.addEventListener('pageshow', update);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    stop();
    fallback();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    try {
      gpu = renderer(gl);
      lost = false;
      update();
    } catch { fallback(); }
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      // A deep link can cross both boundaries during the first layout.
      // The last report reflects the position after the browser scrolls.
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) update(); else stop();
    }).observe(panel);
  }
  new ResizeObserver(resize).observe(panel);
  resize();
  pause(paused);
  return {select(value) { state = value; update(); }};
}
