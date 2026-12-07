// Meridian Street Soccer — main.js
// One job: own the match. It builds the teams, runs the loop, moves the
// controlled player, resolves passes, shots and goals, ticks the clock and
// switches between menu, play, goal celebration and full time.
// Screenshot presets (?shot=1..4) set up deterministic scenes for the maker.

import {
  AWAY,
  FORMATION,
  GOAL_CELEBRATION_SECONDS,
  HOME,
  MATCH_SECONDS,
  PASS_SPEED,
  PITCH,
  SHOT_SPEED,
  SPRINT_DRAIN,
  SPRINT_SPEED,
  STAMINA_REGEN,
  TEAM_SIZE,
  WALK_SPEED,
} from './config.js';
import { choosePassTarget, aiMovePlayer, pickControlledPlayer } from './ai.js';
import { ensureAudio, playBounce, playCheer, playKick, playPass, playWhistle } from './audio.js';
import { consumePresses, initInput, keys, mouse } from './input.js';
import { clamp, distance, kickBall, movePlayerToward, separatePlayers, stepBall, tryTrap } from './physics.js';
import {
  drawBall,
  drawBanner,
  drawCrowd,
  drawFullTime,
  drawGoals,
  drawMenu,
  drawPitch,
  drawPlayers,
  drawScoreboard,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  phase: 'menu', // menu | play | goal | fulltime
  phaseLabel: 'MENU',
  elapsed: 0,
  score: { home: 0, away: 0 },
  goalTimer: 0,
  goalScorer: null,
  excitement: 0,
  time: 0,
  home: [],
  away: [],
  ball: { x: 640, y: 388, z: 0, vx: 0, vy: 0, vz: 0, owner: null, freeTimer: 0, bounced: false },
  controlled: null,
  stats: { shots: 0, passes: 0 },
  kickoffTeam: 'home',
};

// Exposed for automated play-testing; the game itself never reads it.
window.__meridian = state;

function makeTeam(teamKey, attackRight) {
  const def = teamKey === 'home' ? HOME : AWAY;
  const players = [];
  for (let i = 0; i < TEAM_SIZE; i++) {
    const spot = FORMATION[i];
    const fx = attackRight ? spot.x : 1 - spot.x;
    players.push({
      team: teamKey,
      role: spot.role,
      number: teamKey === 'home' ? [1, 4, 5, 8, 9][i] : [1, 2, 3, 7, 10][i],
      x: PITCH.left + fx * (PITCH.right - PITCH.left),
      y: PITCH.top + spot.y * (PITCH.bottom - PITCH.top),
      stamina: 100,
      sprinting: false,
    });
  }
  return players;
}

function resetPositions(kickoffTeam) {
  state.home = makeTeam('home', true);
  state.away = makeTeam('away', false);
  state.ball = { x: 640, y: 388, z: 0, vx: 0, vy: 0, vz: 0, owner: null, freeTimer: 0, bounced: false };
  if (kickoffTeam === 'away') {
    // Away kicks off: their forward takes the ball at the centre spot.
    state.ball.owner = state.away[4];
  } else {
    state.ball.owner = state.home[4];
  }
  state.controlled = pickControlledPlayer(state);
  state.kickoffTeam = kickoffTeam;
}

function startMatch() {
  ensureAudio();
  state.score = { home: 0, away: 0 };
  state.elapsed = 0;
  state.stats = { shots: 0, passes: 0 };
  state.excitement = 0;
  resetPositions('home');
  state.phase = 'play';
  state.phaseLabel = '1ST HALF';
  playWhistle(1);
}

function celebrateGoal(scorerTeam) {
  state.phase = 'goal';
  state.phaseLabel = 'GOAL!';
  state.goalTimer = GOAL_CELEBRATION_SECONDS;
  state.goalScorer = scorerTeam;
  state.excitement = 1;
  playCheer();
  playWhistle(2);
}

function endMatch() {
  state.phase = 'fulltime';
  state.phaseLabel = 'FULL TIME';
  playWhistle(3);
}

function checkGoal() {
  const ball = state.ball;
  const midY = (PITCH.top + PITCH.bottom) / 2;
  if (ball.z > 40) return; // a ball sailing over the bar is not a goal
  if (ball.x < PITCH.left && Math.abs(ball.y - midY) < PITCH.goalHalfWidth - 4) {
    state.score.away += 1;
    celebrateGoal('away');
  } else if (ball.x > PITCH.right && Math.abs(ball.y - midY) < PITCH.goalHalfWidth - 4) {
    state.score.home += 1;
    celebrateGoal('home');
  } else if (ball.x < PITCH.left - 4 || ball.x > PITCH.right + 4) {
    // Out behind the goal but outside the mouth: goal kick, back to kickoff.
    resetPositions(state.kickoffTeam === 'home' ? 'away' : 'home');
  }
}

function doPass() {
  const ball = state.ball;
  const carrier = ball.owner;
  if (!carrier) return;
  const mates = carrier.team === 'home' ? state.home : state.away;
  const foes = carrier.team === 'home' ? state.away : state.home;
  const target = choosePassTarget(carrier, mates, foes);
  if (!target) return;
  kickBall(ball, target.x, target.y, PASS_SPEED, 0);
  state.stats.passes += 1;
  playPass();
  if (carrier.team === 'home') state.controlled = target;
}

function doShoot() {
  const ball = state.ball;
  const carrier = ball.owner;
  if (!carrier) return;
  const attackRight = carrier.team === 'home';
  const goalX = attackRight ? PITCH.right + 10 : PITCH.left - 10;
  const midY = (PITCH.top + PITCH.bottom) / 2;
  // Aim at a corner of the goal, away from the goalkeeper's line.
  const keeper = (carrier.team === 'home' ? state.away : state.home)[0];
  const aimY = keeper.y > midY ? midY - 42 : midY + 42;
  kickBall(ball, goalX, aimY, SHOT_SPEED, 260);
  state.stats.shots += 1;
  playKick(true);
}

function moveControlled(dt) {
  const p = state.controlled;
  if (!p) return;
  let dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  let dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  if (len > 0) {
    dx /= len;
    dy /= len;
  }
  const wantSprint = keys.sprint && p.stamina > 1 && len > 0;
  const speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
  p.x = clamp(p.x + dx * speed * dt, PITCH.left - 26, PITCH.right + 26);
  p.y = clamp(p.y + dy * speed * dt, PITCH.top + 6, PITCH.bottom - 6);
  p.sprinting = wantSprint;
  if (wantSprint) p.stamina = Math.max(0, p.stamina - SPRINT_DRAIN * dt);
  else p.stamina = Math.min(100, p.stamina + STAMINA_REGEN * dt);
  // The ball rides at the carrier's feet, a step ahead of their run.
  if (state.ball.owner === p) {
    state.ball.x = p.x + dx * 16;
    state.ball.y = p.y + dy * 16;
    state.ball.z = 0;
  }
}

function updatePlay(dt) {
  state.elapsed += dt;
  if (state.elapsed >= MATCH_SECONDS) {
    state.elapsed = MATCH_SECONDS;
    endMatch();
    return;
  }
  state.phaseLabel = state.elapsed < MATCH_SECONDS / 2 ? '1ST HALF' : '2ND HALF';
  moveControlled(dt);
  if (keys.passPressed) doPass();
  if (keys.shootPressed) doShoot();

  // AI runs for every player except the controlled one.
  for (let i = 0; i < state.home.length; i++) {
    if (state.home[i] !== state.controlled) aiMovePlayer(state.home[i], i, state, dt);
  }
  for (let i = 0; i < state.away.length; i++) aiMovePlayer(state.away[i], i, state, dt);

  const ball = state.ball;
  if (ball.owner) {
    const carrier = ball.owner;
    // The carrier's teammates and opponents still jostle; the ball follows.
    ball.x = carrier.x;
    ball.y = carrier.y;
  } else {
    if (ball.freeTimer > 0) ball.freeTimer -= dt;
    stepBall(ball, dt);
    if (ball.bounced) {
      playBounce();
      ball.bounced = false;
    }
    // Anyone can trap a loose ball.
    for (const p of [...state.home, ...state.away]) {
      if (tryTrap(ball, p)) {
        if (p.team === 'home') state.controlled = pickControlledPlayer(state);
        break;
      }
    }
    checkGoal();
  }
  separatePlayers([...state.home, ...state.away]);
  // If the controlled player drifts far from the play, hand control to the
  // home player nearest the ball so the game never strands the user.
  if (state.controlled && distance(state.controlled.x, state.controlled.y, ball.x, ball.y) > 420) {
    state.controlled = pickControlledPlayer(state);
  }
  state.excitement = Math.max(0, state.excitement - dt * 0.25);
}

function update(dt) {
  state.time += dt;
  if (state.phase === 'menu') {
    if (keys.startPressed || mouse.clicked) startMatch();
  } else if (state.phase === 'play') {
    updatePlay(dt);
  } else if (state.phase === 'goal') {
    state.goalTimer -= dt;
    state.excitement = Math.max(0.55, state.excitement - dt * 0.12);
    if (state.ball.owner) {
      state.ball.owner = null;
    }
    stepBall(state.ball, dt);
    if (state.goalTimer <= 0) {
      resetPositions(state.goalScorer === 'home' ? 'away' : 'home');
      state.phase = 'play';
      state.phaseLabel = state.elapsed < MATCH_SECONDS / 2 ? '1ST HALF' : '2ND HALF';
      playWhistle(1);
    }
  } else if (state.phase === 'fulltime') {
    if (keys.startPressed || mouse.clicked) startMatch();
  }
  consumePresses();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawPitch(ctx, state.time);
  // The crowd stands sit outside the pitch, so they are drawn after the
  // pitch fills the canvas background — drawing them first hid them.
  drawCrowd(ctx, state.excitement, state.time);
  drawGoals(ctx);
  drawPlayers(ctx, [...state.home, ...state.away], state.phase === 'play' ? state.controlled : null, state.time);
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state);
  if (state.phase === 'menu') drawMenu(ctx, state);
  if (state.phase === 'goal') {
    const scorer = state.goalScorer === 'home' ? 'MERIDIAN BLUES' : 'AMBER ROVERS';
    drawBanner(ctx, 'GOAL!', `${scorer} score — ${state.score.home} : ${state.score.away}`, '#ffe14d');
  }
  if (state.phase === 'fulltime') drawFullTime(ctx, state);
}

// ---- screenshot presets: deterministic scenes, one per ?shot= value ----
function applyShotPreset(shot) {
  resetPositions('home');
  state.phase = 'play';
  if (shot === 1) {
    // Kickoff cover: both teams in formation, scoreboard and clock visible.
    state.elapsed = 0;
    state.phaseLabel = '1ST HALF';
  } else if (shot === 2) {
    // Mid-play pass: the ball travelling between two Blues midfielders.
    state.elapsed = 34.4;
    state.phaseLabel = '1ST HALF';
    state.home[3].x = 560;
    state.home[3].y = 330;
    state.away[3].x = 620;
    state.away[3].y = 430;
    state.ball.owner = null;
    state.ball.x = 600;
    state.ball.y = 360;
    state.ball.vx = 420;
    state.ball.vy = 60;
    state.controlled = state.home[3];
  } else if (shot === 3) {
    // Shot on goal: a Blues forward striking, ball rising toward the net.
    state.elapsed = 58.2;
    state.phaseLabel = '2ND HALF';
    state.home[4].x = 980;
    state.home[4].y = 400;
    state.away[0].x = PITCH.right - 18;
    state.away[0].y = 420;
    state.ball.owner = null;
    state.ball.x = 1030;
    state.ball.y = 396;
    state.ball.z = 34;
    state.ball.vx = 700;
    state.ball.vy = -40;
    state.ball.vz = 180;
    state.controlled = state.home[4];
  } else if (shot === 4) {
    // Goal celebration: Blues lead 2–1, crowd on its feet, GOAL! banner up.
    state.score = { home: 2, away: 1 };
    state.elapsed = 67.2;
    state.phaseLabel = '2ND HALF';
    state.phase = 'goal';
    state.goalScorer = 'home';
    state.goalTimer = 99;
    state.excitement = 1;
    state.ball.x = PITCH.right + 12;
    state.ball.y = 388;
    state.ball.z = 0;
    state.ball.owner = null;
  }
  state.controlled = state.controlled || pickControlledPlayer(state);
  render();
}

initInput(canvas, (x, y) => {
  if (state.phase === 'menu' && x >= 540 && x <= 740 && y >= 410 && y <= 466) startMatch();
  if (state.phase === 'fulltime' && x >= 540 && x <= 740 && y >= 430 && y <= 486) startMatch();
});

resetPositions('home');

const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) {
  applyShotPreset(shot);
} else {
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
