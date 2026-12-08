import { MATCH_LENGTH, PITCH } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { updateTeamAI } from './ai.js';
import {
  applyShotPreset,
  attemptPress,
  createMatchState,
  finishMatch,
  getControlledPlayer,
  kickBall,
  moveControlledPlayer,
  resetKickoff,
  updateBallPhysics,
  updateGoalCelebration,
} from './physics.js';
import { renderGame } from './render.js';

const canvas = document.getElementById('game-canvas');
const context = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const queryShot = new URLSearchParams(window.location.search).get('shot');
let state = createMatchState(0x377c7e4e);
if (['kickoff', 'play', 'goal', 'fulltime'].includes(queryShot)) applyShotPreset(state, queryShot);

function controlledCanKick() {
  const player = getControlledPlayer(state);
  return state.phase === 'play' && player && state.ball.ownerId === player.id;
}

function performKick(kind, targetPoint = null) {
  if (!controlledCanKick()) return;
  audio.unlock();
  const didKick = kickBall(state, kind, targetPoint);
  if (!didKick) return;
  if (kind === 'shot') audio.playShot();
  else audio.playPass();
}

function restartMatch() {
  state = createMatchState(0x377c7e4e);
  audio.unlock();
  audio.playWhistle();
}

function updateLiveMatch(dt) {
  if (state.phase === 'fulltime') {
    if (input.consumeAny(['KeyR', 'Enter']) || input.consumeMouseClick()) restartMatch();
    return;
  }
  if (state.phase === 'goal') {
    updateGoalCelebration(state, dt);
    if (state.phase === 'fulltime') audio.playWhistle();
    return;
  }

  const movement = input.movement();
  const sprint = input.isDown('ShiftLeft') || input.isDown('ShiftRight');
  moveControlledPlayer(state, movement, dt, sprint);
  state.pressing = input.isDown('KeyQ') || state.pressingTimer > 0;
  if (input.consume('KeyQ')) {
    if (attemptPress(state)) audio.playTackle();
    else audio.unlock();
  }
  if (input.consume('Space')) performKick('pass');
  if (input.consume('KeyJ')) performKick('shot');
  const click = input.consumeMouseClick();
  if (click) {
    audio.unlock();
    const nearGoal = click.x > PITCH.right - 150 || click.x < PITCH.left + 150;
    performKick(nearGoal ? 'shot' : 'pass', click);
  }

  updateTeamAI(state, dt);
  const event = updateBallPhysics(state, dt);
  if (event) audio.playGoal();
  state.time += dt;
  state.crowdEnergy += (state.possession === 'blue' ? 0.015 : -0.008) * dt;
  if (state.time >= MATCH_LENGTH && state.phase === 'play') {
    finishMatch(state);
    audio.playWhistle();
  }
}

function updateShowcase(dt) {
  state.visualTime += dt;
  state.crowdPulse = state.shotName === 'goal' ? 0.88 + Math.sin(state.visualTime * 5) * 0.12 : state.crowdPulse;
  state.crowdEnergy = state.shotName === 'goal' ? 1 : state.crowdEnergy;
  if (state.shotName === 'play') {
    state.ball.x = 675 + Math.sin(state.visualTime * 1.8) * 105;
    state.ball.y = 368 - Math.sin(state.visualTime * 2.8) * 30;
    state.ball.z = 12 + (Math.sin(state.visualTime * 3.2) + 1) * 15;
    state.ball.trail = [{ x: state.ball.x - 28, y: state.ball.y + 4, z: 6 }, { x: state.ball.x - 58, y: state.ball.y + 8, z: 2 }];
  }
  if (state.shotName === 'goal') {
    state.ball.z = 17 + Math.sin(state.visualTime * 7) * 3;
  }
  if (state.shotName === 'kickoff') {
    state.ball.z = Math.max(0, Math.sin(state.visualTime * 3) * 1.5);
  }
}

let previousTime = performance.now();
let lastStepTime = previousTime;
function stepGame(now) {
  if (now - lastStepTime < 0.009) return;
  lastStepTime = now;
  const dt = Math.min(0.045, Math.max(0, (now - previousTime) / 1000));
  previousTime = now;
  if (state.demo) updateShowcase(dt);
  else updateLiveMatch(dt);
  renderGame(context, state, now / 1000);
}

function frame(now) {
  stepGame(now);
  requestAnimationFrame(frame);
}

window.addEventListener('beforeunload', () => input.destroy());
renderGame(context, state, 0);
setInterval(() => stepGame(performance.now()), 16);
requestAnimationFrame(frame);
