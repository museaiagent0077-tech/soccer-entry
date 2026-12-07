// Meridian Street Soccer — config.js
// One job: every tunable number for the pitch, the teams and the match.
// Nothing here touches the canvas or the network; the other modules read it.

export const PITCH = {
  left: 96,
  top: 128,
  right: 1184,
  bottom: 648,
  goalDepth: 34,
  goalHalfWidth: 62,
};

export const MATCH_SECONDS = 90; // a full match lasts 90 real seconds
export const TEAM_SIZE = 5; // 4 outfield players + 1 goalkeeper per side

export const HOME = {
  name: 'Meridian Blues',
  short: 'MER',
  shirt: '#2b6cff',
  shorts: '#123a8f',
  socks: '#ffffff',
  skin: ['#f2c89b', '#c98d5f', '#8a5a34', '#f6d7b0', '#a06a3f'],
};

export const AWAY = {
  name: 'Amber Rovers',
  short: 'AMB',
  shirt: '#ff9d1c',
  shorts: '#7a2d12',
  socks: '#1c1c1c',
  skin: ['#f2c89b', '#c98d5f', '#8a5a34', '#f6d7b0', '#a06a3f'],
};

// Kickoff spots for one side, given the side attacks to the right (attackRight=true)
// or to the left. Roles: GK, DF, MF, FW, FW.
export const FORMATION = [
  { role: 'GK', x: 0.05, y: 0.5 },
  { role: 'DF', x: 0.24, y: 0.3 },
  { role: 'DF', x: 0.24, y: 0.7 },
  { role: 'MF', x: 0.42, y: 0.5 },
  { role: 'FW', x: 0.48, y: 0.5 },
];

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 7;
export const WALK_SPEED = 235;
export const SPRINT_SPEED = 330;
export const SPRINT_DRAIN = 34; // stamina points per second while sprinting
export const STAMINA_REGEN = 16; // points per second while not sprinting
export const PASS_SPEED = 520;
export const SHOT_SPEED = 760;
export const BALL_FRICTION = 0.92; // per-second velocity retention on the ground
export const GOAL_CELEBRATION_SECONDS = 3.2;
