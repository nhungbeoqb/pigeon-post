// Pip's Last Round — every sound is synthesized with WebAudio.
// One clear job: tiny bleeps and chirps, no audio files, no network.
// The context is created on the first user gesture (browsers demand it).

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Call from any key/click handler; safe to call repeatedly. */
  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  // One short oscillator note: frequency, seconds, shape, volume.
  note(freq, dur, type = 'sine', vol = 0.16, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // A note that slides from one pitch to another (whooshes, thuds).
  slide(from, to, dur, type = 'sine', vol = 0.18) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  collect() { this.note(880, 0.09, 'sine', 0.18); this.note(1318, 0.12, 'sine', 0.14, 0.06); }
  deliver(combo) {
    // The arpeggio climbs with the combo, so a hot streak sounds hot.
    const base = 523 * Math.pow(1.059, Math.min(combo, 8));
    this.note(base, 0.1, 'triangle', 0.18);
    this.note(base * 1.25, 0.1, 'triangle', 0.16, 0.07);
    this.note(base * 1.5, 0.16, 'triangle', 0.16, 0.14);
  }
  hit() { this.slide(220, 55, 0.35, 'sawtooth', 0.2); this.slide(110, 40, 0.3, 'square', 0.12); }
  nearMiss() { this.slide(1400, 2100, 0.12, 'sine', 0.08); }
  powerup() { this.note(660, 0.08, 'sine', 0.15); this.note(990, 0.14, 'sine', 0.15, 0.07); }
  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => this.note(f, 0.16, 'triangle', 0.17, i * 0.09));
  }
  gameOver() { [392, 330, 262, 196].forEach((f, i) => this.note(f, 0.22, 'triangle', 0.16, i * 0.14)); }
  click() { this.note(1200, 0.05, 'square', 0.07); }
  flap() { this.slide(300, 520, 0.08, 'sine', 0.05); }
}
