/**
 * Zero-asset Web Audio API synthesizer for crisp 3D game sound effects.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.08,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.tone(540, 0.055, 'triangle', 0.05, 0, 680);
  }

  coin() {
    this.tone(988, 0.07, 'sine', 0.06, 0);
    this.tone(1318, 0.11, 'sine', 0.06, 0.055);
  }

  jump() {
    this.tone(240, 0.14, 'triangle', 0.075, 0, 560);
  }

  dash() {
    this.tone(420, 0.12, 'sawtooth', 0.055, 0, 140);
    this.tone(720, 0.08, 'sine', 0.04, 0.03, 980);
  }

  gateSmash(streak = 1) {
    const boost = Math.min(streak, 6) * 35;
    this.tone(440 + boost, 0.09, 'triangle', 0.08, 0);
    this.tone(660 + boost, 0.12, 'triangle', 0.08, 0.06);
    this.tone(880 + boost, 0.18, 'sine', 0.085, 0.11);
  }

  correct(streak = 1) {
    const base = Math.min(520 + streak * 32, 780);
    this.tone(base, 0.09, 'triangle', 0.08, 0);
    this.tone(base * 1.25, 0.14, 'triangle', 0.085, 0.065);
  }

  wrong() {
    this.tone(240, 0.14, 'sawtooth', 0.065, 0, 155);
    this.tone(175, 0.18, 'sawtooth', 0.055, 0.09, 120);
  }

  build() {
    this.tone(330, 0.07, 'square', 0.05, 0);
    this.tone(494, 0.1, 'triangle', 0.07, 0.05);
  }

  upgrade() {
    this.tone(440, 0.08, 'triangle', 0.07, 0);
    this.tone(554, 0.08, 'triangle', 0.07, 0.06);
    this.tone(659, 0.14, 'triangle', 0.08, 0.12);
  }

  levelUp() {
    this.tone(523, 0.09, 'triangle', 0.08, 0);
    this.tone(659, 0.09, 'triangle', 0.08, 0.07);
    this.tone(784, 0.11, 'triangle', 0.085, 0.14);
    this.tone(1046, 0.22, 'sine', 0.09, 0.22);
  }

  shoot(kind: 'archer' | 'ice' | 'cannon' | 'lightning' | 'bolt') {
    if (kind === 'archer') this.tone(780, 0.055, 'triangle', 0.032, 0, 420);
    else if (kind === 'ice') this.tone(640, 0.09, 'sine', 0.038, 0, 320);
    else if (kind === 'cannon') this.tone(175, 0.15, 'sawtooth', 0.065, 0, 68);
    else if (kind === 'bolt') this.tone(620, 0.06, 'triangle', 0.03, 0, 360);
    else this.tone(920, 0.085, 'sawtooth', 0.045, 0, 310);
  }

  meteor() {
    this.tone(240, 0.34, 'sawtooth', 0.1, 0, 52);
    this.tone(120, 0.4, 'square', 0.075, 0.07, 36);
  }

  hitEnemy(crit = false) {
    this.tone(crit ? 680 : 460, 0.07, 'triangle', 0.055, 0, crit ? 920 : 280);
  }

  victory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => this.tone(n, 0.2, 'triangle', 0.09, idx * 0.095));
  }

  defeat() {
    const notes = [392, 349, 311, 261];
    notes.forEach((n, idx) => this.tone(n, 0.22, 'sawtooth', 0.06, idx * 0.11));
  }
}

export const sfx = new SoundEngine();
