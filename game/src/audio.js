// Rubbleworks Yard — all sound effects are synthesized in code with WebAudio:
// no audio files are shipped, so the game stays fully offline.

/** Tiny synth: thuds, pops, dings, boings and booms, all generated. */
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.lastThud = 0;
  }

  /** Create the context on first user gesture (browsers require one). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** A short burst of filtered noise (impacts, crunches, explosions). */
  noise(seconds, filterFreq, gainValue, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
    src.stop(t + seconds);
  }

  /** A sine tone that slides from one frequency to another. */
  tone(fromFreq, toFreq, seconds, gainValue, type = 'sine', when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(fromFreq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toFreq), t + seconds);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  /** A dull thud when something heavy lands. Throttled so a pile doesn't roar. */
  thud(strength) {
    const now = performance.now();
    if (now - this.lastThud < 70) return;
    this.lastThud = now;
    const s = Math.min(1, strength / 22);
    this.noise(0.12, 320 + s * 300, 0.25 + s * 0.5);
    this.tone(120, 55, 0.12, 0.2 + s * 0.3);
  }

  /** A light wooden knock (plank placed, box tapped). */
  knock() {
    this.tone(320, 180, 0.07, 0.25, 'triangle');
    this.noise(0.05, 900, 0.12);
  }

  /** A springy boing when a spring stretches or a wheel bounces. */
  boing() {
    this.tone(180, 620, 0.16, 0.22, 'sine');
    this.tone(360, 90, 0.2, 0.12, 'triangle', 0.02);
  }

  /** A bright ding when a target star is knocked down. */
  ding() {
    this.tone(880, 880, 0.12, 0.3, 'sine');
    this.tone(1318, 1318, 0.2, 0.25, 'sine', 0.09);
  }

  /** A deep boom + rumble for a bomb. */
  boom() {
    this.noise(0.7, 240, 0.9);
    this.tone(160, 28, 0.6, 0.7);
    this.noise(0.35, 900, 0.35, 0.02);
  }

  /** A short fuse hiss before a bomb goes off. */
  fuse() {
    this.noise(0.5, 5200, 0.08);
  }

  /** A crunch when a body is smashed by the Break tool. */
  crunch() {
    this.noise(0.18, 700, 0.5);
    this.tone(220, 70, 0.16, 0.3, 'sawtooth');
  }

  /** A little two-note chime when a goal is cleared. */
  fanfare() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => this.tone(f, f, 0.22, 0.28, 'triangle', i * 0.11));
  }

  /** A soft click for UI buttons and tool picks. */
  click() {
    this.tone(700, 500, 0.05, 0.18, 'square');
  }
}
