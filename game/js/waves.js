// Emberwisp waves: each wave's spawn plan — how many shades, which kinds, how fast they arrive.

import { SHADE_KINDS } from './config.js';
import { pickShadeKind, randomSpawnX } from './entities.js';

export function waveShadeCount(wave) {
  // 8 shades in wave 1, +2 per wave: the field fills up faster than the
  // shades do, so later waves feel crowded before they feel fast.
  return 6 + wave * 2;
}

export function waveSpawnInterval(wave) {
  return Math.max(0.35, 1.05 - wave * 0.07);
}

export function waveTitle(wave) {
  if (wave === 1) return 'WAVE 1 — CATCH THE EMBERS';
  if (wave === 2) return 'WAVE 2 — THEY WEAVE';
  if (wave === 3) return 'WAVE 3 — DIVERS INBOUND';
  if (wave === 4) return 'WAVE 4 — FASTER STILL';
  if (wave === 5) return 'WAVE 5 — THE DARK DEEPENS';
  return `WAVE ${wave} — HOLD THE LIGHT`;
}

export function buildWavePlan(wave, rng) {
  const count = waveShadeCount(wave);
  const interval = waveSpawnInterval(wave);
  const plan = [];
  for (let i = 0; i < count; i++) {
    plan.push({
      at: 0.4 + i * interval,
      kind: pickShadeKind(wave, rng),
      x: randomSpawnX(rng),
      y: -30 - Math.floor(i / 4) * 26,
    });
  }
  return plan;
}

export function waveKindsUnlocked(wave) {
  const kinds = [SHADE_KINDS.DRIFTER, SHADE_KINDS.WEAVER];
  if (wave >= 2) kinds.push(SHADE_KINDS.ZIGZAG);
  if (wave >= 3) kinds.push(SHADE_KINDS.DIVER);
  return kinds;
}
