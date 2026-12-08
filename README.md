# SUNDAY LEAGUE CUP: 5-a-side arcade football — momentum fire-shots, charged curve shots, stamina sprint, 3-round cup vs 3 rival styles, rain & wind pitches, set pieces, half-time drama and a trophy final

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Tiannuryadins/makefun-best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Tiannuryadins/makefun-best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

An original 5-a-side arcade soccer game for the [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600) bounty on make.fun. You are Harbor Rovers (blue). Beat three rivals — a defensive wall, a counter-attacking side, and a high-pressing champion — to lift the Sunday League Cup.

## The systems (all visible in the screenshots)

- **Momentum fire-shots** — passes, tackles and shots on target build a momentum meter. At 100% the team goes ON FIRE for 8 seconds: shots fly faster, bend harder, and the keeper cannot hold them.
- **Charged curve shots** — hold SPACE to charge a shot from a tap-in to full power, and steer the curve left or right while charging; wind bends long shots in the air too. C chips the ball over the keeper.
- **Stamina sprint** — SHIFT sprints but drains stamina; below 25% a player is tired (slower, with a red stamina ring). Sprint wisely, rest at half-time.
- **A 3-round cup, not one match** — quarter-final vs Dockside United's defensive wall, semi-final vs Riverside Rovers' counter-attacks, the final vs Harbor Kings' high press. Win to advance, lose and run it back, win all three and lift the trophy.
- **Weather and pitch conditions** — each round draws clear skies, rain (the ball skids, players slip) or wind (shots bend). Shown on the scoreboard and in the play.
- **A real match flow** — kick-offs, throw-ins, corners, goal kicks, half-time and full-time, with a live commentary ticker, a crowd that waves when you score, goal confetti, and a full-time stats table (shots, passes, tackles, saves).
- **10 named players with real stats** — speed, shot, pass and tackle ratings change how each player moves, shoots and wins the ball; the keeper dives for saves and distributes upfield.

## How to play

`node serve.ts`, then open http://localhost:8080. Press ENTER to kick off. WASD / Arrows move, X pass, SPACE (hold) shoot with curve, C chip shot, SHIFT sprint, mouse click shoots toward the cursor, P pause. A match is 2 × 45 minutes (120 real seconds). Win the quarter-final, semi-final and final to become champions.

## Files

- `game/index.html` — the page; `game/src/main.js` — boot and loop; `game/src/engine.js` — ball physics, AI, set pieces, momentum and stamina; `game/src/state.js` — match and cup state; `game/src/render.js` — all the painting (pitch, crowd, HUD); `game/src/config.js` — teams, players, weather, cup rounds; `game/src/input.js` — keyboard and mouse; `game/src/shots.js` — the four staged screenshot scenes.
- `main.ts` — hands the game in (copies `game/` and `screenshots/`, writes `dossier.json` with the vendored `vendor/makefun-game.ts`).
- `shots.json` — the four screenshot scenes (`?shot=kickoff|action|goal|fulltime`).
