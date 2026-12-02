// Emberwisp entities: factories and per-entity motion for the wisp, shades, bolts, embers and sparks.

import {
  ARENA_WIDTH,
  GROUND_Y,
  PLAYER_RADIUS,
  PLAYER_START_X,
  PLAYER_START_Y,
  BOLT_SPEED,
  BOLT_RADIUS,
  EMBER_FALL_SPEED,
  EMBER_RADIUS,
  SHADE_BASE_SPEED,
  SHADE_SPEED_PER_WAVE,
  SHADE_KINDS,
} from './config.js';
import { randomRange, randomPick } from './random.js';

export function createPlayer() {
  return {
    x: PLAYER_START_X,
    y: PLAYER_START_Y,
    radius: PLAYER_RADIUS,
    shieldUntil: 0,
    lastBoltAt: 0,
    flicker: 0,
  };
}

export function createShade(kind, x, y, wave, rng) {
  const speed = SHADE_BASE_SPEED + wave * SHADE_SPEED_PER_WAVE + randomRange(rng, 0, 18);
  const base = {
    kind,
    x,
    y,
    baseX: x,
    phase: randomRange(rng, 0, Math.PI * 2),
    amplitude: randomRange(rng, 30, 90),
    frequency: randomRange(rng, 1.2, 2.4),
    speed,
    age: 0,
    diveAt: randomRange(rng, 0.9, 1.6),
    targetX: x,
    radius: 20,
    hp: 1,
    value: 50,
    escaped: false,
    dead: false,
  };
  if (kind === SHADE_KINDS.WEAVER) {
    base.radius = 19;
    base.value = 60;
  }
  if (kind === SHADE_KINDS.ZIGZAG) {
    base.radius = 18;
    base.value = 70;
    base.speed = speed * 1.15;
  }
  if (kind === SHADE_KINDS.DIVER) {
    base.radius = 17;
    base.value = 90;
    base.hp = 1;
  }
  return base;
}

export function createBolt(x, y) {
  return { x, y, radius: BOLT_RADIUS, speed: BOLT_SPEED, dead: false };
}

export function createEmber(x, y, rng) {
  return {
    x,
    y,
    radius: EMBER_RADIUS,
    fallSpeed: EMBER_FALL_SPEED + randomRange(rng, -20, 40),
    sway: randomRange(rng, 0, Math.PI * 2),
    age: 0,
    dead: false,
    caught: false,
  };
}

export function createSpark(x, y, color, rng) {
  const angle = randomRange(rng, 0, Math.PI * 2);
  const speed = randomRange(rng, 60, 260);
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    color,
    life: randomRange(rng, 0.35, 0.8),
    age: 0,
    size: randomRange(rng, 2, 5),
    dead: false,
  };
}

export function updateShade(shade, dt, playerX) {
  shade.age += dt;
  if (shade.kind === SHADE_KINDS.DRIFTER) {
    shade.y += shade.speed * dt;
  } else if (shade.kind === SHADE_KINDS.WEAVER) {
    shade.y += shade.speed * 0.85 * dt;
    shade.x = shade.baseX + Math.sin(shade.age * shade.frequency + shade.phase) * shade.amplitude;
  } else if (shade.kind === SHADE_KINDS.ZIGZAG) {
    shade.y += shade.speed * dt;
    const wave = Math.sin(shade.age * shade.frequency * 1.6 + shade.phase);
    shade.x = shade.baseX + (wave >= 0 ? 1 : -1) * Math.min(Math.abs(wave), 0.6) * shade.amplitude * 1.4;
  } else if (shade.kind === SHADE_KINDS.DIVER) {
    if (shade.age < shade.diveAt) {
      shade.y += shade.speed * 0.7 * dt;
      shade.x = shade.baseX + Math.sin(shade.age * 2 + shade.phase) * 24;
    } else {
      shade.targetX = playerX;
      const dx = shade.targetX - shade.x;
      shade.x += Math.max(-1, Math.min(1, dx * 2.2)) * 150 * dt;
      shade.y += shade.speed * 2.6 * dt;
    }
  }
  shade.x = Math.max(shade.radius, Math.min(ARENA_WIDTH - shade.radius, shade.x));
  if (shade.y - shade.radius > GROUND_Y) {
    shade.escaped = true;
  }
}

export function updateBolt(bolt, dt) {
  bolt.y -= bolt.speed * dt;
  if (bolt.y < -20) bolt.dead = true;
}

export function updateEmber(ember, dt) {
  ember.age += dt;
  ember.y += ember.fallSpeed * dt;
  ember.x += Math.sin(ember.age * 3 + ember.sway) * 22 * dt;
  if (ember.y > GROUND_Y + 4) ember.dead = true;
}

export function updateSpark(spark, dt) {
  spark.age += dt;
  spark.x += spark.vx * dt;
  spark.y += spark.vy * dt;
  spark.vx *= 0.98;
  spark.vy = spark.vy * 0.98 + 60 * dt;
  if (spark.age >= spark.life) spark.dead = true;
}

export function pickShadeKind(wave, rng) {
  const roll = rng();
  if (wave >= 3 && roll < 0.18) return SHADE_KINDS.DIVER;
  if (wave >= 2 && roll < 0.42) return SHADE_KINDS.ZIGZAG;
  if (roll < 0.62) return SHADE_KINDS.WEAVER;
  return SHADE_KINDS.DRIFTER;
}

export function randomSpawnX(rng) {
  return randomRange(rng, 50, ARENA_WIDTH - 50);
}

export { randomPick };
