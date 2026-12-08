// SUNDAY LEAGUE CUP — state: the match, the cup, the players, the ball.
// Screens: TITLE, PLAY, HALFTIME, FULLTIME, CUP (trophy), PAUSE.
// The match clock runs 0..90 (two 45-minute halves over 120 real seconds).

import { GOAL, HALF_SECONDS, HOME, HOME_PLAYERS, PITCH, RIVALS, RIVAL_PLAYERS, WEATHERS, XI } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_HALFTIME = 'halftime';
export const SCREEN_FULLTIME = 'fulltime';
export const SCREEN_CUP = 'cup';
export const SCREEN_PAUSE = 'pause';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makePlayer(def, team, side, homeX, homeY) {
  return {
    ...def,
    team, side, // 'home' attacks right in half 1; 'away' attacks left
    x: homeX, y: homeY, hx: homeX, hy: homeY, // home position
    vx: 0, vy: 0,
    stamina: 100, tired: false,
    hasBall: false, tackleCd: 0, shootCd: 0,
    flash: 0, // white flash on tackle/shot
    slip: 0, // rain slip timer
    dive: 0, diveDir: 0, // keeper dive animation
  };
}

function formationSpots(team, side) {
  // 5v5 spots, mirrored by side. GK deep, 2 DEF, 1 MID, 1 FWD.
  const p = PITCH;
  const dir = side === 'home' ? 1 : -1; // home defends left, attacks right
  const gx = side === 'home' ? p.x + 26 : p.x + p.w - 26;
  const line = (t) => side === 'home' ? p.x + p.w * t : p.x + p.w * (1 - t);
  const cy = p.y + p.h / 2;
  return [
    { x: gx, y: cy },
    { x: line(0.24), y: cy - 110 },
    { x: line(0.24), y: cy + 110 },
    { x: line(0.46), y: cy - 40 },
    { x: line(0.52), y: cy + 60 },
  ];
}

export function newMatch(state, round, weatherIdx) {
  const rival = RIVALS[round];
  const weather = WEATHERS[weatherIdx % WEATHERS.length];
  const homeSpots = formationSpots('home', 'home');
  const awaySpots = formationSpots('away', 'away');
  const home = XI.map((i, k) => makePlayer(HOME_PLAYERS[i], 'home', 'home', homeSpots[k].x, homeSpots[k].y));
  const away = XI.map((i, k) => makePlayer(RIVAL_PLAYERS[i], 'away', 'away', awaySpots[k].x, awaySpots[k].y));
  return {
    round, rival, weather, rng: state.rng,
    home, away,
    scoreHome: 0, scoreAway: 0,
    clock: 0, // match minutes 0..90
    half: 1,
    ball: { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0, z: 0, vz: 0, spin: 0, owner: null, lastTouch: null },
    possession: 'home',
    momentum: 20, // 0..100; full = ON FIRE
    fire: 0, // seconds of ON FIRE left
    fireAnnounced: false,
    controlled: 3, // index into home[] the player drives
    charging: 0, // 0..1 shot charge
    chip: false,
    phase: 'kickoff', // kickoff | open | goal | throwin | corner | goalkick | halftime | done
    phaseT: 0,
    banner: null, bannerT: 0,
    lastScorer: null,
    stats: { shotsHome: 0, shotsAway: 0, onTargetHome: 0, onTargetAway: 0, passesHome: 0, passesAway: 0, tacklesHome: 0, tacklesAway: 0, savesHome: 0, savesAway: 0 },
    ticker: [],
    crowdWave: 0,
    particles: [],
    rainDrops: [],
    windGust: 0,
    goalFlash: 0,
  };
}

export function newState(seed) {
  const rng = mulberry32(seed);
  return {
    seed,
    rng,
    screen: SCREEN_TITLE,
    prevScreen: SCREEN_TITLE,
    cupRound: 0,
    cupWins: [],
    match: null,
    titleT: 0,
    cupT: 0,
    // title-screen selection: difficulty is the cup itself; weather is drawn per round
    weatherSeed: 1,
    keys: {},
    mouse: { x: 0, y: 0, down: false, clicked: false, cx: 0, cy: 0 },
    pausedFrom: null,
    toast: null,
    now: 0,
    frame: 0,
    shotName: null,
  };
}

export function startCup(state) {
  state.cupRound = 0;
  state.cupWins = [];
  startRound(state, 0);
}

export function startRound(state, round) {
  state.cupRound = round;
  state.match = newMatch(state, round, state.weatherSeed + round);
  // kick-off set-up: the home forward stands on the ball at the centre spot
  const m = state.match;
  const kicker = m.home[4];
  kicker.x = PITCH.x + PITCH.w / 2 - 22;
  kicker.y = PITCH.y + PITCH.h / 2;
  m.ball.x = PITCH.x + PITCH.w / 2;
  m.ball.y = PITCH.y + PITCH.h / 2;
  m.ball.owner = kicker;
  m.ball.lastTouch = kicker;
  m.phase = 'kickoff';
  m.phaseT = 1.1;
  state.screen = SCREEN_PLAY;
  state.match.ticker.push(`${state.match.rival.name} — ${state.match.rival.style}. ${state.match.rival.styleNote}`);
  state.match.ticker.push(`Conditions: ${state.match.weather.name} — ${state.match.weather.note}`);
  setBanner(state.match, 'KICK-OFF', `${HOME.short} vs ${state.match.rival.short} — ${['QUARTER-FINAL', 'SEMI-FINAL', 'THE FINAL'][round]}`);
}

export function setBanner(match, text, sub) {
  match.banner = { text, sub: sub || '' };
  match.bannerT = 2.2;
}

export function pushTicker(match, line) {
  match.ticker.unshift(line);
  if (match.ticker.length > 4) match.ticker.pop();
}

export function matchMinute(match) {
  return Math.min(90, Math.floor(match.clock));
}

export function clockLabel(match) {
  const m = matchMinute(match);
  return `${String(m).padStart(2, '0')}'`;
}

export function isOver(match) {
  return match.phase === 'done';
}
