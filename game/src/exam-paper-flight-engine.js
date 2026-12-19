// Exam-paper flight physics: one deep core mechanic — energy management
// in fan wind. The paper glider has NO engine. Diving buys speed,
// climbing spends it, flying too slowly stalls the paper, and the only
// free lift in the classroom is the oscillating desk fans' gust cones.
// Altitude, speed and heading on the HUD are this state, verbatim.

import { ROOM, ANSWER_RINGS, DESK_FANS, BOOK_STACKS, PENCIL_TOWERS, MUG, RULER_RUNWAY } from './classroom-desk-terrain.js';

export const STALL_SPEED = 78;      // below this the paper stalls
export const MAX_SPEED = 300;
export const RING_COUNT = ANSWER_RINGS.length;

export function createFlight(seed = 1) {
  return {
    seed,
    t: 0,
    screen: 'title',           // title | flying | landed | crumpled
    x: 0, y: 230, z: 620,      // south end of the desk, facing the blackboard
    heading: 0,                // radians; 0 = north (-z), + = east
    pitch: 0.02,               // + climb, - dive
    bank: 0,                   // + bank right
    speed: 165,                // world units / s
    vy: 0,
    driftX: 0, driftZ: 0,     // fan-wind push, decays
    inFanWind: false,
    fanName: '',
    stalled: false,
    ringsAnswered: [],         // letters, in order answered
    nextRing: 0,               // index into ANSWER_RINGS (course order A..H is suggested, any order counts)
    banner: '',
    bannerT: 0,
    logIndex: 0,
    logT: 0,
    grade: null,               // filled on landing
    crumpleReason: '',
    shake: 0,
    windStrength: 0,           // 0..1 gust strength right now (HUD/sound/particles)
    screenSinceT: 0,           // state.t when the current screen began (transitions)
    bannerAge: 99,             // seconds since the banner appeared (pop-in)
    ringFlash: null,           // {letter,x,y,z,r,age} expanding flash on a correct answer
    gustCue: null,             // {kind:'enter'|'exit',age} fan-gust boundary cue
    scraps: [],                // particles {x,y,z,vx,vy,vz,life,rot,kind: paper|wind|spark}
  };
}

export function headingDeg(state) {
  const d = (state.heading * 180 / Math.PI) % 360;
  return Math.round((d + 360) % 360);
}
export function altitudeFt(state) { return Math.max(0, Math.round(state.y * 1.6)); }
export function speedKt(state) { return Math.round(state.speed * 0.62); }

// Where a fan's gust points right now (its head oscillates).
export function fanGustDir(fan, t) {
  return fan.dir + Math.sin(t * 0.55 + fan.phase) * fan.sweep;
}

// Is the paper inside any fan's gust cone? Returns {fan, strength 0..1}.
export function fanWindAt(state) {
  let best = null;
  for (const fan of DESK_FANS) {
    const dx = state.x - fan.x, dz = state.z - fan.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 780 || dist < 30) continue;
    const dir = fanGustDir(fan, state.t);
    // gust direction vector in xz (heading convention: 0 = -z)
    const gx = Math.sin(dir), gz = -Math.cos(dir);
    const along = (dx * gx + dz * gz) / dist;      // cos of angle off-axis
    const coneCos = 0.86 - dist / 780 * 0.18;      // cone widens with range
    if (along < coneCos) continue;
    const heightFade = state.y > 480 ? Math.max(0, 1 - (state.y - 480) / 160) : 1;
    const strength = (1 - dist / 780) * heightFade * (0.55 + 0.45 * along);
    if (!best || strength > best.strength) best = { fan, strength, gx, gz };
  }
  return best;
}

function spawnScraps(state, n, spread = 26, kind = 'paper') {
  for (let i = 0; i < n; i++) {
    const a = (state.t * 37 + i * 2.399) % (Math.PI * 2);
    state.scraps.push({
      x: state.x, y: state.y, z: state.z,
      vx: Math.cos(a) * spread, vy: 18 + (i % 5) * 7, vz: Math.sin(a) * spread,
      life: kind === 'spark' ? 1.1 : 1.6, rot: a, kind,
    });
  }
  if (state.scraps.length > 180) state.scraps.splice(0, state.scraps.length - 180);
}

export function setBanner(state, text, dur) {
  state.banner = text; state.bannerT = dur; state.bannerAge = 0;
}

// Wind streaks streaming past the paper inside a gust cone: spawned
// upwind of the glider, carried along the gust so the lift is visible.
function spawnWindStreaks(state, wind, dt) {
  const n = Math.random() < dt * (4 + wind.strength * 14) ? 2 : 0;
  for (let i = 0; i < n; i++) {
    const side = (Math.random() - 0.5) * 190, up = (Math.random() - 0.5) * 110;
    state.scraps.push({
      x: state.x - wind.gx * 150 - wind.gz * side,
      y: state.y + up,
      z: state.z - wind.gz * 150 + wind.gx * side,
      vx: wind.gx * (210 + wind.strength * 160), vy: 26 + wind.strength * 40,
      vz: wind.gz * (210 + wind.strength * 160),
      life: 0.85, rot: 0, kind: 'wind',
    });
  }
  if (state.scraps.length > 180) state.scraps.splice(0, state.scraps.length - 180);
}

// input: {pitch: -1..1 ( + climb), bank: -1..1 (+ right)}
export function stepFlight(state, input, dt) {
  if (state.screen !== 'flying') return state;
  dt = Math.min(dt, 0.05);
  state.t += dt;
  state.bannerT = Math.max(0, state.bannerT - dt);
  state.bannerAge += dt;
  if (state.ringFlash) { state.ringFlash.age += dt; if (state.ringFlash.age > 0.9) state.ringFlash = null; }
  state.logT += dt;
  if (state.logT > 9) { state.logT = 0; state.logIndex = (state.logIndex + 1) % 5; }

  // --- pitch & bank ease toward the pilot's hands; mushy when stalled
  const authority = state.stalled ? 0.35 : 1;
  const targetPitch = input.pitch * 0.52;
  state.pitch += (targetPitch - state.pitch) * Math.min(1, dt * 3.2 * authority);
  const targetBank = input.bank * 0.95;
  state.bank += (targetBank - state.bank) * Math.min(1, dt * 3.6 * authority);
  if (state.stalled) state.pitch += (-0.42 - state.pitch) * Math.min(1, dt * 2.2); // nose drops

  // --- energy: dive buys speed, climb spends it, drag pulls to trim
  const gravityAlongPath = -Math.sin(state.pitch) * 150;
  const drag = (state.speed - 138) * 0.55;
  state.speed += (gravityAlongPath - drag) * dt;
  state.speed = Math.max(38, Math.min(MAX_SPEED, state.speed));
  state.stalled = state.speed < STALL_SPEED;

  // --- fan wind: the only engine
  const wind = fanWindAt(state);
  state.windStrength = wind ? wind.strength : 0;
  const wasInFanWind = state.inFanWind;
  state.inFanWind = !!wind && wind.strength > 0.12;
  // Crossing a gust boundary is the moment the energy economy changes,
  // so it gets its own cue (renderer draws it, then it ages out).
  if (state.inFanWind !== wasInFanWind) {
    state.gustCue = { kind: state.inFanWind ? 'enter' : 'exit', age: 0 };
  } else if (state.gustCue) {
    state.gustCue.age += dt;
    if (state.gustCue.age > 0.85) state.gustCue = null;
  }
  state.fanName = wind ? wind.fan.name : '';
  let lift = 0;
  if (wind) {
    lift = wind.strength * 125;
    state.driftX += wind.gx * wind.strength * 130 * dt;
    state.driftZ += wind.gz * wind.strength * 130 * dt;
    state.speed = Math.min(MAX_SPEED, state.speed + wind.strength * 16 * dt);
    spawnWindStreaks(state, wind, dt);
    if (wind.strength > 0.45 && Math.random() < dt * 6) spawnScraps(state, 2, 14);
  }
  state.driftX *= Math.pow(0.35, dt);
  state.driftZ *= Math.pow(0.35, dt);

  // --- vertical: pitch flight minus paper sink (worse when slow/stalled)
  const sink = state.stalled ? 68 : 16 + Math.max(0, 120 - state.speed) * 0.35;
  state.vy = Math.sin(state.pitch) * state.speed * 0.82 - sink + lift;

  // --- heading: bank turns you, slower when fast, tighter when slow
  state.heading += state.bank * dt * (150 / Math.max(80, state.speed)) * 1.15;

  const dirX = Math.sin(state.heading), dirZ = -Math.cos(state.heading);
  state.x += (dirX * state.speed * Math.cos(state.pitch) + state.driftX) * dt;
  state.z += (dirZ * state.speed * Math.cos(state.pitch) + state.driftZ) * dt;
  state.y += state.vy * dt;
  state.shake = state.stalled ? Math.min(1, state.shake + dt * 3) : Math.max(0, state.shake - dt * 2.5);
  if (state.stalled && Math.random() < dt * 7) spawnScraps(state, 1, 20); // fluttering paper sheds scraps

  // --- room walls: bounce the paper back, lose speed, no instant death
  if (state.x < ROOM.minX + 40 || state.x > ROOM.maxX - 40 || state.z < ROOM.minZ + 40 || state.z > ROOM.maxZ - 40) {
    state.x = Math.max(ROOM.minX + 40, Math.min(ROOM.maxX - 40, state.x));
    state.z = Math.max(ROOM.minZ + 40, Math.min(ROOM.maxZ - 40, state.z));
    state.heading += Math.PI * 0.9;
    state.speed = Math.max(95, state.speed * 0.72);
    setBanner(state, 'WALL! THE PAPER BOUNCES OFF THE CLASSROOM', 2.2);
    spawnScraps(state, 10);
  }
  if (state.y > ROOM.ceiling) { state.y = ROOM.ceiling; state.pitch = Math.min(state.pitch, -0.05); }

  // --- answer rings
  for (const ring of ANSWER_RINGS) {
    if (state.ringsAnswered.includes(ring.letter)) continue;
    const d = Math.hypot(state.x - ring.x, state.y - ring.y, state.z - ring.z);
    if (d < ring.r * 0.92) {
      state.ringsAnswered.push(ring.letter);
      setBanner(state, `ANSWER ${ring.letter} — CORRECT!  (${state.ringsAnswered.length} OF ${RING_COUNT})`, 2.6);
      state.ringFlash = { letter: ring.letter, x: ring.x, y: ring.y, z: ring.z, r: ring.r, age: 0 };
      spawnScraps(state, 14, 46, 'spark');   // gold ink-spark burst
      spawnScraps(state, 8, 34);             // plus paper confetti
      const idx = ANSWER_RINGS.findIndex((r) => !state.ringsAnswered.includes(r.letter));
      state.nextRing = idx === -1 ? RING_COUNT : idx;
    }
  }

  // --- collisions: book mountains, pencil towers, the mug
  for (const b of BOOK_STACKS) {
    if (Math.abs(state.x - b.x) < b.w / 2 && Math.abs(state.z - b.z) < b.d / 2 && state.y < b.h) {
      return crumple(state, `CRUMPLED INTO ${b.title}. THE PAPER IS NOW A BALL.`);
    }
  }
  for (const p of PENCIL_TOWERS) {
    if (Math.hypot(state.x - p.x, state.z - p.z) < 34 && state.y < p.h) {
      return crumple(state, 'SPEARED ON A PENCIL TOWER. GRAPHITE EVERYWHERE.');
    }
  }
  if (Math.hypot(state.x - MUG.x, state.z - MUG.z) < MUG.r && state.y < MUG.h) {
    return crumple(state, 'DUNKED IN THE TEACHER\'S TEA. INK RUNS. F.');
  }

  // --- ground contact: runway landing, desk belly-landing, or crumple
  if (state.y <= 4) {
    state.y = 4;
    const onRunway = Math.abs(state.x - RULER_RUNWAY.x) < RULER_RUNWAY.halfWidth &&
      state.z < RULER_RUNWAY.zNear && state.z > RULER_RUNWAY.zFar;
    const gentle = state.speed < 165 && state.vy > -85;
    if ((onRunway && gentle) || (gentle && state.speed < 125)) {
      // touchdown feel: shake + paper-dust puff scaled by how hard we arrived
      state.shake = Math.min(1, 0.25 + Math.abs(state.vy) / 110 + Math.max(0, state.speed - 110) / 220);
      spawnScraps(state, 16, 52);
      state.screen = 'landed';
      state.screenSinceT = state.t;
      state.grade = gradeLanding(state, onRunway);
    } else {
      return crumple(state, onRunway
        ? 'TOO FAST FOR THE RULER RUNWAY — SKIDDED OFF THE DESK.'
        : 'NOSE-FIRST INTO THE DESK. THE PAPER FOLDS IN HALF.');
    }
  }

  // --- particles
  for (const s of state.scraps) {
    s.life -= dt; s.x += s.vx * dt; s.z += s.vz * dt;
    s.y += s.vy * dt; if (s.kind !== 'wind') s.vy -= 55 * dt; s.rot += dt * 4;
  }
  state.scraps = state.scraps.filter((s) => s.life > 0);
  return state;
}

function crumple(state, reason) {
  state.screen = 'crumpled';
  state.screenSinceT = state.t;
  state.crumpleReason = reason;
  state.shake = 1;
  spawnScraps(state, 26, 60);
  return state;
}

// The exam grade: rings answered + landing quality.
export function gradeLanding(state, onRunway) {
  const rings = state.ringsAnswered.length;
  const centerline = onRunway ? Math.max(0, 1 - Math.abs(state.x - RULER_RUNWAY.x) / RULER_RUNWAY.halfWidth) : 0;
  const softness = Math.max(0, 1 - Math.abs(state.vy) / 85);
  const score = rings * 10 + (onRunway ? 14 : 4) + centerline * 4 + softness * 2;
  const letter = score >= 92 ? 'A+' : score >= 80 ? 'A' : score >= 66 ? 'B' : score >= 50 ? 'C' : score >= 34 ? 'D' : 'F';
  return {
    letter, score: Math.round(score), rings, onRunway,
    centerline: Math.round(centerline * 100),
    verdict: onRunway
      ? (rings === RING_COUNT ? 'PERFECT PAPER. THE TEACHER FRAMES IT.' : 'LANDED ON THE RULER. NEAT WORK.')
      : 'BELLY-LANDED ON THE NOTEBOOK. MESSY, BUT ALIVE.',
  };
}

export function startFlight(state) {
  const fresh = createFlight(state.seed);
  fresh.screen = 'flying';
  setBanner(fresh, 'QUESTION A AHEAD — RIDE THE FAN WIND!', 3);
  return fresh;
}
