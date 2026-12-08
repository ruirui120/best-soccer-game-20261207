import { CANVAS, normalize } from './config.js';

const MOVEMENT_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab']);

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: CANVAS.centerX, y: CANVAS.centerY, down: false, click: null };

  function updatePointer(event) {
    const bounds = canvas.getBoundingClientRect();
    const scaleX = CANVAS.width / Math.max(1, bounds.width);
    const scaleY = CANVAS.height / Math.max(1, bounds.height);
    mouse.x = (event.clientX - bounds.left) * scaleX;
    mouse.y = (event.clientY - bounds.top) * scaleY;
  }

  function onKeyDown(event) {
    if (MOVEMENT_KEYS.has(event.code)) event.preventDefault();
    if (!keys.has(event.code)) pressed.add(event.code);
    keys.add(event.code);
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onPointerMove(event) {
    updatePointer(event);
  }

  function onPointerDown(event) {
    event.preventDefault();
    updatePointer(event);
    mouse.down = true;
    mouse.click = { x: mouse.x, y: mouse.y };
  }

  function onPointerUp() {
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
  window.addEventListener('pointerup', onPointerUp);

  return {
    isDown(code) {
      return keys.has(code);
    },
    consume(code) {
      if (!pressed.has(code)) return false;
      pressed.delete(code);
      return true;
    },
    consumeAny(codes) {
      for (const code of codes) {
        if (this.consume(code)) return code;
      }
      return null;
    },
    movement() {
      let x = 0;
      let y = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
      return normalize(x, y);
    },
    consumeMouseClick() {
      const click = mouse.click;
      mouse.click = null;
      return click;
    },
    mouse,
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    },
  };
}
