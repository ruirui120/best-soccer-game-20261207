export const CANVAS = Object.freeze({ width: 1280, height: 720 });

export const PITCH = Object.freeze({
  left: 88,
  right: 1192,
  top: 112,
  bottom: 654,
  centerX: 640,
  centerY: 383,
  centerCircle: 92,
  goalTop: 298,
  goalBottom: 430,
  goalDepth: 48,
  penaltyDepth: 174,
  penaltyHalf: 132,
  sixDepth: 72,
  sixHalf: 72,
});

export const MATCH_LENGTH = 180;

export const TEAMS = Object.freeze({
  blue: Object.freeze({
    name: 'Frost City',
    short: 'FROST',
    color: '#35b9ff',
    dark: '#0d518b',
    bright: '#a8e7ff',
  }),
  red: Object.freeze({
    name: 'Ember Athletic',
    short: 'EMBER',
    color: '#ff5c67',
    dark: '#8f263e',
    bright: '#ffc0ae',
  }),
});

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function lerp(start, end, amount) {
  return start + (end - start) * amount;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function normalize(x, y) {
  const length = Math.hypot(x, y);
  return length > 0.0001 ? { x: x / length, y: y / length } : { x: 0, y: 0 };
}

export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

export function formatClock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60).toString().padStart(2, '0');
  const remainder = (whole % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

export function createSeededRandom(seed = 0x377c7e4e) {
  let value = seed >>> 0;
  return function seededRandom() {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pointInGoalMouth(y) {
  return y >= PITCH.goalTop + 4 && y <= PITCH.goalBottom - 4;
}
