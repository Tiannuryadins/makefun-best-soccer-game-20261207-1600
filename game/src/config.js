// SUNDAY LEAGUE CUP — config: pitch, teams, players, weather, cup rounds.
// Every number here is a gameplay decision, not decoration: player stats change
// speed, shot power and tackle reach; weather changes ball physics; each cup
// round's rival plays a different style with a different formation.

export const W = 1280;
export const H = 720;

// The pitch lives between the two stands. Goals sit on the left/right ends.
export const PITCH = { x: 96, y: 140, w: 1088, h: 448 };
export const GOAL = { half: 64, depth: 26 }; // goal-mouth half-height, px
export const HALF_SECONDS = 60; // each half lasts 60 real seconds = 45 match minutes

export const HOME = {
  name: 'HARBOR ROVERS',
  short: 'HAR',
  color: '#2f7fe0', // royal blue
  trim: '#ffd23f', // yellow trim
  keeper: '#f5c542',
};
export const RIVALS = [
  {
    name: 'DOCKSIDE UNITED',
    short: 'DOC',
    color: '#d43d2a', // brick red
    trim: '#ffffff',
    keeper: '#37c978',
    style: 'DEFENSIVE WALL',
    styleNote: 'Five men behind the ball. Break them down with quick passes.',
    speed: 0.92, shot: 0.85, press: 0.35, reaction: 0.75,
    formation: 'wall', // defenders sit deep, counters are slow
  },
  {
    name: 'RIVERSIDE ROVERS',
    short: 'RIV',
    color: '#1f9d55', // green
    trim: '#e8f5e9',
    keeper: '#ff8c42',
    style: 'COUNTER ATTACK',
    styleNote: 'They soak up pressure, then sprint at your goal in numbers.',
    speed: 1.0, shot: 0.95, press: 0.55, reaction: 0.9,
    formation: 'counter',
  },
  {
    name: 'HARBOR KINGS',
    short: 'KIN',
    color: '#7b2fbe', // purple
    trim: '#ffd23f',
    keeper: '#29b6f6',
    style: 'HIGH PRESS',
    styleNote: 'Champions. They hunt in packs and shoot from anywhere.',
    speed: 1.1, shot: 1.08, press: 0.9, reaction: 1.05,
    formation: 'press',
  },
];

export const ROUND_NAMES = ['QUARTER-FINAL', 'SEMI-FINAL', 'THE FINAL'];

// Ten named players per side. Stats are 1..10 and change real behaviour:
// SPD = top speed, SHT = shot power/accuracy, PAS = pass sharpness, TAC = tackle reach.
export const HOME_PLAYERS = [
  { name: 'Rani', no: 1, pos: 'GK', spd: 5, sht: 2, pas: 6, tac: 4 },
  { name: 'Budi', no: 2, pos: 'DEF', spd: 6, sht: 4, pas: 7, tac: 8 },
  { name: 'Sari', no: 3, pos: 'DEF', spd: 7, sht: 5, pas: 6, tac: 8 },
  { name: 'Agus', no: 4, pos: 'MID', spd: 8, sht: 7, pas: 9, tac: 6 },
  { name: 'Dewi', no: 5, pos: 'MID', spd: 8, sht: 8, pas: 8, tac: 5 },
  { name: 'Tono', no: 7, pos: 'FWD', spd: 9, sht: 9, pas: 6, tac: 4 },
  { name: 'Maya', no: 9, pos: 'FWD', spd: 9, sht: 10, pas: 7, tac: 4 },
  { name: 'Eko', no: 10, pos: 'FWD', spd: 10, sht: 9, pas: 8, tac: 5 },
  { name: 'Lina', no: 11, pos: 'MID', spd: 8, sht: 7, pas: 9, tac: 6 },
  { name: 'Joko', no: 6, pos: 'DEF', spd: 7, sht: 5, pas: 7, tac: 9 },
];

export const RIVAL_PLAYERS = [
  { name: 'Voss', no: 1, pos: 'GK', spd: 5, sht: 2, pas: 6, tac: 4 },
  { name: 'Kane', no: 2, pos: 'DEF', spd: 6, sht: 4, pas: 6, tac: 8 },
  { name: 'Marsh', no: 3, pos: 'DEF', spd: 7, sht: 5, pas: 6, tac: 8 },
  { name: 'Ibez', no: 4, pos: 'MID', spd: 8, sht: 7, pas: 8, tac: 6 },
  { name: 'Okafor', no: 5, pos: 'MID', spd: 8, sht: 8, pas: 8, tac: 5 },
  { name: 'Reyes', no: 7, pos: 'FWD', spd: 9, sht: 9, pas: 6, tac: 4 },
  { name: 'Novak', no: 9, pos: 'FWD', spd: 9, sht: 10, pas: 7, tac: 4 },
  { name: 'Silva', no: 10, pos: 'FWD', spd: 10, sht: 9, pas: 8, tac: 5 },
  { name: 'Petrov', no: 11, pos: 'MID', spd: 8, sht: 7, pas: 9, tac: 6 },
  { name: 'Lind', no: 6, pos: 'DEF', spd: 7, sht: 5, pas: 7, tac: 9 },
];

// Starting XI slots: GK, DEF, DEF, MID, FWD (5v5). Index into the 10-man squad.
export const XI = [0, 1, 2, 3, 6];

export const WEATHERS = [
  { id: 'clear', name: 'CLEAR SKIES', icon: '☀', ballFriction: 1.0, curve: 0, note: 'A perfect day for football.' },
  { id: 'rain', name: 'RAIN', icon: '🌧', ballFriction: 0.82, curve: 0, note: 'Wet pitch — the ball skids fast and players slip.' },
  { id: 'wind', name: 'WINDY', icon: '💨', ballFriction: 1.0, curve: 1, note: 'Strong wind — long shots bend in the air.' },
];

export const CONTROLS = [
  ['WASD / Arrows', 'Move'],
  ['X or K', 'Pass'],
  ['SPACE (hold)', 'Shoot — power + curve with ← →'],
  ['C or L', 'Chip shot over the keeper'],
  ['SHIFT', 'Sprint (drains stamina)'],
  ['Mouse click', 'Shoot toward the cursor'],
  ['P', 'Pause'],
];

// Commentary lines the ticker draws from, keyed by event.
export const COMMENTARY = {
  kickoff: ['And we are underway at the Sunday League ground!', 'The crowd is buzzing — kick-off!'],
  pass: ['Neat one-touch football.', 'Crisp passing from the Rovers.', 'They keep the ball moving.'],
  shot: ['A shot! It is on target!', 'He lets fly from distance!'],
  save: ['What a save! The keeper was equal to it!', 'Brilliant stop — the keeper had no right to reach that!'],
  goal: ['GOOOAL! The crowd is on its feet!', 'He finds the net! Unstoppable!'],
  miss: ['Just wide! Inches away!', 'Off the post! So unlucky!'],
  tackle: ['A crunching tackle wins it back!', 'Superb challenge — clean as a whistle.'],
  fire: ['MOMENTUM IS FULL — the Rovers are ON FIRE!', 'They cannot be stopped right now!'],
  halftime: ['Half-time — the players head for the oranges.'],
  fulltime: ['Full-time! What a match at the Sunday League ground!'],
};
