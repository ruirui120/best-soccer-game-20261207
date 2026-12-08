import { CANVAS, PITCH, TEAMS, clamp, formatClock, lerp } from './config.js';

function roundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function setText(context, size, weight = 600, color = '#ffffff', align = 'left') {
  context.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  context.fillStyle = color;
  context.textAlign = align;
  context.textBaseline = 'middle';
}

function drawBackdrop(context, state, now) {
  const gradient = context.createLinearGradient(0, 0, 0, CANVAS.height);
  gradient.addColorStop(0, '#07131d');
  gradient.addColorStop(0.56, '#0b202d');
  gradient.addColorStop(1, '#061018');
  context.fillStyle = gradient;
  context.fillRect(0, 0, CANVAS.width, CANVAS.height);

  context.save();
  context.globalAlpha = 0.2;
  const glow = context.createRadialGradient(640, 340, 120, 640, 340, 680);
  glow.addColorStop(0, state.goalTeam === 'blue' ? '#2db7ed' : '#e64b62');
  glow.addColorStop(1, 'transparent');
  context.fillStyle = glow;
  context.fillRect(0, 0, CANVAS.width, CANVAS.height);
  context.restore();

  drawStadiumBands(context);
  drawCrowd(context, state, now);
}

function drawStadiumBands(context) {
  context.fillStyle = '#0d2632';
  context.fillRect(0, 76, CANVAS.width, 30);
  context.fillRect(0, 664, CANVAS.width, 30);
  context.strokeStyle = 'rgba(141, 220, 226, 0.14)';
  context.lineWidth = 1;
  for (let x = 24; x < CANVAS.width; x += 64) {
    context.beginPath();
    context.moveTo(x, 78);
    context.lineTo(x + 25, 104);
    context.moveTo(x, 692);
    context.lineTo(x + 25, 666);
    context.stroke();
  }
}

function drawCrowd(context, state, now) {
  const wave = state.crowdEnergy * 2.5 + Math.sin(now * 5) * state.crowdEnergy * 0.9;
  for (let index = 0; index < 42; index += 1) {
    const x = 24 + index * 30;
    const wobble = Math.sin(index * 3.17 + now * (2.5 + state.crowdEnergy * 2)) * (2 + wave);
    const topY = 91 + wobble;
    const bottomY = 679 - wobble;
    const blueSide = index % 3 !== 0;
    context.fillStyle = blueSide ? 'rgba(65, 175, 224, 0.68)' : 'rgba(244, 92, 104, 0.68)';
    context.beginPath();
    context.arc(x, topY, 3.5, 0, Math.PI * 2);
    context.arc(x + 8, topY + 3, 2.5, 0, Math.PI * 2);
    context.arc(x, bottomY, 3.5, 0, Math.PI * 2);
    context.arc(x + 8, bottomY - 3, 2.5, 0, Math.PI * 2);
    context.fill();
  }
  if (state.crowdPulse > 0) {
    context.save();
    context.globalAlpha = state.crowdPulse * 0.18;
    context.fillStyle = state.goalTeam === 'red' ? TEAMS.red.color : TEAMS.blue.color;
    context.fillRect(0, 76, CANVAS.width, 30);
    context.fillRect(0, 664, CANVAS.width, 30);
    context.restore();
  }
}

function drawGoal(context, side) {
  const leftSide = side === 'left';
  const x = leftSide ? PITCH.left : PITCH.right;
  const direction = leftSide ? -1 : 1;
  const depth = PITCH.goalDepth;
  context.save();
  context.fillStyle = 'rgba(5, 14, 22, 0.72)';
  context.strokeStyle = 'rgba(225, 250, 255, 0.78)';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(x, PITCH.goalTop);
  context.lineTo(x + direction * depth, PITCH.goalTop + 18);
  context.lineTo(x + direction * depth, PITCH.goalBottom - 18);
  context.lineTo(x, PITCH.goalBottom);
  context.closePath();
  context.fill();
  context.stroke();
  context.lineWidth = 1;
  context.strokeStyle = 'rgba(207, 247, 255, 0.33)';
  for (let index = 1; index < 7; index += 1) {
    const netX = x + direction * (depth * index / 7);
    context.beginPath();
    context.moveTo(netX, PITCH.goalTop + 18 + index * 1.2);
    context.lineTo(netX, PITCH.goalBottom - 18 - index * 1.2);
    context.stroke();
  }
  for (let index = 0; index < 5; index += 1) {
    const netY = lerp(PITCH.goalTop + 18, PITCH.goalBottom - 18, index / 4);
    context.beginPath();
    context.moveTo(x, netY);
    context.lineTo(x + direction * depth, netY);
    context.stroke();
  }
  context.restore();
}

function drawPitch(context) {
  context.save();
  context.shadowColor = 'rgba(0, 0, 0, 0.46)';
  context.shadowBlur = 24;
  context.shadowOffsetY = 12;
  roundedRect(context, PITCH.left - 2, PITCH.top - 2, PITCH.right - PITCH.left + 4, PITCH.bottom - PITCH.top + 4, 22);
  context.fillStyle = '#0a3329';
  context.fill();
  context.restore();

  context.save();
  roundedRect(context, PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top, 18);
  context.clip();
  const field = context.createLinearGradient(PITCH.left, 0, PITCH.right, 0);
  field.addColorStop(0, '#177c57');
  field.addColorStop(0.5, '#209666');
  field.addColorStop(1, '#177c57');
  context.fillStyle = field;
  context.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  for (let index = 0; index < 12; index += 1) {
    context.fillStyle = index % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.025)';
    context.fillRect(PITCH.left + index * 92, PITCH.top, 92, PITCH.bottom - PITCH.top);
  }
  context.restore();

  context.save();
  context.strokeStyle = 'rgba(231, 255, 241, 0.86)';
  context.lineWidth = 2;
  roundedRect(context, PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top, 18);
  context.stroke();
  context.beginPath();
  context.moveTo(PITCH.centerX, PITCH.top);
  context.lineTo(PITCH.centerX, PITCH.bottom);
  context.stroke();
  context.beginPath();
  context.arc(PITCH.centerX, PITCH.centerY, PITCH.centerCircle, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = '#e7fff1';
  context.beginPath();
  context.arc(PITCH.centerX, PITCH.centerY, 4, 0, Math.PI * 2);
  context.fill();

  const boxes = [
    { x: PITCH.left, width: PITCH.penaltyDepth, side: 'left' },
    { x: PITCH.right - PITCH.penaltyDepth, width: PITCH.penaltyDepth, side: 'right' },
  ];
  for (const box of boxes) {
    context.strokeRect(box.x, PITCH.centerY - PITCH.penaltyHalf, box.width, PITCH.penaltyHalf * 2);
    const sixX = box.side === 'left' ? PITCH.left : PITCH.right - PITCH.sixDepth;
    context.strokeRect(sixX, PITCH.centerY - PITCH.sixHalf, PITCH.sixDepth, PITCH.sixHalf * 2);
    const spotX = box.side === 'left' ? PITCH.left + 116 : PITCH.right - 116;
    context.fillRect(spotX - 3, PITCH.centerY - 3, 6, 6);
  }
  context.beginPath();
  context.arc(PITCH.left + 116, PITCH.centerY, 58, -0.95, 0.95);
  context.stroke();
  context.beginPath();
  context.arc(PITCH.right - 116, PITCH.centerY, 58, Math.PI - 0.95, Math.PI + 0.95);
  context.stroke();
  context.strokeStyle = 'rgba(231, 255, 241, 0.5)';
  for (const x of [PITCH.left, PITCH.right]) {
    for (const y of [PITCH.top, PITCH.bottom]) {
      context.beginPath();
      context.arc(x, y, 10, x === PITCH.left ? 0 : Math.PI / 2, x === PITCH.left ? Math.PI / 2 : Math.PI);
      context.stroke();
    }
  }
  context.restore();
}

function drawScoreboard(context, state) {
  context.save();
  context.fillStyle = 'rgba(4, 12, 19, 0.86)';
  context.fillRect(0, 0, CANVAS.width, 72);
  context.fillStyle = TEAMS.blue.color;
  context.fillRect(0, 0, 9, 72);
  context.fillStyle = TEAMS.red.color;
  context.fillRect(CANVAS.width - 9, 0, 9, 72);
  drawTeamCard(context, 32, 36, TEAMS.blue, 'FROST CITY', 'BLUE');
  drawTeamCard(context, 1248, 36, TEAMS.red, 'EMBER ATHLETIC', 'RED');
  setText(context, 11, 700, '#81aab5', 'center');
  context.fillText('NORTHSTAR LEAGUE  /  MATCH 01', 640, 14);
  setText(context, 31, 800, '#ffffff', 'center');
  context.fillText(`${state.scoreBlue}  —  ${state.scoreRed}`, 640, 39);
  roundedRect(context, 592, 53, 96, 25, 8);
  context.fillStyle = state.phase === 'fulltime' ? '#33404a' : state.phase === 'goal' ? '#f4b942' : '#123d48';
  context.fill();
  setText(context, 13, 800, state.phase === 'goal' ? '#1c1a12' : '#ddffff', 'center');
  context.fillText(state.phase === 'fulltime' ? 'FULL TIME' : formatClock(state.time), 640, 65);
  context.restore();
}

function drawTeamCard(context, x, y, team, name, side) {
  const align = side === 'BLUE' ? 'left' : 'right';
  setText(context, 14, 800, team.bright, align);
  context.fillText(name, x, y + 2);
  setText(context, 9, 700, 'rgba(221, 255, 255, 0.5)', align);
  context.fillText(`${side}  /  5 PLAYERS`, x, y + 20);
  context.fillStyle = team.color;
  context.beginPath();
  context.arc(side === 'BLUE' ? x - 16 : x + 16, y + 1, 5, 0, Math.PI * 2);
  context.fill();
}

function drawPlayer(context, player, selected, now) {
  const team = TEAMS[player.team];
  context.save();
  context.translate(player.x, player.y);
  const bob = Math.sin(now * 5 + player.number) * 1.2;
  if (selected) {
    context.strokeStyle = player.stamina < 0.2 ? '#ffcc5b' : '#e8ffff';
    context.lineWidth = 2.5;
    context.globalAlpha = 0.85;
    context.beginPath();
    context.arc(0, 0, 25 + Math.sin(now * 6) * 2, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
    setText(context, 10, 800, '#ffffff', 'center');
    context.fillText(player.name.toUpperCase(), 0, -34);
  }
  context.fillStyle = 'rgba(2, 12, 19, 0.34)';
  context.beginPath();
  context.ellipse(0, 11, 20, 8, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = team.dark;
  context.beginPath();
  context.arc(0, bob, 17, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = team.color;
  context.beginPath();
  context.arc(0, bob, 13, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = team.bright;
  context.beginPath();
  context.arc(-4, -5 + bob, 5, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = team.dark;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-8, 10 + bob);
  context.lineTo(8, 10 + bob);
  context.stroke();
  setText(context, 10, 900, '#062033', 'center');
  context.fillText(player.number, 0, 2 + bob);
  const facingX = Math.cos(player.facing);
  const facingY = Math.sin(player.facing);
  context.fillStyle = team.bright;
  context.beginPath();
  context.moveTo(facingX * 22, facingY * 22 + bob);
  context.lineTo(facingX * 15 - facingY * 4, facingY * 15 + facingX * 4 + bob);
  context.lineTo(facingX * 15 + facingY * 4, facingY * 15 - facingX * 4 + bob);
  context.closePath();
  context.fill();
  context.restore();
}

function drawPlayers(context, state, now) {
  [...state.players].sort((a, b) => a.y - b.y).forEach((player) => {
    drawPlayer(context, player, player.id === state.controlledId, now);
  });
}

function drawBall(context, state, now) {
  const ball = state.ball;
  context.save();
  for (let index = ball.trail.length - 1; index >= 0; index -= 1) {
    const trail = ball.trail[index];
    const alpha = ((ball.trail.length - index) / ball.trail.length) * 0.12;
    context.fillStyle = ball.mode === 'shot' ? `rgba(255, 217, 112, ${alpha})` : `rgba(239, 255, 255, ${alpha})`;
    context.beginPath();
    context.arc(trail.x, trail.y - trail.z, Math.max(2, 7 - index * 0.65), 0, Math.PI * 2);
    context.fill();
  }
  const shadowScale = clamp(1 - ball.z / 190, 0.36, 1);
  context.fillStyle = `rgba(3, 14, 20, ${0.38 * shadowScale})`;
  context.beginPath();
  context.ellipse(ball.x, ball.y + 7, 12 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
  context.fill();
  const y = ball.y - ball.z;
  const radius = 7 + clamp(ball.z / 120, 0, 1.8);
  if (ball.mode === 'shot') {
    context.strokeStyle = `rgba(255, 205, 87, ${0.42 + Math.sin(now * 12) * 0.15})`;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(ball.x, y, radius + 7, 0, Math.PI * 2);
    context.stroke();
  }
  const ballGradient = context.createRadialGradient(ball.x - 2, y - 3, 1, ball.x, y, radius);
  ballGradient.addColorStop(0, '#ffffff');
  ballGradient.addColorStop(0.65, '#e8f4ee');
  ballGradient.addColorStop(1, '#9bb5b6');
  context.fillStyle = ballGradient;
  context.beginPath();
  context.arc(ball.x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#17363b';
  context.lineWidth = 1.2;
  context.beginPath();
  context.arc(ball.x, y, radius * 0.45, 0, Math.PI * 2);
  context.moveTo(ball.x - radius * 0.8, y + radius * 0.2);
  context.lineTo(ball.x + radius * 0.7, y - radius * 0.25);
  context.moveTo(ball.x - radius * 0.3, y - radius * 0.8);
  context.lineTo(ball.x + radius * 0.15, y + radius * 0.8);
  context.stroke();
  context.restore();
}

function drawBottomHud(context, state) {
  context.save();
  const hudY = 680;
  roundedRect(context, 28, hudY - 22, 442, 31, 9);
  context.fillStyle = 'rgba(4, 15, 22, 0.8)';
  context.fill();
  setText(context, 11, 700, '#c9e8ed', 'left');
  context.fillText('MOVE  WASD / ARROWS', 43, hudY - 7);
  setText(context, 11, 700, '#86c8d5', 'left');
  context.fillText('PASS  SPACE', 185, hudY - 7);
  context.fillText('SHOOT  J', 281, hudY - 7);
  context.fillText('PRESS  Q', 365, hudY - 7);

  roundedRect(context, 1015, hudY - 22, 237, 31, 9);
  context.fillStyle = 'rgba(4, 15, 22, 0.82)';
  context.fill();
  setText(context, 10, 800, '#81acb8', 'left');
  context.fillText('NOVA  /  STAMINA', 1030, hudY - 8);
  context.fillStyle = 'rgba(255,255,255,0.14)';
  roundedRect(context, 1144, hudY - 14, 92, 8, 4);
  context.fill();
  const selected = state.players.find((player) => player.id === state.controlledId);
  roundedRect(context, 1144, hudY - 14, 92 * (selected?.stamina ?? 0), 8, 4);
  context.fillStyle = selected?.stamina < 0.2 ? '#ffcc5b' : '#5be0b5';
  context.fill();
  if (state.pressing) {
    setText(context, 10, 900, '#ffcc5b', 'right');
    context.fillText('PRESSING', 1000, hudY - 8);
  }
  context.restore();
}

function drawActionRibbon(context, state) {
  if (!state.lastAction) return;
  context.save();
  roundedRect(context, 515, 90, 250, 24, 8);
  context.fillStyle = state.phase === 'goal' ? 'rgba(250, 191, 66, 0.9)' : 'rgba(4, 19, 27, 0.73)';
  context.fill();
  setText(context, 10, 900, state.phase === 'goal' ? '#2a1d09' : '#c7f6f4', 'center');
  context.fillText(state.lastAction, 640, 102);
  context.restore();
}

function drawGoalOverlay(context, state, now) {
  const pulse = 0.16 + Math.sin(now * 7) * 0.035;
  context.save();
  context.fillStyle = state.goalTeam === 'red' ? `rgba(126, 23, 49, ${pulse})` : `rgba(17, 117, 164, ${pulse})`;
  context.fillRect(0, 72, CANVAS.width, CANVAS.height - 72);
  roundedRect(context, 286, 215, 708, 183, 20);
  context.fillStyle = 'rgba(5, 17, 25, 0.88)';
  context.fill();
  context.strokeStyle = state.goalTeam === 'red' ? TEAMS.red.color : TEAMS.blue.color;
  context.lineWidth = 2;
  context.stroke();
  setText(context, 19, 900, '#f7cc63', 'center');
  context.fillText(`GOAL  //  ${state.goalNumber.toString().padStart(2, '0')}`, 640, 246);
  setText(context, 58, 900, '#ffffff', 'center');
  context.fillText('GOAL!', 640, 301 + Math.sin(now * 8) * 2);
  setText(context, 16, 800, state.goalTeam === 'red' ? TEAMS.red.bright : TEAMS.blue.bright, 'center');
  context.fillText(`${state.goalScorer.toUpperCase()}  •  ${state.goalTeam === 'red' ? 'EMBER ATHLETIC' : 'FROST CITY'}`, 640, 347);
  setText(context, 12, 700, '#a5c8ce', 'center');
  context.fillText('THE CROWD IS UP — PLAY RESUMES AFTER THE RESTART', 640, 377);
  context.restore();
}

function drawFulltimeOverlay(context, state) {
  context.save();
  context.fillStyle = 'rgba(3, 10, 16, 0.62)';
  context.fillRect(0, 72, CANVAS.width, CANVAS.height - 72);
  roundedRect(context, 318, 188, 644, 330, 24);
  context.fillStyle = 'rgba(7, 23, 32, 0.96)';
  context.fill();
  context.strokeStyle = '#7ad1d2';
  context.lineWidth = 2;
  context.stroke();
  setText(context, 15, 800, '#7bd5d6', 'center');
  context.fillText('NORTHSTAR LEAGUE  /  FINAL WHISTLE', 640, 224);
  setText(context, 48, 900, '#ffffff', 'center');
  context.fillText('FULL TIME', 640, 280);
  setText(context, 29, 800, TEAMS.blue.bright, 'center');
  context.fillText(`${state.scoreBlue}  —  ${state.scoreRed}`, 640, 338);
  setText(context, 14, 800, '#c9e9ea', 'center');
  context.fillText('FROST CITY                         EMBER ATHLETIC', 640, 377);
  context.fillStyle = '#38baf4';
  context.fillRect(454, 398, 120, 4);
  context.fillStyle = '#ff5c67';
  context.fillRect(706, 398, 120, 4);
  setText(context, 12, 700, '#91b5bd', 'center');
  context.fillText('3 MINUTES  •  2 GOALS IN THE SECOND HALF', 640, 431);
  roundedRect(context, 474, 462, 332, 32, 10);
  context.fillStyle = '#c9f7ed';
  context.fill();
  setText(context, 12, 900, '#10242a', 'center');
  context.fillText('PRESS  R  /  ENTER  /  CLICK  TO RESTART', 640, 478);
  context.restore();
}

function drawKickoffHint(context, state) {
  if (state.phase !== 'play' || state.time > 8 || state.shotName !== 'kickoff') return;
  context.save();
  roundedRect(context, 456, 596, 368, 39, 12);
  context.fillStyle = 'rgba(4, 19, 27, 0.84)';
  context.fill();
  setText(context, 12, 800, '#d6f7f0', 'center');
  context.fillText('BUILD THE MOVE  •  PASS, PRESS, SHOOT', 640, 616);
  context.restore();
}

export function renderGame(context, state, now) {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, CANVAS.width, CANVAS.height);
  drawBackdrop(context, state, now);
  drawGoal(context, 'left');
  drawGoal(context, 'right');
  drawPitch(context);
  drawScoreboard(context, state);
  drawPlayers(context, state, now);
  drawBall(context, state, now);
  drawActionRibbon(context, state);
  drawBottomHud(context, state);
  drawKickoffHint(context, state);
  if (state.phase === 'goal') drawGoalOverlay(context, state, now);
  if (state.phase === 'fulltime') drawFulltimeOverlay(context, state);
}
