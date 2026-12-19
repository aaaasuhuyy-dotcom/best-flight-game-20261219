// The classroom the exam paper flies over: a giant desk landscape.
// Book-stack mountains, pencil towers, a mug, oscillating desk fans whose
// wind is the only engine, eight answer rings, and the teacher's-desk
// ruler runway. All positions in world units; x east, z south, y up.
// The paper starts at the south end and flies north (-z) toward the
// blackboard wall.

export const ROOM = { minX: -950, maxX: 950, minZ: -1500, maxZ: 1500, ceiling: 620 };

// Eight answer rings: the exam questions. Each is a golden ring with a
// letter plaque; flying through one answers that question.
export const ANSWER_RINGS = [
  { letter: 'A', x: 0,    y: 210, z: -260,  r: 78, note: 'warm-up: straight through' },
  { letter: 'B', x: -330, y: 300, z: -560,  r: 74, note: 'bank left, climb on fan wind' },
  { letter: 'C', x: 300,  y: 380, z: -830,  r: 72, note: 'high over the mug' },
  { letter: 'D', x: 40,   y: 250, z: -1080, r: 70, note: 'dive to regain speed' },
  { letter: 'E', x: -420, y: 190, z: -700,  r: 70, note: 'low past the pencil towers' },
  { letter: 'F', x: 430,  y: 300, z: -420,  r: 72, note: 'the fan gust carries you' },
  { letter: 'G', x: -140, y: 430, z: -1240, r: 68, note: 'near the blackboard clock' },
  { letter: 'H', x: 150,  y: 300, z: -1330, r: 68, note: 'last question, then land' },
];

// Desk fans: the only engine a paper glider has. Each fan oscillates,
// sweeping its gust cone; inside the cone you gain lift and a push.
export const DESK_FANS = [
  { x: -520, z: -180,  dir: 0.5,  sweep: 0.55, phase: 0.0, name: 'FAN 1 · WINDOW SIDE' },
  { x: 560,  z: -520,  dir: -2.4, sweep: 0.5,  phase: 1.7, name: 'FAN 2 · TEACHER DESK' },
  { x: -600, z: -950,  dir: 1.1,  sweep: 0.6,  phase: 3.1, name: 'FAN 3 · BOOKSHELF' },
  { x: 520,  z: -1180, dir: -1.9, sweep: 0.45, phase: 4.4, name: 'FAN 4 · BLACKBOARD' },
  { x: 0,    z: 420,   dir: 0.15, sweep: 0.4,  phase: 2.2, name: 'FAN 5 · BEHIND YOU' },
];

// Book-stack mountains: boxes the paper must not crumple into.
export const BOOK_STACKS = [
  { x: -560, z: -420, w: 300, d: 220, h: 190, title: 'HISTORY',  color: '#c94f42', top: '#e8b4a0' },
  { x: 590,  z: -900, w: 340, d: 240, h: 250, title: 'GEOGRAPHY', color: '#2e7d7b', top: '#a8d8d2' },
  { x: -620, z: -1180, w: 300, d: 230, h: 300, title: 'MATHS',   color: '#34548f', top: '#aec6e8' },
  { x: 640,  z: -240, w: 260, d: 200, h: 150, title: 'POETRY',   color: '#7a4f9e', top: '#d3bce8' },
  { x: -180, z: -980, w: 240, d: 190, h: 130, title: 'SCIENCE',  color: '#d98a2b', top: '#f2d3a0' },
  { x: 240,  z: -640, w: 220, d: 180, h: 110, title: 'ART',      color: '#c94f7c', top: '#f0bcd2' },
];

// Pencil towers standing in a mug-pot and stuck in an eraser.
export const PENCIL_TOWERS = [
  { x: -360, z: -760, h: 340, color: '#f2b63c' },
  { x: -300, z: -820, h: 290, color: '#e4572e' },
  { x: 380,  z: -1020, h: 360, color: '#2e9e6b' },
  { x: 700,  z: -660, h: 300, color: '#34548f' },
  { x: -720, z: -620, h: 320, color: '#c94f7c' },
];

export const MUG = { x: 300, z: -830, r: 120, h: 210, color: '#e4572e' };
export const APPLE = { x: -300, z: -1400, r: 62 };

// The teacher's-desk runway: a wooden ruler laid north-south in front of
// the blackboard. Land on it slowly and straight for the best grade.
export const RULER_RUNWAY = { x: 0, zNear: -1180, zFar: -1460, halfWidth: 85 };

// Notebook paper sheets scattered on the desk (the "fields" below).
export const NOTEBOOK_SHEETS = [
  { x: -350, z: -300, w: 620, d: 820, rot: 0.06, scribble: 'Q1. the mitochondria is…' },
  { x: 420,  z: -700, w: 640, d: 860, rot: -0.05, scribble: 'dear diary, today I flew' },
  { x: -260, z: -1150, w: 600, d: 780, rot: 0.03, scribble: 'rough working — do not mark' },
  { x: 300,  z: 260,  w: 700, d: 900, rot: -0.02, scribble: 'homework (unfinished)' },
];

export const TEACHER_LOG_LINES = [
  "TEACHER'S LOG: the paper is airborne again.",
  "TEACHER'S LOG: no talking during the exam.",
  "TEACHER'S LOG: eyes on your own paper.",
  "TEACHER'S LOG: five minutes remaining. (it lies)",
  "TEACHER'S LOG: who folded this? …nice fold.",
];
