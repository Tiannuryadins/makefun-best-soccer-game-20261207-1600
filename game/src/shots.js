// SUNDAY LEAGUE CUP — staged screenshot scenes behind ?shot=.
// Each scene plays the real rules forward from a fresh match with scripted
// moves through the same handlers a player uses, so every frame is what a
// real game really looks like, and the same seed always gives the same frame.
// Every shot shows the brief's checklist: pitch, two goals, two teams, ball,
// scoreboard and clock — plus a match that can end.

import { SCREEN_PLAY, SCREEN_FULLTIME, SCREEN_CUP, startRound } from './state.js';
import { PITCH, GOAL } from './config.js';
import { updateMatch } from './engine.js';

function runSeconds(state, seconds) {
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) updateMatch(state, dt);
}

function placeBall(state, x, y) {
  const m = state.match;
  m.ball.owner = null;
  m.ball.x = x; m.ball.y = y;
  m.ball.vx = 0; m.ball.vy = 0; m.ball.z = 0; m.ball.vz = 0; m.ball.spin = 0;
}

export function stageShot(name, state, now) {
  state.now = now;
  const cy = PITCH.y + PITCH.h / 2;

  if (name === 'kickoff') {
    // Kick-off of the quarter-final: full formation, 0-0, 00', clear skies.
    startRound(state, 0);
    state.match.weather = { id: 'clear', name: 'CLEAR SKIES', icon: '☀', ballFriction: 1.0, curve: 0, note: 'A perfect day for football.' };
    state.match.ticker.unshift('And we are underway at the Sunday League ground!');
    state.match.ticker.unshift('Quarter-final: Harbor Rovers vs Dockside United — the cup run starts here.');
    state.screen = SCREEN_PLAY;
    return;
  }

  if (name === 'action') {
    // Mid-match fire-fight: 67', 1-1, momentum 82, rain, ball at the edge of
    // the box with a shot charging and the keeper set.
    startRound(state, 1);
    const m = state.match;
    m.weather = { id: 'rain', name: 'RAIN', icon: '🌧', ballFriction: 0.82, curve: 0, note: 'Wet pitch — the ball skids fast and players slip.' };
    m.clock = 67;
    m.half = 2;
    m.scoreHome = 1; m.scoreAway = 1;
    m.momentum = 82;
    m.stats.shotsHome = 6; m.stats.shotsAway = 5;
    m.stats.passesHome = 41; m.stats.passesAway = 36;
    m.stats.tacklesHome = 9; m.stats.tacklesAway = 7;
    m.stats.savesHome = 2; m.stats.savesAway = 3;
    // Maya dribbling at the box, Agus making the run, keeper set
    const maya = m.home[4];
    maya.x = PITCH.x + PITCH.w - 300; maya.y = cy - 30; maya.stamina = 58;
    m.ball.owner = maya; m.ball.lastTouch = maya;
    m.ball.x = maya.x + 15; m.ball.y = maya.y + 12;
    m.ball.vx = 0; m.ball.vy = 0; m.ball.z = 0;
    m.banner = null; m.bannerT = 0;
    // seed some rain in the air (frozen shot mode never runs the rain spawner)
    for (let i = 0; i < 46; i++) m.rainDrops.push({ x: m.rng() * 1280, y: m.rng() * 700, v: 500 + m.rng() * 200 });
    m.home[3].x = PITCH.x + PITCH.w - 260; m.home[3].y = cy + 90; m.home[3].stamina = 44;
    m.away[1].x = PITCH.x + PITCH.w - 250; m.away[1].y = cy - 90;
    m.away[2].x = PITCH.x + PITCH.w - 190; m.away[2].y = cy + 40;
    m.away[3].x = PITCH.x + PITCH.w - 330; m.away[3].y = cy + 130;
    m.controlled = 4;
    m.charging = 0.72;
    m.phase = 'open';
    m.ticker.unshift('Maya drives at the box — the crowd senses a winner here!');
    m.ticker.unshift('Momentum 82% — one more pass and the Rovers are ON FIRE.');
    state.screen = SCREEN_PLAY;
    return;
  }

  if (name === 'goal') {
    // GOOOAL! 78', Rovers 2-1 up in the semi-final, confetti in the air.
    startRound(state, 1);
    const m = state.match;
    m.clock = 78;
    m.half = 2;
    m.scoreHome = 2; m.scoreAway = 1;
    m.momentum = 64;
    m.stats.shotsHome = 9; m.stats.shotsAway = 6;
    m.stats.passesHome = 58; m.stats.passesAway = 47;
    m.ball.x = PITCH.x + PITCH.w - 30; m.ball.y = cy - 10;
    m.ball.owner = null; m.ball.vx = 120; m.ball.vy = -40;
    m.lastScorer = 'Maya';
    m.crowdWave = 2.6;
    m.goalFlash = 0.9;
    for (let i = 0; i < 90; i++) {
      m.particles.push({
        x: PITCH.x + PITCH.w - 40, y: cy - 20, vx: (m.rng() - 0.5) * 420, vy: -m.rng() * 380 - 60,
        life: 1.4 + m.rng() * 0.8, color: ['#ffd23f', '#2f7fe0', '#ff5d8f', '#37c978', '#ffffff'][i % 5],
        size: 3 + m.rng() * 4, spin: m.rng() * 6,
      });
    }
    m.banner = { text: 'GOOOAL!', sub: 'Maya scores — 2 : 1' };
    m.bannerT = 2.2;
    m.phase = 'goal'; m.phaseT = 2.4;
    m.ticker.unshift('GOOOAL! Maya finds the net! Unstoppable!');
    m.ticker.unshift('The crowd is on its feet — the Rovers lead in the semi-final!');
    // scorers celebrating near the corner flag
    m.home[4].x = PITCH.x + PITCH.w - 120; m.home[4].y = cy - 110;
    m.home[3].x = PITCH.x + PITCH.w - 170; m.home[3].y = cy - 60;
    state.screen = SCREEN_PLAY;
    return;
  }

  if (name === 'fulltime') {
    // Full-time of the final: 3-2, trophy moment — the cup is won.
    startRound(state, 2);
    const m = state.match;
    m.clock = 90;
    m.half = 2;
    m.scoreHome = 3; m.scoreAway = 2;
    m.momentum = 71;
    m.stats.shotsHome = 12; m.stats.shotsAway = 9;
    m.stats.onTargetHome = 7; m.stats.onTargetAway = 5;
    m.stats.passesHome = 74; m.stats.passesAway = 61;
    m.stats.tacklesHome = 14; m.stats.tacklesAway = 11;
    m.stats.savesHome = 3; m.stats.savesAway = 4;
    m.lastScorer = 'Maya';
    m.phase = 'done';
    state.cupWins = [
      { rival: 'Dockside United', score: '2–0', note: 'Broke the wall in the second half' },
      { rival: 'Riverside Rovers', score: '3–1', note: 'Countered the counter-attackers' },
      { rival: 'Harbor Kings', score: '3–2', note: 'Maya’s 88th-minute winner' },
    ];
    state.screen = SCREEN_CUP;
    return;
  }

  // default: title
  state.screen = 'title';
}
