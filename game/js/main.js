// Emberwisp bootstrap: wires canvas, input and sound to the game and runs the frame loop.

import { Game } from './game.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const input = new Input(canvas);
const sound = new SoundBank();
const game = new Game(canvas, input, sound);

// First gesture unlocks sound; every later gesture keeps it alive.
window.addEventListener('pointerdown', () => sound.ensure(), { once: false });
window.addEventListener('keydown', () => sound.ensure(), { once: false });

// Hiding the tab pauses the game, so a wave never runs while nobody watches.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'playing') {
    game.phase = 'paused';
  }
});

// Demo states are real gameplay frames, frozen for screenshots:
//   ?demo=wave2 / wave5 / wave8 — a busy mid-wave moment
//   ?demo=gameover — the game-over screen with a final score
const params = new URLSearchParams(window.location.search);
const demo = params.get('demo');
if (demo === 'wave2' || demo === 'wave5' || demo === 'wave8' || demo === 'gameover') {
  game.applyDemo(demo);
}

let lastTimestamp = performance.now();

function frame(timestamp) {
  const dt = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;
  if (!game.frozen) {
    game.update(dt);
  }
  game.render();
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
