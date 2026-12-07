// Meridian Street Soccer — physics.js
// One job: how the ball and the players move, collide and slow down.
// No rendering, no AI, no input — just numbers in, numbers out.

import { BALL_FRICTION, BALL_RADIUS, PITCH, PLAYER_RADIUS } from './config.js';

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// The ball rolls with friction, bounces off the touchlines, and its height
// (z) rises on a shot and falls back under gravity; a bounce thud is reported.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 620 * dt; // gravity on the rising shot
  if (ball.z <= 0) {
    if (ball.z < -2 && Math.abs(ball.vz) > 120) ball.bounced = true;
    ball.z = 0;
    ball.vz = Math.abs(ball.vz) > 90 ? -ball.vz * 0.42 : 0;
  }
  const drag = Math.pow(BALL_FRICTION, dt * 60);
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.abs(ball.vx) < 4) ball.vx = 0;
  if (Math.abs(ball.vy) < 4) ball.vy = 0;
  // Top and bottom touchlines bounce the ball back into play.
  if (ball.y < PITCH.top + BALL_RADIUS) {
    ball.y = PITCH.top + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy);
  }
  if (ball.y > PITCH.bottom - BALL_RADIUS) {
    ball.y = PITCH.bottom - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy);
  }
  // Behind the goal lines the ball is dead unless it crossed inside a goal
  // mouth; the caller checks goals first and then resets for a kickoff.
  if (ball.x < PITCH.left - PITCH.goalDepth - 6) ball.x = PITCH.left - PITCH.goalDepth - 6;
  if (ball.x > PITCH.right + PITCH.goalDepth + 6) ball.x = PITCH.right + PITCH.goalDepth + 6;
}

export function kickBall(ball, targetX, targetY, speed, lift) {
  const dx = targetX - ball.x;
  const dy = targetY - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = lift || 0;
  ball.owner = null;
  ball.freeTimer = 0.18; // nobody traps it for a blink, so a pass travels
}

// Move a player toward a target at a capped speed, keeping them on the pitch.
export function movePlayerToward(player, targetX, targetY, speed, dt) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const step = Math.min(len, speed * dt);
  player.x += (dx / len) * step;
  player.y += (dy / len) * step;
  player.x = clamp(player.x, PITCH.left - 26, PITCH.right + 26);
  player.y = clamp(player.y, PITCH.top + 6, PITCH.bottom - 6);
}

// Two players cannot occupy the same spot: push overlapping pairs apart.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

// A player traps a loose ball that rolls into their feet.
export function tryTrap(ball, player) {
  if (ball.owner || ball.freeTimer > 0 || ball.z > 26) return false;
  if (distance(ball.x, ball.y, player.x, player.y) < PLAYER_RADIUS + BALL_RADIUS + 6) {
    ball.owner = player;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    return true;
  }
  return false;
}
