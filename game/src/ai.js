// Meridian Street Soccer — ai.js
// One job: decide where every non-controlled player runs.
// Teammates offer passing lanes and hold shape; opponents press the carrier
// and track back; goalkeepers guard their line and rush a close ball.

import { FORMATION, PITCH, PLAYER_RADIUS } from './config.js';
import { clamp, distance, movePlayerToward } from './physics.js';

function homeBase(player, index) {
  const spot = FORMATION[index % FORMATION.length];
  return { x: PITCH.left + spot.x * (PITCH.right - PITCH.left), y: PITCH.top + spot.y * (PITCH.bottom - PITCH.top) };
}

function awayBase(player, index) {
  const spot = FORMATION[index % FORMATION.length];
  return {
    x: PITCH.right - spot.x * (PITCH.right - PITCH.left),
    y: PITCH.top + spot.y * (PITCH.bottom - PITCH.top),
  };
}

// The spot a player drifts toward when their team has the ball: pushed up
// the pitch, spread wide so a pass always has somewhere to go.
function attackingSpot(player, index, attackRight) {
  const base = attackRight ? homeBase(player, index) : awayBase(player, index);
  const midX = (PITCH.left + PITCH.right) / 2;
  const shift = attackRight ? 150 : -150;
  return { x: clamp(base.x + shift, PITCH.left + 40, PITCH.right - 40), y: base.y };
}

function defendingSpot(player, index, attackRight) {
  const base = attackRight ? homeBase(player, index) : awayBase(player, index);
  const midX = (PITCH.left + PITCH.right) / 2;
  const shift = attackRight ? -90 : 90;
  return { x: clamp(base.x + shift, PITCH.left + 40, PITCH.right - 40), y: base.y };
}

// A goalkeeper shuffles along the goal line tracking the ball, and charges
// out when the ball comes close to their box.
export function goalkeeperMove(keeper, ball, ownGoalX, dt, speed) {
  const goalY = (PITCH.top + PITCH.bottom) / 2;
  const guardX = ownGoalX < (PITCH.left + PITCH.right) / 2 ? PITCH.left + 16 : PITCH.right - 16;
  const ballNear = distance(ball.x, ball.y, guardX, goalY) < 210;
  if (ballNear && ball.z < 30) {
    movePlayerToward(keeper, ball.x, ball.y, speed * 1.05, dt);
  } else {
    const trackY = clamp(ball.y, goalY - 52, goalY + 52);
    movePlayerToward(keeper, guardX, trackY, speed, dt);
  }
}

// Pick the best pass target: the teammate furthest up the pitch who is not
// tightly marked, preferring one ahead of the passer.
export function choosePassTarget(passer, teammates, opponents) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === passer || mate.role === 'GK') continue;
    const forward = passer.team === 'home'
      ? mate.x - passer.x
      : passer.x - mate.x;
    let nearestMarker = Infinity;
    for (const opp of opponents) nearestMarker = Math.min(nearestMarker, distance(mate.x, mate.y, opp.x, opp.y));
    const score = forward * 0.9 + nearestMarker * 1.4 + (mate.role === 'FW' ? 40 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// One AI tick for a single outfield player.
export function aiMovePlayer(player, index, state, dt) {
  const ball = state.ball;
  const myTeam = player.team === 'home' ? state.home : state.away;
  const otherTeam = player.team === 'home' ? state.away : state.home;
  const attackRight = player.team === 'home';
  const weHaveBall = ball.owner && ball.owner.team === player.team;
  const theyHaveBall = ball.owner && ball.owner.team !== player.team;
  const speed = player.role === 'FW' ? 252 : 238;

  if (player.role === 'GK') {
    const ownGoalX = player.team === 'home' ? PITCH.left : PITCH.right;
    goalkeeperMove(player, ball, ownGoalX, dt, 250);
    return;
  }

  // Press: the closest outfield player chases the ball carrier.
  if (theyHaveBall) {
    const closest = closestOutfield(otherTeam, ball);
    if (closest === player) {
      movePlayerToward(player, ball.x, ball.y, speed * 1.08, dt);
      return;
    }
  }

  // Support: when we have the ball, drift into space ahead of it.
  if (weHaveBall) {
    const spot = attackingSpot(player, index, attackRight);
    // Stay goal-side of the ball carrier so a backwards pass stays open.
    const targetX = attackRight ? Math.min(spot.x, ball.x + 260) : Math.max(spot.x, ball.x - 260);
    movePlayerToward(player, targetX, spot.y, speed * 0.85, dt);
    return;
  }

  // Loose ball: the nearest player on each side goes for it.
  if (!ball.owner) {
    const closest = closestOutfield(myTeam, ball);
    if (closest === player) {
      movePlayerToward(player, ball.x, ball.y, speed, dt);
      return;
    }
  }

  // Otherwise hold the defensive shape, shading toward the ball.
  const spot = defendingSpot(player, index, attackRight);
  const shade = clamp((ball.x - (PITCH.left + PITCH.right) / 2) * 0.12, -60, 60);
  movePlayerToward(player, spot.x + shade, spot.y, speed * 0.8, dt);
}

function closestOutfield(team, ball) {
  let best = null;
  let bestD = Infinity;
  for (const p of team) {
    if (p.role === 'GK') continue;
    const d = distance(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

// The controlled player is the home outfielder nearest the ball; it changes
// on a pass so the player always chases the play, never a straggler.
export function pickControlledPlayer(state) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.home) {
    if (p.role === 'GK') continue;
    const d = distance(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best || state.home[3];
}

export { PLAYER_RADIUS };
