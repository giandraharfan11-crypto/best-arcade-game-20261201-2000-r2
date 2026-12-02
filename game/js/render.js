// Emberwisp rendering: every sprite, the background, the HUD and the end screens.

import {
  ARENA_WIDTH,
  ARENA_HEIGHT,
  GROUND_Y,
  HUD_HEIGHT,
  SHADE_KINDS,
} from './config.js';
import { makeRng, randomRange } from './random.js';

const STAR_SEED = 20261201;
const stars = [];
{
  const rng = makeRng(STAR_SEED);
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: randomRange(rng, 0, ARENA_WIDTH),
      y: randomRange(rng, 0, GROUND_Y),
      size: randomRange(rng, 0.6, 2.2),
      twinkle: randomRange(rng, 0, Math.PI * 2),
    });
  }
}

function glowCircle(ctx, x, y, radius, inner, outer) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBackground(ctx, timeMs) {
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
  sky.addColorStop(0, '#070714');
  sky.addColorStop(0.55, '#141038');
  sky.addColorStop(0.92, '#241448');
  sky.addColorStop(1, '#12081f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  for (const star of stars) {
    const alpha = 0.35 + 0.35 * Math.sin(timeMs / 900 + star.twinkle);
    ctx.globalAlpha = Math.max(0.1, alpha);
    ctx.fillStyle = '#cfc8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Distant lantern silhouettes along the horizon.
  ctx.fillStyle = '#1b1440';
  for (let i = 0; i < 7; i++) {
    const x = 60 + i * 135;
    ctx.fillRect(x, GROUND_Y - 52, 14, 52);
    ctx.beginPath();
    ctx.moveTo(x - 8, GROUND_Y - 52);
    ctx.lineTo(x + 7, GROUND_Y - 74);
    ctx.lineTo(x + 22, GROUND_Y - 52);
    ctx.closePath();
    ctx.fill();
  }
  glowCircle(ctx, 120, GROUND_Y - 40, 26, 'rgba(255, 176, 32, 0.20)', 'rgba(255, 176, 32, 0)');
  glowCircle(ctx, 840, GROUND_Y - 40, 26, 'rgba(255, 176, 32, 0.20)', 'rgba(255, 176, 32, 0)');

  // The ground line the embers must not reach.
  ctx.fillStyle = '#3d2f7a';
  ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, 4);
  ctx.fillStyle = 'rgba(255, 176, 32, 0.55)';
  ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, 2);
  ctx.fillStyle = '#0a0618';
  ctx.fillRect(0, GROUND_Y + 4, ARENA_WIDTH, ARENA_HEIGHT - GROUND_Y - 4);
}

export function drawPlayer(ctx, player, timeMs) {
  const blink = player.shieldUntil > timeMs && Math.floor(timeMs / 90) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  const flame = 1 + 0.08 * Math.sin(timeMs / 160);
  glowCircle(ctx, player.x, player.y, 46 * flame, 'rgba(255, 214, 90, 0.55)', 'rgba(255, 214, 90, 0)');
  glowCircle(ctx, player.x, player.y, 22, 'rgba(255, 240, 180, 0.9)', 'rgba(255, 176, 32, 0)');

  // Wisp body: a teardrop of light with a bright core.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.moveTo(player.x, player.y - 20);
  ctx.quadraticCurveTo(player.x + 14, player.y - 2, player.x + 10, player.y + 8);
  ctx.quadraticCurveTo(player.x + 5, player.y + 18, player.x, player.y + 18);
  ctx.quadraticCurveTo(player.x - 5, player.y + 18, player.x - 10, player.y + 8);
  ctx.quadraticCurveTo(player.x - 14, player.y - 2, player.x, player.y - 20);
  ctx.fill();

  ctx.fillStyle = '#2a1a05';
  ctx.beginPath();
  ctx.arc(player.x - 5, player.y - 2, 2.4, 0, Math.PI * 2);
  ctx.arc(player.x + 5, player.y - 2, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Lantern ring underneath the wisp.
  ctx.strokeStyle = '#ffb020';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 24, 16, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawShade(ctx, shade, timeMs) {
  const wobble = Math.sin(timeMs / 240 + shade.phase) * 2;
  if (shade.kind === SHADE_KINDS.DIVER) {
    ctx.fillStyle = '#e33e6b';
    glowCircle(ctx, shade.x, shade.y, 34, 'rgba(227, 62, 107, 0.5)', 'rgba(227, 62, 107, 0)');
    ctx.beginPath();
    ctx.moveTo(shade.x, shade.y + 24);
    ctx.lineTo(shade.x - 16, shade.y - 12);
    ctx.lineTo(shade.x + 16, shade.y - 12);
    ctx.closePath();
    ctx.fill();
  } else {
    const body = shade.kind === SHADE_KINDS.WEAVER ? '#8b5cf6' : shade.kind === SHADE_KINDS.ZIGZAG ? '#c026d3' : '#5b4bc4';
    glowCircle(ctx, shade.x, shade.y, shade.radius + 16, body + '55', body + '00');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(shade.x, shade.y + wobble, shade.radius, 0, Math.PI * 2);
    ctx.fill();
    // Ragged hem.
    ctx.beginPath();
    ctx.moveTo(shade.x - shade.radius, shade.y + 4);
    for (let i = 0; i <= 4; i++) {
      ctx.lineTo(shade.x - shade.radius + (i * shade.radius * 2) / 4, shade.y + 10 + (i % 2 === 0 ? 8 : 0));
    }
    ctx.lineTo(shade.x + shade.radius, shade.y + 4);
    ctx.closePath();
    ctx.fill();
  }
  // Glowing eyes: the nearest threat stays readable.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(shade.x - 7, shade.y - 4, 3.4, 0, Math.PI * 2);
  ctx.arc(shade.x + 7, shade.y - 4, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a0b2e';
  ctx.beginPath();
  ctx.arc(shade.x - 7, shade.y - 3, 1.6, 0, Math.PI * 2);
  ctx.arc(shade.x + 7, shade.y - 3, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBolt(ctx, bolt) {
  ctx.strokeStyle = '#bff6ff';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bolt.x, bolt.y + 10);
  ctx.lineTo(bolt.x, bolt.y - 12);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bolt.x, bolt.y + 6);
  ctx.lineTo(bolt.x, bolt.y - 8);
  ctx.stroke();
}

export function drawEmber(ctx, ember, timeMs) {
  const pulse = 1 + 0.15 * Math.sin(timeMs / 120 + ember.sway);
  glowCircle(ctx, ember.x, ember.y, 20 * pulse, 'rgba(255, 176, 32, 0.65)', 'rgba(255, 176, 32, 0)');
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(ember.x, ember.y, 7 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath();
  ctx.arc(ember.x, ember.y, 3.4 * pulse, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSpark(ctx, spark) {
  const alpha = Math.max(0, 1 - spark.age / spark.life);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = spark.color;
  ctx.beginPath();
  ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawLanternIcon(ctx, x, y, lit) {
  ctx.strokeStyle = lit ? '#ffb020' : '#4a3a78';
  ctx.lineWidth = 2;
  ctx.fillStyle = lit ? '#ffd23e' : '#241b45';
  ctx.beginPath();
  ctx.roundRect(x - 8, y - 10, 16, 20, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 5, y - 10);
  ctx.lineTo(x + 5, y - 10);
  ctx.stroke();
}

export function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(7, 7, 20, 0.72)';
  ctx.fillRect(0, 0, ARENA_WIDTH, HUD_HEIGHT);
  ctx.fillStyle = '#3d2f7a';
  ctx.fillRect(0, HUD_HEIGHT, ARENA_WIDTH, 2);

  // Lives, top left.
  ctx.fillStyle = '#9d94c9';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVES', 18, 20);
  for (let i = 0; i < state.maxLives; i++) {
    drawLanternIcon(ctx, 34 + i * 28, 38, i < state.lives);
  }

  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9d94c9';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('SCORE', ARENA_WIDTH / 2, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), ARENA_WIDTH / 2, 34);
  if (state.combo >= 2) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`COMBO x${state.comboMultiplier.toFixed(1)}  ·  ${state.combo} in a row`, ARENA_WIDTH / 2, 50);
  }

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9d94c9';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WAVE', ARENA_WIDTH - 18, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(state.wave), ARENA_WIDTH - 18, 34);

  // Risk hint: embers are worth more near the ground.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(157, 148, 201, 0.85)';
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Catch embers low for up to 4x points — don\'t let them hit the ground', ARENA_WIDTH / 2, ARENA_HEIGHT - 12);
}

export function drawBanner(ctx, title, subtitle) {
  ctx.fillStyle = 'rgba(7, 7, 20, 0.55)';
  ctx.fillRect(0, 250, ARENA_WIDTH, 110);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, ARENA_WIDTH / 2, 292);
  if (subtitle) {
    ctx.fillStyle = '#e8e4ff';
    ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(subtitle, ARENA_WIDTH / 2, 330);
  }
}

export function drawDeathBanner(ctx, reason) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d7a';
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(reason, ARENA_WIDTH / 2, 300);
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(5, 4, 16, 0.82)';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff5d7a';
  ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('GAME OVER', ARENA_WIDTH / 2, 180);
  ctx.fillStyle = '#9d94c9';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('THE LAST LIGHT WENT OUT — ' + state.lastDeathReason, ARENA_WIDTH / 2, 226);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', ARENA_WIDTH / 2, 300);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 52px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), ARENA_WIDTH / 2, 348);

  ctx.fillStyle = '#e8e4ff';
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Wave reached: ${state.wave}    ·    Best combo: x${state.bestCombo}    ·    Shades banished: ${state.kills}`, ARENA_WIDTH / 2, 408);
  ctx.fillText(`Best score: ${String(state.bestScore).padStart(6, '0')}`, ARENA_WIDTH / 2, 438);

  ctx.fillStyle = '#9d94c9';
  ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press R or click to play again', ARENA_WIDTH / 2, 500);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 4, 16, 0.6)';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PAUSED', ARENA_WIDTH / 2, 300);
  ctx.fillStyle = '#9d94c9';
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press P to resume', ARENA_WIDTH / 2, 344);
}
