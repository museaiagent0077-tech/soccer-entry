// Meridian Street Soccer — render.js
// One job: draw everything — pitch, goals, crowd, players, ball, scoreboard,
// banners and screens — onto the canvas. It never changes game state.

import { AWAY, BALL_RADIUS, HOME, PITCH, PLAYER_RADIUS } from './config.js';

const STAND_TOP = 74;
const STAND_BOTTOM = 668;

function drawCrowdStand(ctx, y, height, excitement, time) {
  ctx.fillStyle = '#1d3a24';
  ctx.fillRect(40, y, 1200, height);
  // Rows of tiny supporters; their bounce grows with the crowd's excitement.
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 46; col++) {
      const x = 52 + col * 26;
      const baseY = y + 10 + row * 13;
      const phase = (col * 0.7 + row * 1.3 + time * (2 + excitement * 6)) % (Math.PI * 2);
      const bounce = excitement > 0.15 ? Math.abs(Math.sin(phase)) * 7 * excitement : 0;
      const palette = ['#ff5a5a', '#ffd23f', '#4fc3f7', '#ffffff', '#ff9d1c', '#c58cff'];
      ctx.fillStyle = palette[(col + row * 7) % palette.length];
      ctx.beginPath();
      ctx.arc(x, baseY - bounce, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawPitch(ctx, time) {
  // Surroundings: dark green apron, then the striped pitch.
  ctx.fillStyle = '#0e5c26';
  ctx.fillRect(0, 0, 1280, 720);
  const stripeW = (PITCH.right - PITCH.left) / 10;
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2fa055' : '#27914c';
    ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Halfway line and centre circle + spot.
  const midX = (PITCH.left + PITCH.right) / 2;
  const midY = (PITCH.top + PITCH.bottom) / 2;
  ctx.beginPath();
  ctx.moveTo(midX, PITCH.top);
  ctx.lineTo(midX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(midX, midY, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(midX, midY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and penalty spots, both ends.
  for (const side of [1, -1]) {
    const boxX = side === 1 ? PITCH.left : PITCH.right - 150;
    ctx.strokeRect(boxX, midY - 130, 150, 260);
    const sixX = side === 1 ? PITCH.left : PITCH.right - 64;
    ctx.strokeRect(sixX, midY - 78, 64, 156);
    ctx.beginPath();
    ctx.arc(side === 1 ? PITCH.left + 104 : PITCH.right - 104, midY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    const cx = side === 1 ? PITCH.left : PITCH.right;
    for (const cy of [PITCH.top, PITCH.bottom]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export function drawGoals(ctx) {
  const midY = (PITCH.top + PITCH.bottom) / 2;
  for (const side of [1, -1]) {
    const x = side === 1 ? PITCH.left - PITCH.goalDepth : PITCH.right;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, midY - PITCH.goalHalfWidth, PITCH.goalDepth, PITCH.goalHalfWidth * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, midY - PITCH.goalHalfWidth, PITCH.goalDepth, PITCH.goalHalfWidth * 2);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + (PITCH.goalDepth / 4) * i, midY - PITCH.goalHalfWidth);
      ctx.lineTo(x + (PITCH.goalDepth / 4) * i, midY + PITCH.goalHalfWidth);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x, midY - PITCH.goalHalfWidth + (PITCH.goalHalfWidth * 2 / 6) * i);
      ctx.lineTo(x + PITCH.goalDepth, midY - PITCH.goalHalfWidth + (PITCH.goalHalfWidth * 2 / 6) * i);
      ctx.stroke();
    }
    // Goal posts.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(side === 1 ? PITCH.left - 4 : PITCH.right - 2, midY - PITCH.goalHalfWidth - 4, 6, 8);
    ctx.fillRect(side === 1 ? PITCH.left - 4 : PITCH.right - 2, midY + PITCH.goalHalfWidth - 4, 6, 8);
  }
}

export function drawPlayers(ctx, players, controlled, time) {
  for (const p of players) {
    const team = p.team === 'home' ? HOME : AWAY;
    const isControlled = p === controlled;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled-player ring, pulsing gently so it reads at a glance.
    if (isControlled) {
      ctx.strokeStyle = '#ffe14d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_RADIUS + 5 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Kit: shirt circle, shorts arc, head, and a number.
    ctx.fillStyle = p.role === 'GK' ? '#e33fa1' : team.shirt;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.shorts;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 7, PLAYER_RADIUS * 0.62, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = team.skin[p.number % team.skin.length];
    ctx.beginPath();
    ctx.arc(p.x, p.y - 4, 5.5, 0, Math.PI * 2);
    ctx.fill();
    // Stamina bar above the controlled player.
    if (isControlled) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(p.x - 16, p.y - PLAYER_RADIUS - 13, 32, 5);
      ctx.fillStyle = p.stamina > 30 ? '#7CFC00' : '#ff5a3c';
      ctx.fillRect(p.x - 15, p.y - PLAYER_RADIUS - 12, 30 * (p.stamina / 100), 3);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y + 1);
  }
}

export function drawBall(ctx, ball) {
  const scale = 1 + ball.z / 260;
  const shadowR = BALL_RADIUS * (1 - Math.min(0.45, ball.z / 300));
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, shadowR, shadowR * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_RADIUS * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, by, 2.6 * scale, 0, Math.PI * 2);
  ctx.fill();
  // Speed streak when the ball flies.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 380) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ball.x - (ball.vx / speed) * 26, by - (ball.vy / speed) * 26);
    ctx.lineTo(ball.x - (ball.vx / speed) * 6, by - (ball.vy / speed) * 6);
    ctx.stroke();
  }
}

export function drawScoreboard(ctx, state) {
  ctx.fillStyle = 'rgba(8,20,12,0.92)';
  roundRect(ctx, 380, 8, 520, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${HOME.short}  ${state.score.home}  :  ${state.score.away}  ${AWAY.short}`, 640, 26);
  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = '#ffe14d';
  const minute = Math.floor(state.elapsed);
  const second = Math.floor((state.elapsed - minute) * 60);
  const clock = `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
  ctx.fillText(`${clock}  ·  ${state.phaseLabel}`, 640, 48);
  // Match title, top-left, and controls hint, top-right.
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('MERIDIAN STREET SOCCER', 24, 30);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#cfe8d4';
  ctx.fillText('WASD move · Shift sprint · X pass · Space shoot', 24, 52);
  ctx.textAlign = 'right';
  ctx.font = '15px sans-serif';
  ctx.fillText(state.phase === 'play' ? 'Click a button or press Enter to pause' : 'Press Enter or click to play', 1256, 30);
  ctx.fillText(`Shots ${state.stats.shots} · Passes ${state.stats.passes}`, 1256, 52);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBanner(ctx, text, subtext, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 250, 1280, 150);
  ctx.fillStyle = color || '#ffe14d';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, 300);
  if (subtext) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(subtext, 640, 356);
  }
}

export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(6,18,10,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MERIDIAN STREET SOCCER', 640, 190);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = '#ffe14d';
  ctx.fillText('Meridian Blues  vs  Amber Rovers  ·  5-a-side  ·  90-second match', 640, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px sans-serif';
  ctx.fillText('You are the Blues player with the yellow ring. Chase the ball, pass with X,', 640, 300);
  ctx.fillText('shoot with Space, sprint with Shift — but sprinting drains your stamina.', 640, 328);
  ctx.fillText('First to the most goals when the clock hits 90:00 wins. Good luck!', 640, 356);
  drawButton(ctx, 540, 410, 200, 56, 'KICK OFF', '#ffe14d', '#1a1a1a');
}

export function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(6,18,10,0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  const winner =
    state.score.home > state.score.away
      ? 'MERIDIAN BLUES WIN!'
      : state.score.away > state.score.home
        ? 'AMBER ROVERS WIN!'
        : 'IT IS A DRAW!';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 56px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FULL TIME', 640, 200);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(`${HOME.short} ${state.score.home} — ${state.score.away} ${AWAY.short}`, 640, 270);
  ctx.font = '28px sans-serif';
  ctx.fillText(winner, 640, 330);
  ctx.font = '19px sans-serif';
  ctx.fillStyle = '#cfe8d4';
  ctx.fillText(`Shots ${state.stats.shots} · Passes ${state.stats.passes} · Goals ${state.score.home + state.score.away}`, 640, 378);
  drawButton(ctx, 540, 430, 200, 56, 'PLAY AGAIN', '#ffe14d', '#1a1a1a');
}

export function drawButton(ctx, x, y, w, h, label, bg, fg) {
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

export function drawCrowd(ctx, excitement, time) {
  drawCrowdStand(ctx, 60, 44, excitement, time);
  drawCrowdStand(ctx, STAND_BOTTOM, 44, excitement, time);
}
