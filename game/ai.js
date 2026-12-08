import { PITCH, clamp, distance, normalize } from './config.js';
import { getControlledPlayer, kickBall, movePlayer } from './physics.js';

function ownerOf(state) {
  return state.players.find((player) => player.id === state.ball.ownerId) ?? null;
}

function steerTo(player, targetX, targetY, dt, state, sprint = false) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const direction = normalize(dx, dy);
  if (Math.hypot(dx, dy) > 8) movePlayer(player, direction.x, direction.y, dt, sprint, state);
  else movePlayer(player, 0, 0, dt, false, state);
}

function supportTarget(state, player, ballOwner) {
  const pressure = ballOwner?.team === 'red' ? -44 : 18;
  const sideOffset = player.role === 'wing' ? (player.homeY < PITCH.centerY ? -50 : 50) : 0;
  const ballBiasX = clamp((state.ball.x - PITCH.centerX) * 0.14, -80, 80);
  const ballBiasY = clamp((state.ball.y - PITCH.centerY) * 0.12, -48, 48);
  return {
    x: clamp(player.homeX + ballBiasX + pressure, PITCH.left + 28, PITCH.right - 28),
    y: clamp(player.homeY + ballBiasY + sideOffset, PITCH.top + 28, PITCH.bottom - 28),
  };
}

function pressureTarget(state, player, ballOwner) {
  if (ballOwner?.team === 'blue') {
    const distanceToBall = distance(player.x, player.y, ballOwner.x, ballOwner.y);
    if (distanceToBall < 330 || player.role === 'press') {
      return { x: ballOwner.x, y: ballOwner.y };
    }
  }
  if (!ballOwner && distance(player.x, player.y, state.ball.x, state.ball.y) < 270) {
    return { x: state.ball.x, y: state.ball.y };
  }
  return {
    x: clamp(player.homeX + (state.ball.x - PITCH.centerX) * 0.11, PITCH.left + 28, PITCH.right - 28),
    y: clamp(player.homeY + (state.ball.y - PITCH.centerY) * 0.14, PITCH.top + 28, PITCH.bottom - 28),
  };
}

function thinkRedAttack(state, dt) {
  state.aiThinkTimer -= dt;
  if (state.aiThinkTimer > 0) return;
  state.aiThinkTimer = 0.42 + state.random() * 0.34;
  const owner = ownerOf(state);
  if (!owner || owner.team !== 'red' || owner.kickCooldown > 0) return;
  const closeToGoal = owner.x < 360 && Math.abs(owner.y - PITCH.centerY) < 180;
  if (closeToGoal) {
    kickBall(state, 'shot', { x: PITCH.left - 40, y: PITCH.centerY + (state.random() - 0.5) * 100 });
    state.lastAction = 'EMBER COUNTERATTACK';
    return;
  }
  if (state.random() > 0.52) {
    const teammate = state.players
      .filter((player) => player.team === 'red' && player.id !== owner.id)
      .sort((a, b) => distance(owner.x, owner.y, a.x, a.y) - distance(owner.x, owner.y, b.x, b.y))[0];
    if (teammate) kickBall(state, 'pass', { x: teammate.x, y: teammate.y });
  }
}

export function updateTeamAI(state, dt) {
  const ballOwner = ownerOf(state);
  const controlled = getControlledPlayer(state);
  for (const player of state.players) {
    if (player.id === controlled?.id) continue;
    if (player.id === ballOwner?.id && player.team === 'blue') continue;
    if (player.team === 'blue') {
      const target = supportTarget(state, player, ballOwner);
      steerTo(player, target.x, target.y, dt, state, false);
    } else {
      const target = pressureTarget(state, player, ballOwner);
      const sprint = ballOwner?.team === 'blue' && player.role === 'press';
      steerTo(player, target.x, target.y, dt, state, sprint);
    }
  }
  thinkRedAttack(state, dt);
}
