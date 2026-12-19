// Boot, input and the game loop. Keyboard: arrows / WASD bank, climb and
// dive; the mouse steers by offset from screen centre. ?shot=cover|title|
// rings|landing poses a frozen scene for screenshots (real renders of
// this same code, never edited).
import { createFlight, stepFlight, startFlight, gradeLanding } from './exam-paper-flight-engine.js';
import { renderFlight } from './paper-glider-renderer.js';
import { FanWindSound } from './fan-wind-sound-synth.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 800;
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261219);
let state = createFlight(seed);
const sound = new FanWindSound();
const keys = new Set();
let mouse = null;
let lastRings = 0;
let lastScreen = state.screen;

function poseShot(name) {
  const s = createFlight(seed);
  s.t = 7.3;
  if (name === 'cover') {
    Object.assign(s, {
      // Offset left of ring A and a touch lower, so the target ring sits
      // clear of the glider's body, up and to the right, at thumbnail size.
      screen: 'flying', x: -155, y: 258, z: 430, heading: 0.1, pitch: 0.1,
      bank: -0.18, speed: 196, ringsAnswered: [], nextRing: 0,
      banner: 'QUESTION A AHEAD — RIDE THE FAN WIND!', bannerT: 2.4, bannerAge: 1,
      inFanWind: true, windStrength: 0.62, fanName: 'FAN 5 · BEHIND YOU', logIndex: 0,
    });
  } else if (name === 'title') {
    Object.assign(s, { screen: 'title', x: 0, y: 290, z: 120, heading: 0.04, pitch: 0.06, bank: 0.18, speed: 175 });
  } else if (name === 'rings') {
    Object.assign(s, {
      screen: 'flying', x: 90, y: 378, z: -520, heading: 0.5, pitch: 0.1,
      bank: 0.46, speed: 232, ringsAnswered: ['A', 'B'], nextRing: 2,
      banner: '', bannerT: 0, inFanWind: true, windStrength: 0.55, fanName: 'FAN 2 · TEACHER DESK', logIndex: 4,
    });
  } else if (name === 'landing') {
    Object.assign(s, {
      screen: 'landed', x: 12, y: 4, z: -1335, heading: 0, pitch: 0,
      bank: 0, speed: 96, vy: -22,
      ringsAnswered: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], nextRing: 8, logIndex: 1,
    });
    s.grade = gradeLanding(s, true);
  }
  return s;
}

const shotName = params.get('shot');
if (shotName) state = poseShot(shotName);

function begin() {
  sound.ensure();
  state = startFlight(state);
  lastRings = 0;
}

addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys.add(e.key.toLowerCase());
  if ((e.key === 'Enter' || e.key === ' ') && state.screen !== 'flying') begin();
  if (e.key.toLowerCase() === 'r' && state.screen !== 'title') begin();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
});
canvas.addEventListener('pointerdown', () => {
  sound.ensure();
  if (state.screen !== 'flying') begin();
});

function readInput() {
  let pitch = 0, bank = 0;
  if (keys.has('arrowup') || keys.has('w')) pitch += 1;
  if (keys.has('arrowdown') || keys.has('s')) pitch -= 1;
  if (keys.has('arrowright') || keys.has('d')) bank += 1;
  if (keys.has('arrowleft') || keys.has('a')) bank -= 1;
  if (pitch === 0 && bank === 0 && mouse && state.screen === 'flying') {
    bank = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.6));
    pitch = Math.max(-1, Math.min(1, (0.46 - mouse.y) * 2.6));
  }
  return { pitch, bank };
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shotName) {
    state.t += dt; // fans spin and scarves flutter; the pose itself is frozen
  } else if (state.screen === 'flying') {
    stepFlight(state, readInput(), dt);
    if (state.ringsAnswered.length > lastRings) {
      lastRings = state.ringsAnswered.length;
      sound.chime(lastRings);
    }
    if (state.screen === 'crumpled' && lastScreen === 'flying') sound.crumple();
    if (state.screen === 'landed' && lastScreen === 'flying') { sound.thud(); sound.chime(8); }
    lastScreen = state.screen;
    sound.update(state.speed / 300, state.inFanWind ? state.windStrength : 0, state.stalled);
  } else {
    state.t += dt;
    // let touchdown/crumple shake and particles settle behind the plaque
    state.shake = Math.max(0, state.shake - dt * 1.8);
    for (const sc of state.scraps) {
      sc.life -= dt; sc.x += sc.vx * dt; sc.z += sc.vz * dt;
      sc.y += sc.vy * dt; if (sc.kind !== 'wind') sc.vy -= 55 * dt; sc.rot += dt * 4;
    }
    state.scraps = state.scraps.filter((sc) => sc.life > 0);
    // gentle idle drift behind the title / result plaques
    state.bank = Math.sin(state.t * 0.5) * 0.22;
    state.pitch = 0.05 + Math.sin(state.t * 0.7) * 0.05;
  }
  renderFlight(ctx, state, W, H);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook for the screenshot / autotest driver.
window.__finalExam = {
  get state() { return state; },
  start: begin,
  step: (input, dt) => stepFlight(state, input, dt),
};
