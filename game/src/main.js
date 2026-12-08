// SUNDAY LEAGUE CUP — boot, fixed-step loop, screen transitions.
// ?shot=kickoff|action|goal|fulltime stages a screenshot scene (see shots.js);
// ?seed=N picks the RNG. Otherwise the title screen waits for Enter.

import { W, H } from './config.js';
import { newState, startCup, startRound, SCREEN_TITLE, SCREEN_PLAY, SCREEN_HALFTIME, SCREEN_FULLTIME, SCREEN_CUP, SCREEN_PAUSE } from './state.js';
import { updateMatch, onKeyDown, onKeyUp } from './engine.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '20261208');
const shotName = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const state = newState(seed);
state.shotName = shotName;
window.__game = state; // test/debug handle: the CDP play-test reads clock, phase and score through it
state.onKeyDown = (k) => onKeyDown(state, k);
state.onKeyUp = (k) => onKeyUp(state, k);
state.onClick = (x, y) => { if (state.screen === SCREEN_TITLE) startCup(state); };

attachInput(state, canvas);

if (shotName) {
  stageShot(shotName, state, 1.2);
  state.screen = state.screen || SCREEN_PLAY;
  // paint twice so particles/rain settle, then signal the harness
  render(ctx, state);
  render(ctx, state);
  window.__shotReady = true;
} else {
  startRound(state, 0); // build a match behind the title so the backdrop is alive
  state.screen = SCREEN_TITLE;
}

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  state.now += dt;
  state.frame++;

  // screen transitions on Enter / P / R / Q
  const keys = state.keys;
  if (state.screen === SCREEN_TITLE && keys['enter']) { startCup(state); keys['enter'] = false; }
  else if (state.screen === SCREEN_FULLTIME && keys['enter']) {
    keys['enter'] = false;
    const m = state.match;
    if (m.scoreHome > m.scoreAway) {
      state.cupWins.push({ rival: m.rival.name, score: `${m.scoreHome}–${m.scoreAway}`, note: m.lastScorer ? `${m.lastScorer} starred` : 'A hard-fought win' });
      if (state.cupRound >= 2) state.screen = SCREEN_CUP;
      else startRound(state, state.cupRound + 1);
    } else if (m.scoreHome === m.scoreAway) {
      // a draw in a cup tie: the round is replayed
      startRound(state, state.cupRound);
    } else {
      startRound(state, state.cupRound); // lost: run it back
    }
  } else if (state.screen === SCREEN_CUP && keys['enter']) { keys['enter'] = false; startCup(state); }
  else if (state.screen === SCREEN_PLAY && keys['p']) { keys['p'] = false; state.pausedFrom = SCREEN_PLAY; state.screen = SCREEN_PAUSE; }
  else if (state.screen === SCREEN_PAUSE && keys['p']) { keys['p'] = false; state.screen = SCREEN_PLAY; }
  else if (state.screen === SCREEN_PAUSE && keys['r']) { keys['r'] = false; startRound(state, state.cupRound); }
  else if (state.screen === SCREEN_PAUSE && keys['q']) { keys['q'] = false; state.screen = SCREEN_TITLE; }

  // Staged screenshot mode: freeze the scene exactly as stageShot built it —
  // no clock, no AI, no banner countdown — so the capture is deterministic.
  if (state.shotName) {
    render(ctx, state);
    return;
  }

  if (state.screen === SCREEN_PLAY) {
    acc += dt;
    while (acc >= STEP) { updateMatch(state, STEP); acc -= STEP; }
    if (state.match && state.match.phase === 'halftime') state.screen = SCREEN_HALFTIME;
    else if (state.match && state.match.phase === 'done') state.screen = SCREEN_FULLTIME;
  } else if (state.screen === SCREEN_HALFTIME) {
    acc += dt;
    while (acc >= STEP) { updateMatch(state, STEP); acc -= STEP; }
    if (state.match && state.match.phase === 'kickoff') state.screen = SCREEN_PLAY;
  }

  render(ctx, state);
}

requestAnimationFrame(frame);
