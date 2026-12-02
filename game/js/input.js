// Emberwisp input: keyboard state plus mouse position and buttons, in arena coordinates.

import { ARENA_WIDTH, ARENA_HEIGHT } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keysDown = new Set();
    this.pressedKeys = new Set();
    this.mouseX = ARENA_WIDTH / 2;
    this.mouseY = ARENA_HEIGHT / 2;
    this.mouseDown = false;
    this.mouseClicked = false;
    this.usingMouse = false;
    this.attach(canvas);
  }

  attach(canvas) {
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keysDown.add(event.code);
      this.pressedKeys.add(event.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keysDown.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keysDown.clear();
    });
    canvas.addEventListener('mousemove', (event) => {
      const point = this.toArena(event.clientX, event.clientY);
      this.mouseX = point.x;
      this.mouseY = point.y;
      this.usingMouse = true;
    });
    canvas.addEventListener('mousedown', (event) => {
      const point = this.toArena(event.clientX, event.clientY);
      this.mouseX = point.x;
      this.mouseY = point.y;
      this.mouseDown = true;
      this.mouseClicked = true;
      this.usingMouse = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  toArena(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = ARENA_WIDTH / rect.width;
    const scaleY = ARENA_HEIGHT / rect.height;
    return {
      x: Math.max(0, Math.min(ARENA_WIDTH, (clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(ARENA_HEIGHT, (clientY - rect.top) * scaleY)),
    };
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  wasPressed(code) {
    return this.pressedKeys.has(code);
  }

  firing() {
    return this.mouseDown || this.keysDown.has('Space');
  }

  // Reads and clears the click flag in one step, so a single click can only
  // trigger one action (for example, restarting from the game-over screen).
  consumeClick() {
    const clicked = this.mouseClicked;
    this.mouseClicked = false;
    return clicked;
  }

  moveAxis() {
    let x = 0;
    let y = 0;
    if (this.keysDown.has('ArrowLeft') || this.keysDown.has('KeyA')) x -= 1;
    if (this.keysDown.has('ArrowRight') || this.keysDown.has('KeyD')) x += 1;
    if (this.keysDown.has('ArrowUp') || this.keysDown.has('KeyW')) y -= 1;
    if (this.keysDown.has('ArrowDown') || this.keysDown.has('KeyS')) y += 1;
    return { x, y };
  }

  endFrame() {
    this.pressedKeys.clear();
    this.mouseClicked = false;
  }
}
