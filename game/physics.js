import {
  MATCH_LENGTH,
  PITCH,
  clamp,
  createSeededRandom,
  distance,
  normalize,
  pointInGoalMouth,
} from './config.js';

const GRAVITY = 620;
const PLAYER_RADIUS = 17;
const BALL_RADIUS = 8;

const BLUE_FORMATION = [
  { id: 'b1', name: 'Lumen', role: 'keeper', number: 1, x: 125, y: 383 },
  { id: 'b2', name: 'Mica', role: 'anchor', number: 4, x: 350, y: 286 },
  { id: 'b3', name: 'Nova', role: 'captain', number: 10, x: 506, y: 383 },
  { id: 'b4', name: 'Kite', role: 'wing', number: 7, x: 435, y: 540 },
  { id: 'b5', name: 'Sol', role: 'runner', number: 9, x: 720, y: 350 },
];

const RED_FORMATION = [
  { id: 'r1', name: 'Cinder', role: 'keeper', number: 1, x: 1155, y: 383 },
  { id: 'r2', name: 'Brass', role: 'anchor', number: 5, x: 930, y: 286 },
  { id: 'r3', name: 'Vex', role: 'press', number: 8, x: 800, y: 383 },
  { id: 'r4', name: 'Rook', role: 'wing', number: 6, x: 850, y: 540 },
  { id: 'r5', name: 'Ash', role: 'runner', number: 11, x: 1010, y: 500 },
];

function makePlayer(template, team) {
  return {
    ...template,
    team,
    homeX: template.x,
    homeY: template.y,
    x: template.x,
    y: template.y,
    stamina: 1,
    stun: 0,
    kickCooldown: 0,
    facing: team === 'blue' ? 0 : Math.PI,
    pulse: 0,
  };
}

function resetPlayers(state) {
  for (const player of state.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.stun = 0;
    player.kickCooldown = 0;
    player.facing = player.team === 'blue' ? 0 : Math.PI;
  }
}

function getPlayer(state, id) {
  return state.players.find((player) => player.id === id) ?? null;
}

function setPossession(state, player) {
  state.ball.ownerId = player.id;
  state.ball.targetId = null;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.z = 0;
  state.ball.age = 0;
  state.possession = player.team;
  state.lastTouch = player.name;
  if (player.team === 'blue') state.controlledId = player.id;
}

export function createMatchState(seed = 0x377c7e4e) {
  const random = createSeededRandom(seed);
  const players = [
    ...BLUE_FORMATION.map((template) => makePlayer(template, 'blue')),
    ...RED_FORMATION.map((template) => makePlayer(template, 'red')),
  ];
  const state = {
    seed,
    random,
    time: 0,
    phase: 'play',
    scoreBlue: 0,
    scoreRed: 0,
    players,
    controlledId: 'b3',
    ball: {
      x: PITCH.centerX,
      y: PITCH.centerY,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      ownerId: 'b3',
      targetId: null,
      age: 0,
      mode: 'possessed',
      trail: [],
    },
    possession: 'blue',
    lastTouch: 'Nova',
    goalTimer: 0,
    goalTeam: null,
    goalScorer: '',
    goalNumber: 0,
    crowdEnergy: 0.2,
    crowdPulse: 0,
    cameraShake: 0,
    pressing: false,
    pressingTimer: 0,
    aiThinkTimer: 0.45,
    lastAction: 'KICKOFF READY',
    demo: false,
    shotName: '',
    visualTime: 0,
  };
  resetKickoff(state);
  return state;
}

export function resetKickoff(state) {
  resetPlayers(state);
  state.phase = 'play';
  state.goalTimer = 0;
  state.goalTeam = null;
  state.goalScorer = '';
  state.controlledId = 'b3';
  state.ball.x = PITCH.centerX;
  state.ball.y = PITCH.centerY;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.ownerId = 'b3';
  state.ball.targetId = null;
  state.ball.mode = 'possessed';
  state.ball.age = 0;
  state.ball.trail = [];
  state.possession = 'blue';
  state.lastTouch = 'Nova';
  state.lastAction = 'KICKOFF READY';
}

export function getControlledPlayer(state) {
  return getPlayer(state, state.controlledId) ?? getPlayer(state, 'b3');
}

export function moveControlledPlayer(state, direction, dt, sprint = false) {
  const player = getControlledPlayer(state);
  if (!player || player.stun > 0) return;
  movePlayer(player, direction.x, direction.y, dt, sprint, state);
}

export function movePlayer(player, dx, dy, dt, sprint, state) {
  if (player.stun > 0) {
    player.stun -= dt;
    player.stamina = clamp(player.stamina + dt * 0.06, 0, 1);
    return;
  }
  const direction = normalize(dx, dy);
  const hasDirection = Math.hypot(direction.x, direction.y) > 0.01;
  const canSprint = sprint && player.stamina > 0.05 && hasDirection;
  const speed = (canSprint ? 264 : 184) * (0.72 + player.stamina * 0.28);
  player.x = clamp(player.x + direction.x * speed * dt, PITCH.left + 18, PITCH.right - 18);
  player.y = clamp(player.y + direction.y * speed * dt, PITCH.top + 18, PITCH.bottom - 18);
  if (hasDirection) player.facing = Math.atan2(direction.y, direction.x);
  player.stamina = clamp(player.stamina + (canSprint ? -dt * 0.17 : dt * 0.055), 0.03, 1);
  player.pulse += dt * (canSprint ? 10 : 5);
  if (state.ball.ownerId === player.id) {
    state.ball.x = player.x + Math.cos(player.facing) * 17;
    state.ball.y = player.y + Math.sin(player.facing) * 17;
  }
}

function choosePassTarget(state, owner, targetPoint = null) {
  const teammates = state.players.filter((player) => player.team === owner.team && player.id !== owner.id);
  if (!teammates.length) return null;
  if (targetPoint) {
    return teammates.reduce((best, player) => {
      const currentScore = distance(player.x, player.y, targetPoint.x, targetPoint.y);
      const bestScore = distance(best.x, best.y, targetPoint.x, targetPoint.y);
      return currentScore < bestScore ? player : best;
    }, teammates[0]);
  }
  return teammates.reduce((best, player) => {
    const openness = player.team === 'blue' ? player.x * 0.5 : (PITCH.right - player.x) * 0.5;
    const score = openness + state.random() * 80 - distance(owner.x, owner.y, player.x, player.y) * 0.25;
    const bestScore = openness + state.random() * 20 - distance(owner.x, owner.y, best.x, best.y) * 0.25;
    return score > bestScore ? player : best;
  }, teammates[0]);
}

export function kickBall(state, kind = 'pass', targetPoint = null) {
  const owner = getPlayer(state, state.ball.ownerId);
  if (!owner || owner.kickCooldown > 0 || state.phase !== 'play') return false;
  const goalTarget = owner.team === 'blue'
    ? { x: PITCH.right + 40, y: targetPoint?.y ?? PITCH.centerY }
    : { x: PITCH.left - 40, y: targetPoint?.y ?? PITCH.centerY };
  const target = kind === 'pass' ? choosePassTarget(state, owner, targetPoint) : null;
  const destination = targetPoint ?? (target ? { x: target.x, y: target.y } : goalTarget);
  const direction = normalize(destination.x - owner.x, destination.y - owner.y);
  const shot = kind === 'shot';
  const speed = shot ? 660 : 410;
  state.ball.ownerId = null;
  state.ball.targetId = target?.id ?? null;
  state.ball.x = owner.x + direction.x * 20;
  state.ball.y = owner.y + direction.y * 20;
  state.ball.z = 4;
  state.ball.vx = direction.x * speed;
  state.ball.vy = direction.y * speed;
  state.ball.vz = shot ? 290 : 62;
  state.ball.age = 0;
  state.ball.mode = shot ? 'shot' : 'pass';
  state.ball.trail = [];
  owner.kickCooldown = shot ? 0.65 : 0.35;
  owner.facing = Math.atan2(direction.y, direction.x);
  state.lastAction = shot ? 'RISING SHOT' : 'PASS IN MOTION';
  if (target?.team === 'blue') state.controlledId = target.id;
  state.possession = owner.team;
  return true;
}

export function attemptPress(state) {
  const player = getControlledPlayer(state);
  if (!player || player.stamina < 0.09 || state.phase !== 'play') return false;
  player.stamina = clamp(player.stamina - 0.09, 0, 1);
  state.pressing = true;
  state.pressingTimer = 0.42;
  const owner = getPlayer(state, state.ball.ownerId);
  const target = owner?.team === 'red' ? owner : state.players
    .filter((candidate) => candidate.team === 'red')
    .sort((a, b) => distance(player.x, player.y, a.x, a.y) - distance(player.x, player.y, b.x, b.y))[0];
  if (!target || distance(player.x, player.y, target.x, target.y) > 88) {
    state.lastAction = 'PRESSING RUN';
    return false;
  }
  target.stun = 0.34;
  if (state.ball.ownerId === target.id) {
    state.ball.ownerId = null;
    state.ball.targetId = null;
    state.ball.x = target.x;
    state.ball.y = target.y;
    state.ball.z = 5;
    state.ball.vx = player.x < target.x ? -150 : 150;
    state.ball.vy = (player.y - target.y) * 1.8;
    state.ball.vz = 42;
    state.ball.age = 0;
    state.ball.mode = 'tackle';
    state.possession = 'blue';
    state.lastAction = 'CLEAN PRESS — BALL WON';
    return true;
  }
  state.lastAction = 'PRESSING RUN';
  return false;
}

function tryClaimBall(state) {
  if (state.ball.ownerId || state.ball.z > 30 || state.ball.age < 0.16) return;
  const candidates = state.players
    .filter((player) => player.stun <= 0)
    .map((player) => ({ player, gap: distance(player.x, player.y, state.ball.x, state.ball.y) }))
    .filter(({ gap }) => gap < PLAYER_RADIUS + BALL_RADIUS + 9)
    .sort((a, b) => a.gap - b.gap);
  if (candidates[0]) setPossession(state, candidates[0].player);
}

export function updateBallPhysics(state, dt) {
  for (const player of state.players) {
    player.kickCooldown = Math.max(0, player.kickCooldown - dt);
    player.stamina = clamp(player.stamina + dt * 0.035, 0.03, 1);
  }
  state.pressingTimer = Math.max(0, state.pressingTimer - dt);
  state.pressing = state.pressingTimer > 0;

  const ball = state.ball;
  if (ball.ownerId) {
    const owner = getPlayer(state, ball.ownerId);
    if (owner) {
      ball.x = owner.x + Math.cos(owner.facing) * 17;
      ball.y = owner.y + Math.sin(owner.facing) * 17;
      ball.z = 0;
      ball.trail = [];
      return null;
    }
    ball.ownerId = null;
  }

  ball.age += dt;
  ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 7) ball.trail.pop();
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= GRAVITY * dt;
  const friction = Math.pow(ball.mode === 'shot' ? 0.992 : 0.975, dt * 60);
  ball.vx *= friction;
  ball.vy *= friction;
  if (ball.z <= 0) {
    ball.z = 0;
    if (Math.abs(ball.vz) > 45) ball.vz *= -0.34;
    else ball.vz = 0;
  }

  const inMouth = pointInGoalMouth(ball.y);
  if (inMouth && ball.x > PITCH.right + PITCH.goalDepth && ball.z < 82) return scoreGoal(state, 'blue');
  if (inMouth && ball.x < PITCH.left - PITCH.goalDepth && ball.z < 82) return scoreGoal(state, 'red');

  if (ball.y < PITCH.top + 6 || ball.y > PITCH.bottom - 6) {
    ball.y = clamp(ball.y, PITCH.top + 6, PITCH.bottom - 6);
    ball.vy *= -0.65;
  }
  if (ball.x < PITCH.left - 8 && !inMouth) {
    ball.x = PITCH.left - 8;
    ball.vx = Math.abs(ball.vx) * 0.65;
  }
  if (ball.x > PITCH.right + 8 && !inMouth) {
    ball.x = PITCH.right + 8;
    ball.vx = -Math.abs(ball.vx) * 0.65;
  }
  tryClaimBall(state);
  return null;
}

function scoreGoal(state, team) {
  if (team === 'blue') state.scoreBlue += 1;
  else state.scoreRed += 1;
  state.phase = 'goal';
  state.goalTeam = team;
  state.goalNumber += 1;
  state.goalTimer = 4.2;
  state.crowdEnergy = 1;
  state.crowdPulse = 1;
  state.cameraShake = 1;
  state.ball.ownerId = null;
  state.ball.targetId = null;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.z = 16;
  state.goalScorer = team === 'blue' ? 'Nova' : 'Ash';
  state.lastAction = team === 'blue' ? 'GOAL — FROST CITY' : 'GOAL — EMBER ATHLETIC';
  return `${team}-goal`;
}

export function updateGoalCelebration(state, dt) {
  state.goalTimer = Math.max(0, state.goalTimer - dt);
  state.crowdPulse = Math.max(0, state.crowdPulse - dt * 0.22);
  state.crowdEnergy = clamp(state.crowdEnergy - dt * 0.12, 0.25, 1);
  state.cameraShake = Math.max(0, state.cameraShake - dt * 0.8);
  if (state.goalTimer === 0) {
    if (state.scoreBlue >= 3 || state.scoreRed >= 3 || state.time >= MATCH_LENGTH) {
      state.phase = 'fulltime';
      state.lastAction = 'FINAL WHISTLE';
    } else {
      resetKickoff(state);
      state.time += 0;
    }
  }
}

export function finishMatch(state) {
  state.phase = 'fulltime';
  state.ball.ownerId = null;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.x = PITCH.centerX;
  state.ball.y = PITCH.centerY;
  state.ball.z = 0;
  state.lastAction = 'FINAL WHISTLE';
  state.crowdEnergy = 0.82;
}

export function applyShotPreset(state, shotName) {
  state.demo = true;
  state.shotName = shotName;
  state.visualTime = 0;
  resetPlayers(state);
  state.ball.ownerId = null;
  state.ball.targetId = null;
  state.ball.trail = [];
  state.crowdPulse = 0;
  state.crowdEnergy = 0.24;
  state.cameraShake = 0;
  if (shotName === 'kickoff') {
    state.time = 0;
    state.scoreBlue = 0;
    state.scoreRed = 0;
    resetKickoff(state);
    state.lastAction = 'KICKOFF READY';
    return;
  }
  if (shotName === 'play') {
    state.time = 67;
    state.scoreBlue = 1;
    state.scoreRed = 1;
    state.phase = 'play';
    state.controlledId = 'b3';
    state.lastAction = 'ONE-TOUCH BUILDUP';
    state.players.find((player) => player.id === 'b3').x = 595;
    state.players.find((player) => player.id === 'b3').y = 382;
    state.players.find((player) => player.id === 'b5').x = 774;
    state.players.find((player) => player.id === 'b5').y = 333;
    state.players.find((player) => player.id === 'r3').x = 744;
    state.players.find((player) => player.id === 'r3').y = 383;
    state.ball.x = 675;
    state.ball.y = 368;
    state.ball.z = 16;
    state.ball.vx = 350;
    state.ball.vy = -32;
    state.ball.vz = 110;
    state.ball.mode = 'pass';
    state.ball.age = 0.3;
    state.possession = 'blue';
    return;
  }
  if (shotName === 'goal') {
    state.time = 102;
    state.scoreBlue = 2;
    state.scoreRed = 1;
    state.phase = 'goal';
    state.goalTeam = 'blue';
    state.goalScorer = 'Nova';
    state.goalNumber = 3;
    state.goalTimer = 4.2;
    state.lastAction = 'GOAL — FROST CITY';
    state.crowdEnergy = 1;
    state.crowdPulse = 1;
    state.cameraShake = 0.6;
    state.ball.x = PITCH.right + 37;
    state.ball.y = 360;
    state.ball.z = 18;
    state.ball.mode = 'shot';
    state.players.find((player) => player.id === 'b3').x = 1080;
    state.players.find((player) => player.id === 'b3').y = 366;
    state.players.find((player) => player.id === 'b5').x = 1012;
    state.players.find((player) => player.id === 'b5').y = 470;
    state.players.find((player) => player.id === 'r1').x = 1156;
    state.players.find((player) => player.id === 'r1').y = 374;
    state.players.find((player) => player.id === 'r3').x = 1055;
    state.players.find((player) => player.id === 'r3').y = 294;
    return;
  }
  if (shotName === 'fulltime') {
    state.time = MATCH_LENGTH;
    state.scoreBlue = 3;
    state.scoreRed = 2;
    state.phase = 'fulltime';
    state.lastAction = 'FINAL WHISTLE';
    state.ball.x = PITCH.centerX;
    state.ball.y = PITCH.centerY;
    state.ball.z = 0;
    state.crowdEnergy = 0.8;
    state.players.find((player) => player.id === 'b3').x = 730;
    state.players.find((player) => player.id === 'b3').y = 365;
    state.players.find((player) => player.id === 'r3').x = 540;
    state.players.find((player) => player.id === 'r3').y = 404;
  }
}
