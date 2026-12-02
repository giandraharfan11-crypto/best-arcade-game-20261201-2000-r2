// Emberwisp sound: every effect is synthesised with WebAudio, no audio files.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
  }

  ensure() {
    if (this.context !== null) {
      if (this.context.state === 'suspended') {
        this.context.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.14;
      this.master.connect(this.context.destination);
    } catch (error) {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(frequencyStart, frequencyEnd, durationMs, type, volume) {
    if (this.context === null || this.master === null || this.muted) return;
    try {
      const now = this.context.currentTime;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequencyStart, now);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, frequencyEnd), now + durationMs / 1000);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
      oscillator.connect(gain);
      gain.connect(this.master);
      oscillator.start(now);
      oscillator.stop(now + durationMs / 1000 + 0.02);
    } catch (error) {
      // Sound is decoration; a failure must never break the game.
    }
  }

  shoot() {
    this.tone(880, 320, 90, 'square', 0.35);
  }

  killShade() {
    this.tone(320, 60, 180, 'sawtooth', 0.5);
    this.tone(640, 90, 120, 'triangle', 0.3);
  }

  catchEmber(combo) {
    const step = Math.min(combo, 12);
    this.tone(520 + step * 40, 780 + step * 40, 110, 'sine', 0.5);
  }

  emberLost() {
    this.tone(220, 140, 160, 'sine', 0.25);
  }

  playerHit() {
    this.tone(180, 40, 420, 'sawtooth', 0.7);
  }

  waveClear() {
    this.tone(523, 523, 120, 'sine', 0.45);
    setTimeout(() => this.tone(659, 659, 120, 'sine', 0.45), 110);
    setTimeout(() => this.tone(784, 784, 220, 'sine', 0.5), 220);
  }

  waveStart() {
    this.tone(392, 523, 140, 'triangle', 0.35);
  }

  gameOver() {
    this.tone(392, 392, 200, 'triangle', 0.5);
    setTimeout(() => this.tone(311, 311, 200, 'triangle', 0.5), 190);
    setTimeout(() => this.tone(233, 110, 420, 'triangle', 0.55), 380);
  }
}
