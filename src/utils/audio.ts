/**
 * Warm, musical Web Audio API synthesizer (zero external audio files).
 * Uses soft sine/triangle oscillators, smooth ADSR envelopes, low-pass filtering,
 * and pentatonic progressions — no harsh raw buzzing beeps!
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.72;

  setMuted(muted: boolean) {
    this.muted = muted;
    this.syncMasterGain();
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.syncMasterGain();
  }

  getVolume(): number {
    return this.volume;
  }

  private syncMasterGain() {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0.0001 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
  }

  private ensureContext(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || this.volume <= 0.001 || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0.0001 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.masterGain ? { ctx: this.ctx, out: this.masterGain } : null;
  }

  /**
   * Soft filtered note with smooth attack & exponential decay (marimba/chime feel).
   */
  private note(
    freq: number,
    duration: number,
    opts?: {
      type?: OscillatorType;
      gain?: number;
      delay?: number;
      endFreq?: number;
      cutoff?: number;
      attack?: number;
    }
  ) {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime + (opts?.delay ?? 0);
    const attack = opts?.attack ?? 0.012;
    const peak = opts?.gain ?? 0.14;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = opts?.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (opts?.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, opts.endFreq), now + duration);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts?.cutoff ?? 2800, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(out);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  /** Soft wooden/ceramic tactile UI tap */
  click() {
    this.note(520, 0.065, { type: 'sine', gain: 0.09, endFreq: 690, cutoff: 2400, attack: 0.006 });
  }

  /** Bright warm pentatonic coin chime */
  coin() {
    this.note(880, 0.11, { type: 'sine', gain: 0.11, cutoff: 3400 });
    this.note(1318.5, 0.18, { type: 'triangle', gain: 0.09, delay: 0.055, cutoff: 3200 });
  }

  /** Light bouncy jump whoosh */
  jump() {
    this.note(280, 0.16, { type: 'sine', gain: 0.12, endFreq: 580, cutoff: 2000 });
    this.note(420, 0.12, { type: 'triangle', gain: 0.06, delay: 0.02, endFreq: 760, cutoff: 2200 });
  }

  /** Airy breeze dash */
  dash() {
    this.note(480, 0.14, { type: 'triangle', gain: 0.1, endFreq: 210, cutoff: 1400 });
    this.note(760, 0.12, { type: 'sine', gain: 0.07, delay: 0.03, endFreq: 1080, cutoff: 2800 });
  }

  /** Escalating C-major pentatonic celebration chime */
  gateSmash(streak = 1) {
    const pent = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const base = pent[Math.min(Math.max(0, streak - 1), pent.length - 1)];
    this.note(base, 0.16, { type: 'triangle', gain: 0.12, cutoff: 2800 });
    this.note(base * 1.25, 0.22, { type: 'sine', gain: 0.12, delay: 0.065, cutoff: 3400 });
    this.note(base * 1.5, 0.28, { type: 'sine', gain: 0.11, delay: 0.13, cutoff: 3600 });
  }

  /** Pleasant warm Duolingo-inspired rising chime for correct answers */
  correct(streak = 1) {
    const pent = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const root = pent[Math.min(Math.max(0, streak - 1), pent.length - 1)];
    this.note(root, 0.15, { type: 'sine', gain: 0.14, cutoff: 3000 });
    this.note(root * 1.25, 0.22, { type: 'triangle', gain: 0.12, delay: 0.075, cutoff: 3200 });
  }

  /** Gentle muted low wooden thud (never harsh!) */
  wrong() {
    this.note(220, 0.16, { type: 'triangle', gain: 0.12, endFreq: 165, cutoff: 720 });
    this.note(165, 0.22, { type: 'sine', gain: 0.11, delay: 0.085, endFreq: 130, cutoff: 580 });
  }

  build() {
    this.note(349.23, 0.1, { type: 'triangle', gain: 0.11, cutoff: 1800 });
    this.note(523.25, 0.16, { type: 'sine', gain: 0.12, delay: 0.055, cutoff: 2600 });
  }

  upgrade() {
    this.note(440, 0.11, { type: 'sine', gain: 0.11 });
    this.note(554.37, 0.12, { type: 'sine', gain: 0.11, delay: 0.065 });
    this.note(659.25, 0.2, { type: 'triangle', gain: 0.12, delay: 0.13 });
  }

  levelUp() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) =>
      this.note(f, 0.28, { type: idx === 3 ? 'sine' : 'triangle', gain: 0.12, delay: idx * 0.08 })
    );
  }

  shoot(kind: 'archer' | 'ice' | 'cannon' | 'lightning' | 'bolt') {
    if (kind === 'archer') {
      this.note(720, 0.06, { type: 'triangle', gain: 0.055, endFreq: 390, cutoff: 2200 });
    } else if (kind === 'ice') {
      this.note(860, 0.11, { type: 'sine', gain: 0.065, endFreq: 520, cutoff: 3200 });
    } else if (kind === 'cannon') {
      this.note(165, 0.2, { type: 'triangle', gain: 0.15, endFreq: 52, cutoff: 420 });
    } else if (kind === 'bolt') {
      this.note(620, 0.075, { type: 'sine', gain: 0.065, endFreq: 400, cutoff: 2400 });
    } else {
      this.note(920, 0.1, { type: 'triangle', gain: 0.075, endFreq: 420, cutoff: 2400 });
    }
  }

  /** Deep warm low-pass filtered impact boom */
  meteor() {
    this.note(190, 0.38, { type: 'triangle', gain: 0.18, endFreq: 42, cutoff: 380 });
    this.note(110, 0.45, { type: 'sine', gain: 0.16, delay: 0.06, endFreq: 34, cutoff: 260 });
  }

  hitEnemy(crit = false) {
    if (crit) {
      this.note(587.33, 0.12, { type: 'triangle', gain: 0.14, endFreq: 880, cutoff: 3000 });
      this.note(1174.66, 0.22, { type: 'sine', gain: 0.12, delay: 0.06, cutoff: 3800 });
    } else {
      this.note(390, 0.1, { type: 'triangle', gain: 0.1, endFreq: 220, cutoff: 1400 });
    }
  }

  shield() {
    this.note(440, 0.16, { type: 'sine', gain: 0.11, endFreq: 587.33, cutoff: 2400 });
    this.note(659.25, 0.22, { type: 'triangle', gain: 0.1, delay: 0.06, cutoff: 2600 });
  }

  heal() {
    this.note(523.25, 0.18, { type: 'sine', gain: 0.11 });
    this.note(659.25, 0.2, { type: 'sine', gain: 0.11, delay: 0.08 });
    this.note(783.99, 0.28, { type: 'sine', gain: 0.12, delay: 0.16 });
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) =>
      this.note(n, 0.32, { type: 'triangle', gain: 0.13, delay: idx * 0.1 })
    );
  }

  defeat() {
    const notes = [392.0, 349.23, 329.63, 261.63];
    notes.forEach((n, idx) =>
      this.note(n, 0.28, { type: 'sine', gain: 0.11, delay: idx * 0.12, cutoff: 1200 })
    );
  }

  /** Crisp wooden board tap for Chess move */
  chessMove() {
    this.note(260, 0.055, { type: 'triangle', gain: 0.12, endFreq: 160, cutoff: 950, attack: 0.004 });
    this.note(420, 0.04, { type: 'sine', gain: 0.06, delay: 0.012, endFreq: 280, cutoff: 1400, attack: 0.004 });
  }

  /** Deeper resonant tap for Chess capture / check */
  chessCapture() {
    this.note(210, 0.09, { type: 'triangle', gain: 0.16, endFreq: 95, cutoff: 760, attack: 0.004 });
    this.note(520, 0.07, { type: 'sine', gain: 0.08, delay: 0.018, endFreq: 310, cutoff: 1600 });
  }

  /** Soft ceramic tile flip for Wordle */
  tileFlip(idx = 0) {
    this.note(440 + idx * 48, 0.07, { type: 'sine', gain: 0.075, endFreq: 520 + idx * 55, cutoff: 2600 });
  }

  /** Crisp mechanical switch / wire snip for Vault Defuse */
  wireCut() {
    this.note(980, 0.055, { type: 'triangle', gain: 0.1, endFreq: 420, cutoff: 2600, attack: 0.003 });
    this.note(620, 0.07, { type: 'sine', gain: 0.07, delay: 0.03, endFreq: 310, cutoff: 1800 });
  }

  /** Bright sci-fi harmonic bounce for Laser Golf */
  laserFire() {
    this.note(740, 0.16, { type: 'sine', gain: 0.11, endFreq: 1280, cutoff: 3400 });
    this.note(520, 0.14, { type: 'triangle', gain: 0.07, delay: 0.025, endFreq: 940, cutoff: 2800 });
  }

  /** Soft sparkling mirror ricochet */
  ricochet(bounceIdx = 0) {
    const f = 660 + Math.min(bounceIdx, 5) * 140;
    this.note(f, 0.11, { type: 'sine', gain: 0.1, endFreq: f * 1.18, cutoff: 3400 });
  }

  /** Liquid cauldron bubble pop for Science Alchemy */
  bubble() {
    this.note(310, 0.085, { type: 'sine', gain: 0.09, endFreq: 640, cutoff: 2200, attack: 0.006 });
    this.note(480, 0.07, { type: 'sine', gain: 0.06, delay: 0.045, endFreq: 860, cutoff: 2600 });
  }

  /** Magical warm arpeggio when discovering a new Science Alchemy item */
  alchemyDiscover() {
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
    chord.forEach((f, i) =>
      this.note(f, 0.24, { type: i % 2 === 0 ? 'sine' : 'triangle', gain: 0.1, delay: i * 0.065, cutoff: 3600 })
    );
  }
}

export const sfx = new SoundEngine();
