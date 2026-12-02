// Emberwisp tuning constants: every number the game balances on lives here.

export const ARENA_WIDTH = 960;
export const ARENA_HEIGHT = 640;
export const GROUND_Y = 596;
export const HUD_HEIGHT = 56;

export const MAX_LIVES = 3;
export const PLAYER_RADIUS = 16;
export const PLAYER_SPEED = 430;
export const PLAYER_START_X = 480;
export const PLAYER_START_Y = 512;

export const BOLT_SPEED = 760;
export const BOLT_COOLDOWN_MS = 150;
export const BOLT_RADIUS = 4;

export const EMBER_FALL_SPEED = 150;
export const EMBER_RADIUS = 9;
// Scoring, in one place: a shade is worth 50; an ember is worth 25 plus up
// to 75 more the lower it is caught (25–100 base), times the combo
// multiplier (1.0 + 0.1 per catch in a row, capped at 3.0); clearing a wave
// pays 500 per wave minus 100 per escaped shade, never below zero.

export const EMBER_BASE_VALUE = 25;
export const EMBER_DEPTH_BONUS_MAX = 75;

export const SHADE_BASE_SPEED = 46;
export const SHADE_SPEED_PER_WAVE = 7;
export const SHADE_KILL_VALUE = 50;
export const SHADE_TOUCH_DAMAGE = 1;

export const WAVE_CLEAR_BONUS = 500;
export const ESCAPE_PENALTY = 100;
export const COMBO_STEP = 0.1;
export const COMBO_CAP = 20;

export const PLAYER_HIT_INVULN_MS = 1800;
export const WAVE_BANNER_MS = 2200;
export const DEATH_BANNER_MS = 1600;
export const NEXT_WAVE_DELAY_MS = 1400;

export const SHADE_KINDS = Object.freeze({
  DRIFTER: 'drifter',
  WEAVER: 'weaver',
  ZIGZAG: 'zigzag',
  DIVER: 'diver',
});

export const DEATH_REASONS = Object.freeze({
  SHADE_TOUCH: 'STRUCK BY A SHADE',
});
