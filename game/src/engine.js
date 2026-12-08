// SUNDAY LEAGUE CUP — engine: ball physics, player control, AI, set pieces,
// momentum, stamina, shooting. One fixed-step update (dt in seconds).
// A match is 2 x 60 real seconds; the clock shows 0..90 match minutes.

import { GOAL, HALF_SECONDS, PITCH, RIVALS } from './config.js';
import { pushTicker, setBanner } from './state.js';
import { COMMENTARY as C } from './config.js';

const BALL_R = 7;
const PLAYER_R = 13;
const FRICTION = 0.985; // per frame at 60fps, scaled by weather
const MAX_SPEED = 235;

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

export function nearestToBall(players, ball) {
  let best = 0, bd = 1e9;
  players.forEach((p, i) => { const d = dist(p.x, p.y, ball.x, ball.y); if (d < bd) { bd = d; best = i; } });
  return best;
}

function allPlayers(match) { return [...match.home, ...match.away]; }

function kickoffPositions(match, teamKicking) {
  const p = PITCH;
  const cy = p.y + p.h / 2;
  match.home.forEach((pl, i) => { pl.x = pl.hx; pl.y = pl.hy; pl.vx = 0; pl.vy = 0; pl.stamina = Math.min(100, pl.stamina + 25); });
  match.away.forEach((pl, i) => { pl.x = pl.hx; pl.y = pl.hy; pl.vx = 0; pl.vy = 0; pl.stamina = Math.min(100, pl.stamina + 25); });
  // kicker stands on the ball at centre
  const kicker = teamKicking === 'home' ? match.home[4] : match.away[4];
  kicker.x = p.x + p.w / 2 + (teamKicking === 'home' ? -22 : 22);
  kicker.y = cy;
  match.ball.x = p.x + p.w / 2; match.ball.y = cy;
  match.ball.vx = 0; match.ball.vy = 0; match.ball.z = 0; match.ball.vz = 0; match.ball.spin = 0;
  match.ball.owner = kicker;
  match.possession = teamKicking;
  match.controlled = teamKicking === 'home' ? nearestToBall(match.home, match.ball) : match.controlled;
}

export function doKickoff(match, teamKicking) {
  kickoffPositions(match, teamKicking);
  match.phase = 'kickoff';
  match.phaseT = 1.1;
}

function concedeGoal(match, scoringTeam) {
  if (scoringTeam === 'home') match.scoreHome++; else match.scoreAway++;
  const scorer = match.ball.lastTouch;
  match.lastScorer = scorer ? scorer.name : (scoringTeam === 'home' ? 'Rovers' : match.rival.name);
  match.stats.shotsHome += scoringTeam === 'home' ? 1 : 0;
  match.stats.shotsAway += scoringTeam === 'away' ? 1 : 0;
  match.crowdWave = 3;
  match.goalFlash = 1;
  match.phase = 'goal';
  match.phaseT = 2.6;
  setBanner(match, 'GOOOAL!', `${match.lastScorer} scores — ${match.scoreHome} : ${match.scoreAway}`);
  pushTicker(match, pick(match.rng, C.goal));
  // confetti burst
  for (let i = 0; i < 90; i++) {
    match.particles.push({
      x: match.ball.x, y: match.ball.y - 20, vx: (match.rng() - 0.5) * 420, vy: -match.rng() * 380 - 60,
      life: 1.4 + match.rng() * 0.8, color: ['#ffd23f', '#2f7fe0', '#ff5d8f', '#37c978', '#ffffff'][i % 5],
      size: 3 + match.rng() * 4, spin: match.rng() * 6,
    });
  }
  // momentum swings to the scorer
  match.momentum = clamp(match.momentum + (scoringTeam === 'home' ? 22 : -22), 0, 100);
  if (match.momentum >= 100 && scoringTeam === 'home' && !match.fireAnnounced) {
    match.fire = 8; match.fireAnnounced = true;
    pushTicker(match, pick(match.rng, C.fire));
  }
}

function awardThrowIn(match, team) {
  match.phase = 'throwin'; match.phaseT = 1.2;
  const taker = team === 'home' ? match.home[nearestToBall(match.home, match.ball)] : match.away[nearestToBall(match.away, match.ball)];
  taker.x = clamp(match.ball.x, PITCH.x + 20, PITCH.x + PITCH.w - 20);
  taker.y = match.ball.y < PITCH.y + PITCH.h / 2 ? PITCH.y + 8 : PITCH.y + PITCH.h - 8;
  match.ball.x = taker.x; match.ball.y = taker.y; match.ball.vx = 0; match.ball.vy = 0; match.ball.z = 0;
  match.ball.owner = taker;
  setBanner(match, 'THROW-IN', team === 'home' ? 'Rovers ball' : `${match.rival.short} ball`);
}

function awardCorner(match, attackingTeam) {
  match.phase = 'corner'; match.phaseT = 1.4;
  const attackingRight = attackingTeam === 'home';
  const cx = attackingRight ? PITCH.x + PITCH.w - 12 : PITCH.x + 12;
  const cy = match.ball.y < PITCH.y + PITCH.h / 2 ? PITCH.y + 12 : PITCH.y + PITCH.h - 12;
  const taker = attackingTeam === 'home' ? match.home[3] : match.away[3];
  taker.x = cx; taker.y = cy;
  match.ball.x = cx; match.ball.y = cy; match.ball.vx = 0; match.ball.vy = 0; match.ball.z = 0;
  match.ball.owner = taker;
  setBanner(match, 'CORNER!', attackingTeam === 'home' ? 'Rovers corner — get it in the box' : `${match.rival.short} corner`);
}

function awardGoalKick(match, defendingTeam) {
  match.phase = 'goalkick'; match.phaseT = 1.2;
  const gk = defendingTeam === 'home' ? match.home[0] : match.away[0];
  match.ball.x = gk.x; match.ball.y = gk.y; match.ball.vx = 0; match.ball.vy = 0; match.ball.z = 0;
  match.ball.owner = gk;
  setBanner(match, 'GOAL KICK', defendingTeam === 'home' ? 'Rovers restart' : `${match.rival.short} restart`);
}

function endHalf(match) {
  match.banner = null;
  match.bannerT = 0;
  if (match.half === 1) {
    match.half = 2;
    match.phase = 'halftime'; match.phaseT = 3.2;
    setBanner(match, 'HALF-TIME', `${match.scoreHome} : ${match.scoreAway} — second half coming up`);
    pushTicker(match, pick(match.rng, C.halftime));
  } else {
    match.phase = 'done';
    pushTicker(match, pick(match.rng, C.fulltime));
  }
}

function releaseBall(match, p, power, angle, chip) {
  const b = match.ball;
  b.owner = null;
  b.vx = Math.cos(angle) * power;
  b.vy = Math.sin(angle) * power;
  b.z = 0;
  b.vz = chip ? 260 : 0;
  b.spin = p.curve || 0;
  b.lastTouch = p;
  p.shootCd = 0.35;
  p.flash = 0.18;
}

function shootAtGoal(match, p, power) {
  const goalX = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  const gy = PITCH.y + PITCH.h / 2 + (match.rng() - 0.5) * (GOAL.half * 1.6);
  const angle = Math.atan2(gy - p.y, goalX - p.x);
  const acc = (p.sht / 10) * (match.fire > 0 && p.team === 'home' ? 1.15 : 1);
  const spread = (1 - acc) * 0.35;
  const a = angle + (match.rng() - 0.5) * spread;
  // a shot aimed inside the goal mouth counts as on target (scored or saved)
  const cy = PITCH.y + PITCH.h / 2;
  if (Math.abs(gy - cy) < GOAL.half) {
    if (p.team === 'home') match.stats.onTargetHome++; else match.stats.onTargetAway++;
  }
  const pow = power * (0.9 + acc * 0.25) * (match.fire > 0 && p.team === 'home' ? 1.25 : 1);
  releaseBall(match, p, pow, a, p.chipShot);
  if (p.team === 'home') match.stats.shotsHome++; else match.stats.shotsAway++;
  if (p.team === 'home') match.momentum = clamp(match.momentum + 6, 0, 100);
}

function passBall(match, p) {
  const mates = (p.team === 'home' ? match.home : match.away).filter((m) => m !== p);
  // best mate: forward and open
  let best = null, bestScore = -1e9;
  const fwd = p.team === 'home' ? 1 : -1;
  for (const m of mates) {
    const dx = m.x - p.x, dy = m.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 30 || d > 480) continue;
    const forwardness = (dx * fwd) / Math.max(d, 1);
    const openness = 1 - nearestOpponentDist(match, m) / 400;
    const score = forwardness * 1.4 + openness - d / 600;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  if (!best) return false;
  const b = match.ball;
  const d = dist(p.x, p.y, best.x, best.y);
  const angle = Math.atan2(best.y - p.y, best.x - p.x);
  const lead = 0.25; // lead the receiver slightly
  const tx = best.x + best.vx * lead, ty = best.y + best.vy * lead;
  const a2 = Math.atan2(ty - p.y, tx - p.x);
  releaseBall(match, p, clamp(d * 2.4, 200, 560), a2, false);
  match.ball.owner = null;
  // a pass is a soft ball: the receiver will trap it
  b.passTarget = best;
  if (p.team === 'home') { match.stats.passesHome++; match.momentum = clamp(match.momentum + 3, 0, 100); }
  else match.stats.passesAway++;
  return true;
}

function nearestOpponentDist(match, p) {
  const foes = p.team === 'home' ? match.away : match.home;
  let bd = 1e9;
  for (const f of foes) bd = Math.min(bd, dist(p.x, p.y, f.x, f.y));
  return bd;
}

function tryTackle(match, p) {
  if (p.tackleCd > 0 || p.stamina < 12) return;
  const b = match.ball;
  if (b.owner && b.owner.team !== p.team && dist(p.x, p.y, b.x, b.y) < 34) {
    p.tackleCd = 0.9;
    p.stamina = Math.max(0, p.stamina - 10);
    const win = match.rng() < 0.45 + (p.tac / 10) * 0.35;
    if (win) {
      b.owner = p;
      b.lastTouch = p;
      p.flash = 0.2;
      if (p.team === 'home') { match.stats.tacklesHome++; match.momentum = clamp(match.momentum + 4, 0, 100); }
      else match.stats.tacklesAway++;
      pushTicker(match, pick(match.rng, C.tackle));
    }
  }
}

function movePlayer(match, p, tx, ty, dt, sprint) {
  const speedBase = 150 + p.spd * 9;
  const tired = p.stamina < 25;
  let speed = speedBase * (tired ? 0.62 : 1);
  if (sprint && p.stamina > 0 && !tired) {
    speed *= 1.45;
    p.stamina = Math.max(0, p.stamina - 26 * dt);
  } else {
    p.stamina = Math.min(100, p.stamina + (tired ? 6 : 11) * dt);
  }
  if (match.weather.id === 'rain' && match.rng() < 0.002) p.slip = 0.4;
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d > 4) {
    const s = Math.min(speed, d / Math.max(dt, 0.001));
    p.vx = (dx / d) * s;
    p.vy = (dy / d) * s;
    if (p.slip > 0) { p.vx *= 0.4; p.vy *= 0.4; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  } else { p.vx *= 0.8; p.vy *= 0.8; }
  p.x = clamp(p.x, PITCH.x - 10, PITCH.x + PITCH.w + 10);
  p.y = clamp(p.y, PITCH.y - 10, PITCH.y + PITCH.h + 10);
  p.tired = p.stamina < 25;
  if (p.tackleCd > 0) p.tackleCd -= dt;
  if (p.shootCd > 0) p.shootCd -= dt;
  if (p.flash > 0) p.flash -= dt;
  if (p.slip > 0) p.slip -= dt;
}

function aiThink(match, p, dt) {
  const b = match.ball;
  const rival = match.rival;
  const myGoalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
  const oppGoalX = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  const isGK = p.pos === 'GK';
  const hasBall = b.owner === p;
  const teamHas = b.owner && b.owner.team === p.team;
  const distBall = dist(p.x, p.y, b.x, b.y);

  if (isGK) {
    // track the ball line, rush out only on close danger
    const danger = dist(b.x, b.y, oppGoalX, PITCH.y + PITCH.h / 2);
    const gx = myGoalX + (p.team === 'home' ? 16 : -16);
    let ty = PITCH.y + PITCH.h / 2 + (b.y - (PITCH.y + PITCH.h / 2)) * 0.55;
    let tx = gx;
    if (b.owner && b.owner.team !== p.team && dist(b.x, b.y, myGoalX, PITCH.y + PITCH.h / 2) < 190) {
      tx = b.x; ty = b.y;
    }
    movePlayer(match, p, tx, ty, dt, false);
    if (hasBall) {
      // keeper distributes upfield after a beat
      p.shootCd -= dt;
      if (p.shootCd <= -0.8) { passBall(match, p); p.shootCd = 0.4; }
    }
    return;
  }

  if (hasBall) {
    const goalD = dist(p.x, p.y, oppGoalX, PITCH.y + PITCH.h / 2);
    const pressured = nearestOpponentDist(match, p) < 55;
    const shootRange = 300 * rival.shot;
    if (goalD < shootRange && match.rng() < 0.06 + rival.reaction * 0.02) {
      p.chipShot = match.rng() < 0.18;
      shootAtGoal(match, p, 620 + match.rng() * 180);
      return;
    }
    if (pressured && match.rng() < 0.12) { passBall(match, p); return; }
    // dribble toward goal, veering to space
    const tx = oppGoalX + (p.team === 'home' ? -60 : 60);
    const ty = PITCH.y + PITCH.h / 2 + Math.sin(match.now * 0.7 + p.no) * 90;
    movePlayer(match, p, tx, ty, dt, goalD < 260);
    return;
  }

  if (teamHas) {
    // support run: push into space ahead of the ball
    const fwd = p.team === 'home' ? 1 : -1;
    const tx = clamp(b.x + fwd * 130, PITCH.x + 30, PITCH.x + PITCH.w - 30);
    const ty = clamp(p.hy + (b.y - (PITCH.y + PITCH.h / 2)) * 0.4, PITCH.y + 30, PITCH.y + PITCH.h - 30);
    movePlayer(match, p, tx, ty, dt, false);
    return;
  }

  // defending: nearest chases, others hold shape / press by style
  const myTeam = p.team === 'home' ? match.home : match.away;
  const candidates = myTeam.filter((q) => q.pos !== 'GK');
  const chaser = candidates[nearestToBall(candidates, b)];
  const isChaser = p === chaser;
  const press = rival.press * (p.team === 'away' ? 1 : 0.5);
  if (isChaser || match.rng() < press * 0.02) {
    movePlayer(match, p, b.x, b.y, dt, distBall < 120);
    tryTackle(match, p);
  } else {
    // hold formation, shifting with the ball
    const shift = (b.x - (PITCH.x + PITCH.w / 2)) * 0.25;
    const tx = clamp(p.hx + shift, PITCH.x + 20, PITCH.x + PITCH.w - 20);
    const ty = clamp(p.hy + (b.y - (PITCH.y + PITCH.h / 2)) * 0.3, PITCH.y + 20, PITCH.y + PITCH.h - 20);
    movePlayer(match, p, tx, ty, dt, false);
  }
}

function updateBall(match, dt) {
  const b = match.ball;
  if (b.owner) {
    const o = b.owner;
    const fwd = o.team === 'home' ? 1 : -1;
    b.x = o.x + fwd * 15;
    b.y = o.y + 12;
    b.z = 0;
    b.vx = o.vx; b.vy = o.vy;
    return;
  }
  const w = match.weather;
  const fric = Math.pow(FRICTION * w.ballFriction, dt * 60);
  b.vx *= fric; b.vy *= fric;
  if (b.spin) {
    b.vy += b.spin * dt * 60;
    b.spin *= Math.pow(0.98, dt * 60);
  }
  if (w.id === 'wind') {
    b.vx += Math.sin(match.now * 0.6) * 14 * dt;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.z > 0 || b.vz !== 0) {
    b.vz -= 900 * dt;
    b.z += b.vz * dt;
    if (b.z <= 0) { b.z = 0; b.vz = -b.vz * 0.35; if (Math.abs(b.vz) < 40) b.vz = 0; }
  }
  // trap a pass
  if (b.passTarget) {
    const t = b.passTarget;
    if (dist(b.x, b.y, t.x, t.y) < 22 || Math.hypot(b.vx, b.vy) < 60) {
      b.owner = t; b.passTarget = null; b.vx = 0; b.vy = 0;
      if (t.team === 'home') match.controlled = match.home.indexOf(t);
    }
  }
  // goal-line / posts — only while play is open (celebrations move the ball too)
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(b.y - cy) < GOAL.half;
  if (match.phase === 'open') {
    if (b.x < PITCH.x) {
      if (inMouth && b.z < 26) { concedeGoal(match, 'away'); return; }
      b.x = PITCH.x; b.vx = Math.abs(b.vx) * 0.7;
    }
    if (b.x > PITCH.x + PITCH.w) {
      if (inMouth && b.z < 26) { concedeGoal(match, 'home'); return; }
      b.x = PITCH.x + PITCH.w; b.vx = -Math.abs(b.vx) * 0.7;
    }
  } else {
    if (b.x < PITCH.x) { b.x = PITCH.x; b.vx = Math.abs(b.vx) * 0.7; }
    if (b.x > PITCH.x + PITCH.w) { b.x = PITCH.x + PITCH.w; b.vx = -Math.abs(b.vx) * 0.7; }
  }
  // out of play
  if (b.y < PITCH.y || b.y > PITCH.y + PITCH.h) {
    if (match.phase === 'open') {
      const last = b.lastTouch;
      if (b.y < PITCH.y) b.y = PITCH.y; else b.y = PITCH.y + PITCH.h;
      // last touch decides: throw-in to the other team
      awardThrowIn(match, last && last.team === 'home' ? 'away' : 'home');
      return;
    }
    b.y = clamp(b.y, PITCH.y, PITCH.y + PITCH.h);
    b.vy = -b.vy * 0.6;
  }
  // behind the goal line but outside the mouth: corner or goal kick
  if ((b.x <= PITCH.x + 1 || b.x >= PITCH.x + PITCH.w - 1) && !inMouth && match.phase === 'open') {
    const last = b.lastTouch;
    const crossedLeft = b.x <= PITCH.x + 1;
    // ball crossed behind the goal the away team defends (left) or home defends (right)
    const defendingLeft = 'away'; // away defends left goal in half 1
    if (crossedLeft) {
      if (last && last.team === 'home') awardCorner(match, 'home');
      else awardGoalKick(match, 'away');
    } else {
      if (last && last.team === 'away') awardCorner(match, 'away');
      else awardGoalKick(match, 'home');
    }
    return;
  }
}

function keeperSaveCheck(match) {
  const b = match.ball;
  if (b.owner) return;
  const cy = PITCH.y + PITCH.h / 2;
  for (const gk of [match.home[0], match.away[0]]) {
    const goalX = gk.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
    const approaching = (gk.team === 'home' && b.vx < -80) || (gk.team === 'away' && b.vx > 80);
    if (!approaching) continue;
    const d = dist(b.x, b.y, gk.x, gk.y);
    const saveRange = 46 + (gk.team === 'away' ? match.rival.reaction * 14 : 10);
    if (d < saveRange && Math.abs(b.y - cy) < GOAL.half + 30 && b.z < 30) {
      // keeper gets a glove on it: parry away from goal
      const dir = gk.team === 'home' ? 1 : -1;
      b.vx = dir * (260 + match.rng() * 120);
      b.vy = (match.rng() - 0.5) * 320;
      b.vz = 120;
      b.spin = (match.rng() - 0.5) * 120;
      gk.dive = 0.5; gk.diveDir = b.vy > 0 ? 1 : -1;
      if (gk.team === 'home') match.stats.savesHome++; else match.stats.savesAway++;
      pushTicker(match, pick(match.rng, C.save));
      if (gk.team === 'home') match.momentum = clamp(match.momentum + 5, 0, 100);
      return;
    }
  }
}

function updateParticles(match, dt) {
  for (const pt of match.particles) {
    pt.life -= dt;
    pt.vy += 500 * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.spin += dt * 6;
  }
  match.particles = match.particles.filter((pt) => pt.life > 0);
  if (match.crowdWave > 0) match.crowdWave -= dt;
  if (match.goalFlash > 0) match.goalFlash -= dt * 0.5;
  if (match.bannerT > 0) match.bannerT -= dt;
  // rain
  if (match.weather.id === 'rain') {
    for (let i = 0; i < 3; i++) match.rainDrops.push({ x: match.rng() * 1280, y: -10, v: 500 + match.rng() * 200 });
  }
  for (const r of match.rainDrops) { r.y += r.v * dt; r.x -= 60 * dt; }
  match.rainDrops = match.rainDrops.filter((r) => r.y < 730);
}

export function updateMatch(state, dt) {
  const match = state.match;
  if (!match) return;
  match.now = state.now;
  updateParticles(match, dt);

  if (match.phase === 'goal') {
    match.phaseT -= dt;
    // players celebrate / trudge back
    for (const p of allPlayers(match)) movePlayer(match, p, p.hx, p.hy, dt, false);
    updateBall(match, dt);
    if (match.phaseT <= 0) {
      const conceded = match.scoreHome + match.scoreAway > 0;
      doKickoff(match, match.ball.lastTouch && match.ball.lastTouch.team === 'away' ? 'home' : 'away');
      match.phase = 'kickoff'; match.phaseT = 1.0;
    }
    return;
  }

  if (match.phase === 'kickoff' || match.phase === 'throwin' || match.phase === 'corner' || match.phase === 'goalkick') {
    match.phaseT -= dt;
    if (match.phaseT <= 0) {
      if (match.phase === 'kickoff') {
        // kicker taps it to a mate and play opens
        const kicker = match.ball.owner;
        if (kicker) passBall(match, kicker);
        match.phase = 'open';
      } else if (match.phase === 'throwin' || match.phase === 'corner') {
        const taker = match.ball.owner;
        if (taker) passBall(match, taker);
        match.phase = 'open';
      } else if (match.phase === 'goalkick') {
        const gk = match.ball.owner;
        if (gk) { releaseBall(match, gk, 520, gk.team === 'home' ? -0.25 : Math.PI + 0.25, false); match.ball.passTarget = (gk.team === 'home' ? match.home : match.away)[3]; }
        match.phase = 'open';
      }
    }
    return;
  }

  if (match.phase === 'halftime') {
    match.phaseT -= dt;
    if (match.phaseT <= 0) {
      doKickoff(match, 'away');
      match.phase = 'kickoff'; match.phaseT = 1.0;
      setBanner(match, 'SECOND HALF', `${match.scoreHome} : ${match.scoreAway}`);
    }
    return;
  }

  if (match.phase !== 'open') return;

  // ---- clock ----
  match.clock += dt * (90 / (HALF_SECONDS * 2));
  if (match.half === 1 && match.clock >= 45) { endHalf(match); return; }
  if (match.half === 2 && match.clock >= 90) { endHalf(match); return; }

  // ---- fire timer ----
  if (match.fire > 0) {
    match.fire -= dt;
    if (match.fire <= 0) match.fireAnnounced = false;
  }
  if (match.momentum >= 100 && match.fire <= 0 && !match.fireAnnounced) {
    match.fire = 8; match.fireAnnounced = true;
    pushTicker(match, pick(match.rng, C.fire));
  }

  // ---- player control (home team) ----
  const keys = state.keys;
  const ctrl = match.home[match.controlled];
  const ballOwner = match.ball.owner;
  // auto-switch control to the home player nearest the ball when we don't have it
  if (!ballOwner || ballOwner.team !== 'home') {
    const cands = match.home.filter((p) => p.pos !== 'GK');
    match.controlled = match.home.indexOf(cands[nearestToBall(cands, match.ball)]);
  } else if (ballOwner.team === 'home') {
    match.controlled = match.home.indexOf(ballOwner);
  }
  const c = match.home[match.controlled];
  let mx = 0, my = 0;
  if (keys['arrowup'] || keys['w']) my -= 1;
  if (keys['arrowdown'] || keys['s']) my += 1;
  if (keys['arrowleft'] || keys['a']) mx -= 1;
  if (keys['arrowright'] || keys['d']) mx += 1;
  const sprint = !!(keys['shift']);
  if (mx || my) {
    const len = Math.hypot(mx, my);
    movePlayer(match, c, c.x + (mx / len) * 60, c.y + (my / len) * 60, dt, sprint);
  } else {
    movePlayer(match, c, c.x, c.y, dt, false);
  }
  // charge shot
  if (keys[' '] && match.ball.owner === c && c.shootCd <= 0) {
    match.charging = Math.min(1, match.charging + dt * 1.1);
    // curve while charging
    c.curve = (keys['arrowleft'] || keys['a'] ? -1 : 0) + (keys['arrowright'] || keys['d'] ? 1 : 0);
    c.curve *= 260 * match.charging;
    if (match.charging > 0.15 && Math.abs(c.curve) > 0) match.ball.spin = c.curve;
  }
  // mouse aim shot
  if (state.mouse.clicked) {
    state.mouse.clicked = false;
    if (match.ball.owner === c && c.shootCd <= 0) {
      const angle = Math.atan2(state.mouse.cy - c.y, state.mouse.cx - c.x);
      c.chipShot = false;
      releaseBall(match, c, 640, angle, false);
      match.stats.shotsHome++;
      match.momentum = clamp(match.momentum + 6, 0, 100);
      match.charging = 0;
    }
  }

  // teammates + away AI
  for (const p of match.home) {
    if (p === c) continue;
    aiThink(match, p, dt);
  }
  for (const p of match.away) aiThink(match, p, dt);

  // tackle on the run: controlled player auto-tackles when close to the ball carrier
  if (match.ball.owner && match.ball.owner.team === 'away') tryTackle(match, c);

  keeperSaveCheck(match);
  updateBall(match, dt);
  // ball pickup: loose ball near a player gets trapped
  if (!match.ball.owner && match.ball.z < 12 && Math.hypot(match.ball.vx, match.ball.vy) < 340) {
    for (const p of allPlayers(match)) {
      if (dist(p.x, p.y, match.ball.x, match.ball.y) < 20) {
        match.ball.owner = p;
        match.ball.lastTouch = p;
        match.ball.vx = 0; match.ball.vy = 0;
        if (p.team === 'home') match.controlled = match.home.indexOf(p);
        break;
      }
    }
  }
}

// ---- input edge events (called from main.js) ----

export function onKeyDown(state, key) {
  const match = state.match;
  if (!match) return;
  if (key === 'x' || key === 'k') {
    const c = match.home[match.controlled];
    if (match.ball.owner === c && match.phase === 'open') passBall(match, c);
  }
  if (key === 'c' || key === 'l') {
    const c = match.home[match.controlled];
    if (match.ball.owner === c && match.phase === 'open' && c.shootCd <= 0) {
      c.chipShot = true;
      shootAtGoal(match, c, 520);
      match.charging = 0;
    }
  }
}

export function onKeyUp(state, key) {
  const match = state.match;
  if (!match) return;
  if (key === ' ') {
    const c = match.home[match.controlled];
    if (match.ball.owner === c && match.phase === 'open' && c.shootCd <= 0 && match.charging > 0.05) {
      c.chipShot = false;
      shootAtGoal(match, c, 380 + match.charging * 520);
    }
    match.charging = 0;
    if (c) c.curve = 0;
  }
}
