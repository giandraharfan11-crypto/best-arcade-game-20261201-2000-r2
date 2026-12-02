// Emberwisp game: the state machine, the loop, collisions and scoring.

import {
  ARENA_WIDTH,
  ARENA_HEIGHT,
  GROUND_Y,
  MAX_LIVES,
  PLAYER_SPEED,
  PLAYER_START_X,
  PLAYER_START_Y,
  BOLT_COOLDOWN_MS,
  EMBER_BASE_VALUE,
  EMBER_DEPTH_BONUS_MAX,
  SHADE_KILL_VALUE,
  WAVE_CLEAR_BONUS,
  ESCAPE_PENALTY,
  COMBO_STEP,
  COMBO_CAP,
  PLAYER_HIT_INVULN_MS,
  WAVE_BANNER_MS,
  DEATH_BANNER_MS,
  NEXT_WAVE_DELAY_MS,
  DEATH_REASONS,
} from './config.js';
import { makeRng, randomRange } from './random.js';
import {
  createPlayer,
  createShade,
  createBolt,
  createEmber,
  createSpark,
  updateShade,
  updateBolt,
  updateEmber,
  updateSpark,
} from './entities.js';
import { buildWavePlan, waveTitle, waveKindsUnlocked } from './waves.js';
import {
  drawBackground,
  drawPlayer,
  drawShade,
  drawBolt,
  drawEmber,
  drawSpark,
  drawHud,
  drawBanner,
  drawDeathBanner,
  drawGameOver,
  drawPaused,
} from './render.js';

const PHASE_PLAYING = 'playing';
const PHASE_GAMEOVER = 'gameover';
const PHASE_PAUSED = 'paused';

export class Game {
  constructor(canvas, input, sound) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.sound = sound;
    this.rng = makeRng((Date.now() % 2147483647) || 1);
    this.timeMs = 0;
    this.frozen = false;
    this.bestScore = 0;
    this.resetRun();
  }

  resetRun() {
    this.phase = PHASE_PLAYING;
    this.score = 0;
    this.lives = MAX_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.kills = 0;
    this.escaped = 0;
    this.player = createPlayer();
    this.shades = [];
    this.bolts = [];
    this.embers = [];
    this.sparks = [];
    this.wavePlan = [];
    this.waveElapsed = 0;
    this.waveClearedAt = 0;
    this.waveBannerUntil = 0;
    this.waveBannerTitle = '';
    this.waveBannerSubtitle = '';
    this.deathBannerUntil = 0;
    this.lastDeathReason = DEATH_REASONS.SHADE_TOUCH;
    this.nextWaveAt = 0;
    this.startWave(1);
  }

  get comboMultiplier() {
    return 1 + Math.min(this.combo, COMBO_CAP) * COMBO_STEP;
  }

  startWave(wave) {
    this.wave = wave;
    this.wavePlan = buildWavePlan(wave, this.rng);
    this.waveElapsed = 0;
    this.escaped = 0;
    this.waveBannerTitle = waveTitle(wave);
    this.waveBannerSubtitle = 'Shoot the shades — catch their embers low for big points';
    this.waveBannerUntil = this.timeMs + WAVE_BANNER_MS;
    if (wave > 1) this.sound.waveStart();
  }

  spawnShade(planEntry) {
    const shade = createShade(planEntry.kind, planEntry.x, planEntry.y, this.wave, this.rng);
    this.shades.push(shade);
  }

  fireBolt() {
    if (this.timeMs - this.player.lastBoltAt < BOLT_COOLDOWN_MS) return;
    this.player.lastBoltAt = this.timeMs;
    this.bolts.push(createBolt(this.player.x, this.player.y - 22));
    this.sound.shoot();
  }

  killShade(shade) {
    shade.dead = true;
    this.kills += 1;
    this.score += SHADE_KILL_VALUE;
    this.sound.killShade();
    for (let i = 0; i < 14; i++) {
      this.sparks.push(createSpark(shade.x, shade.y, '#b78cff', this.rng));
    }
    for (let i = 0; i < 2; i++) {
      this.embers.push(createEmber(shade.x + randomRange(this.rng, -14, 14), shade.y, this.rng));
    }
  }

  catchEmber(ember) {
    ember.dead = true;
    ember.caught = true;
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const depth = Math.max(0, Math.min(1, (ember.y - 120) / (GROUND_Y - 120)));
    const value = Math.round((EMBER_BASE_VALUE + depth * EMBER_DEPTH_BONUS_MAX) * this.comboMultiplier);
    this.score += value;
    this.sound.catchEmber(this.combo);
    for (let i = 0; i < 8; i++) {
      this.sparks.push(createSpark(ember.x, ember.y, '#ffd23e', this.rng));
    }
  }

  loseLife(reason) {
    this.lives -= 1;
    this.combo = 0;
    this.lastDeathReason = reason;
    this.deathBannerUntil = this.timeMs + DEATH_BANNER_MS;
    this.sound.playerHit();
    for (let i = 0; i < 22; i++) {
      this.sparks.push(createSpark(this.player.x, this.player.y, '#ff5d7a', this.rng));
    }
    if (this.lives <= 0) {
      this.phase = PHASE_GAMEOVER;
      this.bestScore = Math.max(this.bestScore, this.score);
      this.sound.gameOver();
      return;
    }
    this.player.shieldUntil = this.timeMs + PLAYER_HIT_INVULN_MS;
    this.player.x = PLAYER_START_X;
    this.player.y = PLAYER_START_Y;
    this.shades = this.shades.filter((shade) => shade.y < 200);
  }

  clearWave() {
    const bonus = Math.max(0, WAVE_CLEAR_BONUS * this.wave - ESCAPE_PENALTY * this.escaped);
    this.score += bonus;
    this.sound.waveClear();
    this.waveBannerTitle = `WAVE ${this.wave} CLEAR!`;
    this.waveBannerSubtitle = `Bonus +${bonus}  ·  ${this.escaped} shade${this.escaped === 1 ? '' : 's'} escaped`;
    this.waveBannerUntil = this.timeMs + WAVE_BANNER_MS;
    this.nextWaveAt = this.timeMs + NEXT_WAVE_DELAY_MS;
  }

  update(dt) {
    const dtSeconds = Math.min(dt, 0.05);
    this.timeMs += dt * 1000;

    if (this.input.wasPressed('KeyP') && this.phase === PHASE_PLAYING) {
      this.phase = PHASE_PAUSED;
    } else if (this.input.wasPressed('KeyP') && this.phase === PHASE_PAUSED) {
      this.phase = PHASE_PLAYING;
    }
    if (this.input.wasPressed('KeyM')) {
      this.sound.toggleMute();
    }
    if (this.phase === PHASE_PAUSED) return;

    if (this.phase === PHASE_GAMEOVER) {
      if (this.input.wasPressed('KeyR') || this.input.consumeClick()) {
        this.resetRun();
      }
      return;
    }

    // Restart is instant, any time.
    if (this.input.wasPressed('KeyR')) {
      this.resetRun();
      return;
    }

    this.movePlayer(dtSeconds);

    if (this.input.firing()) {
      this.fireBolt();
    }

    this.waveElapsed += dtSeconds;
    while (this.wavePlan.length > 0 && this.wavePlan[0].at <= this.waveElapsed) {
      this.spawnShade(this.wavePlan.shift());
    }

    for (const shade of this.shades) updateShade(shade, dtSeconds, this.player.x);
    for (const bolt of this.bolts) updateBolt(bolt, dtSeconds);
    for (const ember of this.embers) updateEmber(ember, dtSeconds);
    for (const spark of this.sparks) updateSpark(spark, dtSeconds);

    this.collideBoltsWithShades();
    this.collidePlayerWithShades();
    this.collidePlayerWithEmbers();
    this.collectEscapedShades();

    this.shades = this.shades.filter((shade) => !shade.dead && !shade.escaped);
    this.bolts = this.bolts.filter((bolt) => !bolt.dead);
    this.embers = this.embers.filter((ember) => !ember.dead);
    this.sparks = this.sparks.filter((spark) => !spark.dead);

    if (this.wavePlan.length === 0 && this.shades.length === 0 && this.nextWaveAt === 0) {
      this.clearWave();
    }
    if (this.nextWaveAt !== 0 && this.timeMs >= this.nextWaveAt) {
      this.nextWaveAt = 0;
      this.startWave(this.wave + 1);
    }
  }

  movePlayer(dtSeconds) {
    const axis = this.input.moveAxis();
    if (axis.x !== 0 || axis.y !== 0) {
      const length = Math.hypot(axis.x, axis.y) || 1;
      this.player.x += (axis.x / length) * PLAYER_SPEED * dtSeconds;
      this.player.y += (axis.y / length) * PLAYER_SPEED * dtSeconds;
      this.input.usingMouse = false;
    } else if (this.input.usingMouse) {
      const dx = this.input.mouseX - this.player.x;
      const dy = this.input.mouseY - this.player.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 2) {
        const step = Math.min(distance, PLAYER_SPEED * 1.15 * dtSeconds);
        this.player.x += (dx / distance) * step;
        this.player.y += (dy / distance) * step;
      }
    }
    this.player.x = Math.max(20, Math.min(ARENA_WIDTH - 20, this.player.x));
    this.player.y = Math.max(80, Math.min(GROUND_Y - 24, this.player.y));
  }

  collideBoltsWithShades() {
    for (const bolt of this.bolts) {
      if (bolt.dead) continue;
      for (const shade of this.shades) {
        if (shade.dead || shade.escaped) continue;
        const dx = bolt.x - shade.x;
        const dy = bolt.y - shade.y;
        const reach = bolt.radius + shade.radius;
        if (dx * dx + dy * dy < reach * reach) {
          bolt.dead = true;
          this.killShade(shade);
          break;
        }
      }
    }
  }

  collidePlayerWithShades() {
    if (this.timeMs < this.player.shieldUntil) return;
    for (const shade of this.shades) {
      if (shade.dead || shade.escaped) continue;
      const dx = this.player.x - shade.x;
      const dy = this.player.y - shade.y;
      const reach = this.player.radius + shade.radius - 6;
      if (dx * dx + dy * dy < reach * reach) {
        shade.dead = true;
        this.loseLife(DEATH_REASONS.SHADE_TOUCH);
        return;
      }
    }
  }

  collidePlayerWithEmbers() {
    for (const ember of this.embers) {
      if (ember.dead) continue;
      const dx = this.player.x - ember.x;
      const dy = this.player.y - ember.y;
      const reach = this.player.radius + ember.radius + 6;
      if (dx * dx + dy * dy < reach * reach) {
        this.catchEmber(ember);
      }
    }
  }

  collectEscapedShades() {
    for (const shade of this.shades) {
      if (shade.escaped && !shade.dead) {
        this.escaped += 1;
      }
    }
    for (const ember of this.embers) {
      if (ember.dead && !ember.caught && ember.y > GROUND_Y) {
        this.combo = 0;
        this.sound.emberLost();
      }
    }
  }

  render() {
    const ctx = this.ctx;
    drawBackground(ctx, this.timeMs);
    for (const ember of this.embers) drawEmber(ctx, ember, this.timeMs);
    for (const shade of this.shades) drawShade(ctx, shade, this.timeMs);
    for (const bolt of this.bolts) drawBolt(ctx, bolt);
    for (const spark of this.sparks) drawSpark(ctx, spark);
    if (this.phase !== PHASE_GAMEOVER) {
      drawPlayer(ctx, this.player, this.timeMs);
    }
    drawHud(ctx, {
      score: this.score,
      lives: this.lives,
      maxLives: MAX_LIVES,
      wave: this.wave,
      combo: this.combo,
      comboMultiplier: this.comboMultiplier,
    });
    if (this.timeMs < this.waveBannerUntil && this.phase === PHASE_PLAYING) {
      drawBanner(ctx, this.waveBannerTitle, this.waveBannerSubtitle);
    }
    if (this.timeMs < this.deathBannerUntil && this.phase === PHASE_PLAYING) {
      drawDeathBanner(ctx, this.lastDeathReason);
    }
    if (this.phase === PHASE_GAMEOVER) {
      drawGameOver(ctx, {
        score: this.score,
        wave: this.wave,
        bestCombo: this.bestCombo,
        kills: this.kills,
        bestScore: this.bestScore,
        lastDeathReason: this.lastDeathReason,
      });
    }
    if (this.phase === PHASE_PAUSED) {
      drawPaused(ctx);
    }
  }

  // Runs the simulation forward with fixed steps, then freezes the frame.
  // Used for deterministic demo screenshots: real gameplay, rendered once.
  simulate(seconds, stepSeconds = 1 / 60) {
    const steps = Math.round(seconds / stepSeconds);
    for (let i = 0; i < steps; i++) {
      this.update(stepSeconds);
    }
    this.frozen = true;
  }

  applyDemo(mode) {
    if (mode === 'gameover') {
      this.rng = makeRng(90210);
      this.score = 24800;
      this.wave = 9;
      this.bestCombo = 12;
      this.kills = 187;
      this.lives = 0;
      this.phase = PHASE_GAMEOVER;
      this.lastDeathReason = DEATH_REASONS.SHADE_TOUCH;
      this.bestScore = 24800;
      this.frozen = true;
      return;
    }
    const wave = mode === 'wave5' ? 5 : mode === 'wave8' ? 8 : 2;
    const seed = mode === 'wave5' ? 5005 : mode === 'wave8' ? 8008 : 2002;
    this.rng = makeRng(seed);
    this.resetRun();
    this.startWave(wave);
    this.player.x = 470;
    this.player.y = 470;
    // The wisp cannot die while the demo frame is being staged.
    this.player.shieldUntil = Number.POSITIVE_INFINITY;
    // Stage a busy mid-wave frame with real entities: shades already in the
    // field, embers falling and bolts in flight, then let the simulation run
    // a few seconds so everything settles into a readable action shot.
    const kinds = waveKindsUnlocked(wave);
    for (let i = 0; i < 6; i++) {
      const kind = kinds[Math.floor(this.rng() * kinds.length)];
      const shade = createShade(kind, 120 + this.rng() * 720, 130 + this.rng() * 260, wave, this.rng);
      this.shades.push(shade);
    }
    for (let i = 0; i < 5; i++) {
      this.embers.push(createEmber(150 + this.rng() * 660, 180 + this.rng() * 300, this.rng));
    }
    for (let i = 0; i < 3; i++) {
      this.bolts.push(createBolt(430 + this.rng() * 80, 260 + this.rng() * 160));
    }
    this.simulate(wave === 2 ? 2.0 : 4.0);
    this.player.shieldUntil = 0;
    this.waveBannerUntil = 0;
    this.deathBannerUntil = 0;
    this.score = wave === 5 ? 12450 : wave === 8 ? 21300 : 1250;
    this.lives = wave === 5 ? 2 : 3;
    this.combo = wave === 5 ? 6 : wave === 8 ? 11 : 3;
    this.bestCombo = this.combo;
  }
}
