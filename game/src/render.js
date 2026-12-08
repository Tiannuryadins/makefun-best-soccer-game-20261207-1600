// SUNDAY LEAGUE CUP — render: striped pitch, two stands of animated crowd,
// players with shadows + stamina rings, ball with spin, scoreboard, clock,
// momentum meter, power bar, commentary ticker, goal confetti, rain/wind.
// Everything is drawn in code; no image is loaded.

import { GOAL, HOME, PITCH, RIVALS, ROUND_NAMES, W, H } from './config.js';
import { clockLabel, matchMinute, SCREEN_CUP, SCREEN_FULLTIME, SCREEN_HALFTIME, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './state.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function crowdDotColor(i) {
  const palette = ['#ff5d8f', '#ffd23f', '#37c978', '#ffffff', '#ff8c42', '#29b6f6', '#e58cff'];
  return palette[i % palette.length];
}

export function drawCrowd(ctx, state, top) {
  const y0 = top ? 6 : H - 96;
  const h = top ? 34 : 72;
  const rows = top ? 2 : 4;
  ctx.fillStyle = '#1d2733';
  ctx.fillRect(0, y0, W, h);
  // rows of heads
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < 96; i++) {
      const x = 10 + i * 13.2;
      const y = y0 + 9 + row * 14;
      const wave = state.match && state.match.crowdWave > 0
        ? Math.sin((x / 60) + state.now * 9) * 7 * state.match.crowdWave
        : 0;
      const bob = Math.sin(state.now * 2.2 + i * 0.9 + row) * 1.2;
      ctx.fillStyle = crowdDotColor(i + row * 7);
      ctx.beginPath();
      ctx.arc(x, y + bob - wave, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // a few flags
  for (let i = 0; i < 7; i++) {
    const x = 90 + i * 170 + Math.sin(state.now * 1.3 + i) * 3;
    const y = y0 + 4;
    ctx.strokeStyle = '#c8d2dc';
    ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = i % 2 ? '#ffd23f' : '#2f7fe0';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 16, y + 4); ctx.lineTo(x, y + 9); ctx.closePath(); ctx.fill();
  }
}

export function drawPitch(ctx, state) {
  const p = PITCH;
  // surround
  ctx.fillStyle = '#0d3b1e';
  ctx.fillRect(0, 44, W, H - 44 - 96);
  // stripes
  const stripes = 11;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(p.x + (p.w / stripes) * i, p.y, p.w / stripes + 1, p.h);
  }
  // mowing sheen
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(p.x, p.y, p.w, p.h / 2);
  // border
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(p.x, p.y, p.w, p.h);
  // halfway line + centre circle + spot
  ctx.beginPath(); ctx.moveTo(p.x + p.w / 2, p.y); ctx.lineTo(p.x + p.w / 2, p.y + p.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 4, 0, Math.PI * 2); ctx.fill();
  // boxes + penalty spots + arcs
  for (const side of [0, 1]) {
    const gx = side === 0 ? p.x : p.x + p.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? p.x : p.x + p.w - 150, p.y + p.h / 2 - 130, 150, 260);
    ctx.strokeRect(side === 0 ? p.x : p.x + p.w - 58, p.y + p.h / 2 - 78, 58, 156);
    ctx.beginPath(); ctx.arc(gx + dir * 104, p.y + p.h / 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + dir * 104, p.y + p.h / 2, 52, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9); ctx.stroke();
    // corner arcs
    const cyTop = p.y, cyBot = p.y + p.h;
    ctx.beginPath(); ctx.arc(side === 0 ? p.x : p.x + p.w, cyTop, 12, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(side === 0 ? p.x : p.x + p.w, cyBot, 12, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5); ctx.stroke();
  }
  // goals (behind the line, drawn as nets)
  for (const side of [0, 1]) {
    const gx = side === 0 ? p.x - GOAL.depth : p.x + p.w;
    const cy = p.y + p.h / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, cy - GOAL.half, GOAL.depth, GOAL.half * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(gx, cy - GOAL.half, GOAL.depth, GOAL.half * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(gx, cy - GOAL.half + (GOAL.half * 2 * i) / 4); ctx.lineTo(gx + GOAL.depth, cy - GOAL.half + (GOAL.half * 2 * i) / 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx + (GOAL.depth * i) / 4, cy - GOAL.half); ctx.lineTo(gx + (GOAL.depth * i) / 4, cy + GOAL.half); ctx.stroke();
    }
    // posts
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(side === 0 ? p.x - 3 : p.x + p.w - 1, cy - GOAL.half - 3, 4, 6);
    ctx.fillRect(side === 0 ? p.x - 3 : p.x + p.w - 1, cy + GOAL.half - 3, 4, 6);
  }
}

function drawPlayer(ctx, state, p, match) {
  const teamColor = p.team === 'home' ? HOME.color : match.rival.color;
  const trim = p.team === 'home' ? HOME.trim : match.rival.trim;
  const isGK = p.pos === 'GK';
  const shirt = isGK ? (p.team === 'home' ? HOME.keeper : match.rival.keeper) : teamColor;
  const controlled = match && p.team === 'home' && match.home[match.controlled] === p;
  const dive = p.dive > 0 ? Math.sin((0.5 - p.dive) * Math.PI) * 16 * p.diveDir : 0;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 12, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  const bob = p.vx || p.vy ? Math.sin(state.now * 14 + p.no) * 1.5 : 0;
  const cx = p.x, cy = p.y + bob + dive;
  // control ring + arrow (arrow hides while a shot is charging — the power bar takes its place)
  if (controlled) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2); ctx.stroke();
    if (!(match && match.charging > 0.05)) {
      const ay = cy - 58 + Math.sin(state.now * 5) * 3;
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.moveTo(cx, ay + 8); ctx.lineTo(cx - 6, ay - 2); ctx.lineTo(cx + 6, ay - 2); ctx.closePath(); ctx.fill();
    }
  }
  // stamina ring under tired players
  if (p.stamina < 25) {
    ctx.strokeStyle = 'rgba(255,80,60,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 17, -Math.PI / 2, -Math.PI / 2 + (p.stamina / 25) * Math.PI * 2); ctx.stroke();
  }
  // body
  ctx.fillStyle = p.flash > 0 ? '#ffffff' : shirt;
  ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // head
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(cx, cy - 4, 5.5, 0, Math.PI * 2); ctx.fill();
  // number
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.no), cx, cy + 5);
  // stamina bar under the controlled player
  if (controlled) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, cx - 16, cy + 18, 32, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = p.stamina < 25 ? '#ff5d4d' : '#37c978';
    rr(ctx, cx - 16, cy + 18, 32 * (p.stamina / 100), 5, 2.5);
    ctx.fill();
  }
  // name tag for the controlled player and the ball carrier
  if (controlled || (match && match.ball.owner === p)) {
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    const label = `${p.name} · ${p.pos}`;
    const tw = ctx.measureText(label).width + 10;
    rr(ctx, cx - tw / 2, cy - 44, tw, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, cx, cy - 36);
  }
}

function drawBall(ctx, state, match) {
  const b = match.ball;
  const scale = 1 + b.z / 220;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 10, 8 * scale, 3.5 * scale, 0, 0, Math.PI * 2); ctx.fill();
  const by = b.y - b.z * 0.45;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, by, 7 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1;
  ctx.stroke();
  // pentagon + spin seams
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(b.x, by, 2.6 * scale, 0, Math.PI * 2); ctx.fill();
  const rot = state.now * 3 + (b.spin || 0) * 0.02;
  for (let i = 0; i < 3; i++) {
    const a = rot + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * 5 * scale, by + Math.sin(a) * 5 * scale, 1.4 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawScoreboard(ctx, state, match) {
  const cx = W / 2;
  ctx.fillStyle = 'rgba(10,18,28,0.92)';
  rr(ctx, cx - 260, 52, 520, 52, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  rr(ctx, cx - 260, 52, 520, 52, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // team names
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = HOME.trim;
  ctx.fillText(HOME.short, cx - 205, 72);
  ctx.fillStyle = match.rival.trim;
  ctx.fillText(match.rival.short, cx + 205, 72);
  // score
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${match.scoreHome}  :  ${match.scoreAway}`, cx, 74);
  // clock + half + round
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = match.half === 2 ? '#ffd23f' : '#9fd8ff';
  ctx.fillText(`${clockLabel(match)}  ${match.half === 1 ? '1ST HALF' : '2ND HALF'}`, cx, 96);
  // round + weather, left and right of the board
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.textAlign = 'left';
  ctx.fillText(`${ROUND_NAMES[match.round]}  ·  ${match.weather.icon} ${match.weather.name}`, 100, 66);
  ctx.textAlign = 'right';
  ctx.fillText(`CUP: ${state.cupWins.length} WON  ·  ROUND ${match.round + 1}/3`, W - 100, 66);
  // momentum bar under the board
  const mw = 200;
  const mx = cx - mw / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, mx - 2, 108, mw + 4, 12, 6);
  ctx.fill();
  const fire = match.fire > 0;
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#37c978');
  grad.addColorStop(0.7, '#ffd23f');
  grad.addColorStop(1, '#ff5d2a');
  ctx.fillStyle = fire ? '#ff5d2a' : grad;
  if (match.momentum > 0.5) {
    rr(ctx, mx, 108, Math.max(10, (mw * match.momentum) / 100), 12, 6);
    ctx.fill();
  }
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = fire ? '#ff8c42' : '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(fire ? '🔥 ON FIRE — shots are unstoppable!' : `MOMENTUM ${Math.floor(match.momentum)}% — passes, tackles & shots build it`, cx, 132);
}

function drawPowerBar(ctx, state, match) {
  if (match.charging <= 0.02) return;
  const c = match.home[match.controlled];
  const bw = 120;
  const bx = c.x - bw / 2, by = c.y - 66;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  rr(ctx, bx - 2, by - 2, bw + 4, 14, 7);
  ctx.fill();
  const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  g.addColorStop(0, '#37c978'); g.addColorStop(0.6, '#ffd23f'); g.addColorStop(1, '#ff3b30');
  ctx.fillStyle = g;
  rr(ctx, bx, by, bw * match.charging, 10, 5);
  ctx.fill();
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(match.charging > 0.85 ? 'FULL POWER!' : 'POWER — steer curve with ← →', c.x, by - 8);
}

function drawTicker(ctx, state, match) {
  ctx.fillStyle = 'rgba(10,18,28,0.94)';
  ctx.fillRect(0, H - 24, W, 24);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🎙', 12, H - 12);
  ctx.fillStyle = '#e8f2fa';
  ctx.font = '13px system-ui, sans-serif';
  const line = match.ticker[0] || 'Welcome to the Sunday League ground.';
  ctx.fillText(line, 36, H - 12);
  // controls hint
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fb4c8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD move · X pass · SPACE hold to shoot · C chip · SHIFT sprint · P pause', W - 12, H - 12);
}

function drawBanner(ctx, match) {
  if (!match.banner || match.bannerT <= 0) return;
  const a = Math.min(1, match.bannerT / 0.4);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const big = match.banner.text.length > 12;
  ctx.font = `900 ${big ? 44 : 64}px system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(match.banner.text, W / 2 + 3, 281);
  ctx.fillStyle = match.banner.text === 'GOOOAL!' ? '#ffd23f' : '#ffffff';
  ctx.fillText(match.banner.text, W / 2, 278);
  if (match.banner.sub) {
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = '#e8f2fa';
    ctx.fillText(match.banner.sub, W / 2, 326);
  }
  ctx.restore();
}

function drawParticles(ctx, match) {
  for (const pt of match.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.spin);
    ctx.fillStyle = pt.color;
    ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.6);
    ctx.restore();
  }
}

function drawRain(ctx, match) {
  if (match.weather.id !== 'rain') return;
  ctx.strokeStyle = 'rgba(180,210,255,0.5)';
  ctx.lineWidth = 1.5;
  for (const r of match.rainDrops) {
    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - 6, r.y + 16); ctx.stroke();
  }
}

function drawWind(ctx, match) {
  if (match.weather.id !== 'wind') return;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = 160 + i * 90 + Math.sin(state_now(match) * 0.8 + i) * 12;
    const x = ((match.now * 90 + i * 260) % 1400) - 60;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 46, y + 4); ctx.stroke();
  }
}
function state_now(match) { return match.now || 0; }

export function drawPlay(ctx, state) {
  const match = state.match;
  drawCrowd(ctx, state, true);
  drawPitch(ctx, state);
  // players sorted by y so nearer ones draw on top
  const all = [...match.home, ...match.away].sort((a, b) => a.y - b.y);
  for (const p of all) drawPlayer(ctx, state, p, match);
  drawBall(ctx, state, match);
  drawParticles(ctx, match);
  drawRain(ctx, match);
  drawWind(ctx, match);
  drawScoreboard(ctx, state, match);
  drawPowerBar(ctx, state, match);
  drawBanner(ctx, match);
  drawCrowd(ctx, state, false);
  drawTicker(ctx, state, match);
  if (match.goalFlash > 0) {
    ctx.fillStyle = `rgba(255,210,63,${match.goalFlash * 0.18})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,16,26,0.92)';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, 14);
  ctx.stroke();
}

export function drawTitle(ctx, state) {
  drawCrowd(ctx, state, true);
  // pitch backdrop, empty and inviting
  const fake = { ...state.match, home: [], away: [] };
  drawPitch(ctx, state);
  drawCrowd(ctx, state, false);
  ctx.fillStyle = 'rgba(6,14,24,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('SUNDAY LEAGUE CUP', W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('5-a-side arcade football — win the cup in 3 rounds', W / 2, 200);
  // feature chips
  const chips = [
    '🔥 Momentum fire-shots', '💨 Charged curve shots', '⚡ Stamina sprint',
    '🌧 Rain & wind pitches', '🏆 Quarter → Semi → Final', '🎙 Live commentary',
  ];
  ctx.font = 'bold 15px system-ui, sans-serif';
  let cx = W / 2 - 470;
  for (const chip of chips) {
    const tw = ctx.measureText(chip).width + 22;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    rr(ctx, cx, 232, tw, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#eaf3fb';
    ctx.fillText(chip, cx + tw / 2, 248);
    cx += tw + 12;
  }
  drawPanel(ctx, W / 2 - 330, 292, 660, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('HOW TO PLAY', W / 2, 322);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3f5';
  const lines = [
    'You are HARBOR ROVERS (blue). Beat 3 rivals to lift the cup.',
    'WASD / Arrows — move · X — pass · SPACE (hold) — shoot, steer curve with ← →',
    'C — chip over the keeper · SHIFT — sprint (drains stamina) · Click — shoot at cursor',
    'Passes, tackles and shots on target build MOMENTUM. At 100% you go ON FIRE.',
    'Each round has its own rival style and weather: rain skids the ball, wind bends it.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 352 + i * 26));
  // start prompt
  const pulse = 0.65 + Math.sin(state.now * 4) * 0.35;
  ctx.fillStyle = `rgba(255,210,63,${pulse})`;
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('▶  PRESS ENTER TO KICK OFF  ◀', W / 2, 586);
  ctx.fillStyle = '#9fb4c8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('A complete match: 2 × 45 minutes, half-time, set pieces, full-time — then the next round.', W / 2, 622);
}

function statRow(ctx, label, home, away, y, w) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe3f5';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(label, W / 2 - w / 2, y);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(String(home), W / 2 - 40, y);
  ctx.fillText(String(away), W / 2 + 40, y);
}

export function drawFulltime(ctx, state) {
  const match = state.match;
  drawPlay(ctx, state);
  ctx.fillStyle = 'rgba(6,14,24,0.72)';
  ctx.fillRect(0, 0, W, H);
  const won = match.scoreHome > match.scoreAway;
  const draw = match.scoreHome === match.scoreAway;
  drawPanel(ctx, W / 2 - 330, 96, 660, 500);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd23f' : draw ? '#cfe3f5' : '#ff8c7a';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText(won ? '🏆 VICTORY!' : draw ? '🤝 IT\'S A DRAW' : '😤 DEFEAT', W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${HOME.short} ${match.scoreHome} : ${match.scoreAway} ${match.rival.short}`, W / 2, 200);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText(`${ROUND_NAMES[match.round]} · ${match.weather.name} · Full-time 90'`, W / 2, 232);
  // stats table
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('MATCH STATS', W / 2, 262);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(HOME.short, W / 2 - 40, 288);
  ctx.fillText(match.rival.short, W / 2 + 40, 288);
  const s = match.stats;
  const rows = [
    ['Shots', s.shotsHome, s.shotsAway],
    ['Shots on target', s.onTargetHome, s.onTargetAway],
    ['Passes', s.passesHome, s.passesAway],
    ['Tackles won', s.tacklesHome, s.tacklesAway],
    ['Saves', s.savesHome, s.savesAway],
  ];
  rows.forEach((r, i) => statRow(ctx, r[0], r[1], r[2], 316 + i * 26, 420));
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  const next = won
    ? (match.round < 2 ? 'Press ENTER — next round: the stakes get higher.' : 'Press ENTER — lift the cup!')
    : 'Press ENTER — run it back. Same round, fresh legs.';
  ctx.fillText(next, W / 2, 452);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('Top scorer so far: ' + (match.lastScorer || '—') + '  ·  Momentum peaked at ' + Math.floor(match.momentum) + '%', W / 2, 482);
}

export function drawHalftime(ctx, state) {
  drawPlay(ctx, state);
  ctx.fillStyle = 'rgba(6,14,24,0.66)';
  ctx.fillRect(0, 0, W, H);
  const match = state.match;
  drawPanel(ctx, W / 2 - 300, 200, 600, 220);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('HALF-TIME', W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${HOME.short} ${match.scoreHome} : ${match.scoreAway} ${match.rival.short}`, W / 2, 300);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText('Catch your breath. Stamina recovers at the break.', W / 2, 336);
  ctx.fillText(match.scoreHome > match.scoreAway ? 'You lead — keep the ball, keep the momentum.' : match.scoreHome < match.scoreAway ? 'You trail — push up and hunt the equaliser.' : 'All square — the second half decides it.', W / 2, 362);
  ctx.fillStyle = '#9fb4c8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Second half kicks off shortly…', W / 2, 396);
}

export function drawCup(ctx, state) {
  drawCrowd(ctx, state, true);
  drawPitch(ctx, state);
  drawCrowd(ctx, state, false);
  ctx.fillStyle = 'rgba(6,14,24,0.6)';
  ctx.fillRect(0, 0, W, H);
  // confetti rain
  const rng = state.rng;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText('🏆 CHAMPIONS! 🏆', W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('HARBOR ROVERS lift the Sunday League Cup!', W / 2, 240);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3f5';
  const rounds = ['Quarter-final', 'Semi-final', 'The Final'];
  state.cupWins.forEach((w, i) => {
    ctx.fillText(`${rounds[i]}: beat ${w.rival} ${w.score} — ${w.note}`, W / 2, 292 + i * 28);
  });
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 22px system-ui, sans-serif';
  const pulse = 0.65 + Math.sin(state.now * 4) * 0.35;
  ctx.fillStyle = `rgba(255,210,63,${pulse})`;
  ctx.fillText('PRESS ENTER TO PLAY AGAIN', W / 2, 420);
  ctx.fillStyle = '#9fb4c8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Three rounds, three rival styles, one cup. Thanks for playing!', W / 2, 452);
}

export function drawPause(ctx, state) {
  drawPlay(ctx, state);
  ctx.fillStyle = 'rgba(6,14,24,0.7)';
  ctx.fillRect(0, 0, W, H);
  drawPanel(ctx, W / 2 - 260, 240, 520, 200);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText('PAUSED', W / 2, 300);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText('P — resume · R — restart this round · Q — quit to title', W / 2, 340);
  ctx.fillText('WASD move · X pass · SPACE shoot · C chip · SHIFT sprint', W / 2, 368);
}

export function render(ctx, state) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0a1420';
  ctx.fillRect(0, 0, W, H);
  switch (state.screen) {
    case SCREEN_TITLE: drawTitle(ctx, state); break;
    case SCREEN_PLAY: drawPlay(ctx, state); break;
    case SCREEN_HALFTIME: drawHalftime(ctx, state); break;
    case SCREEN_FULLTIME: drawFulltime(ctx, state); break;
    case SCREEN_CUP: drawCup(ctx, state); break;
    case SCREEN_PAUSE: drawPause(ctx, state); break;
    default: drawTitle(ctx, state);
  }
}
