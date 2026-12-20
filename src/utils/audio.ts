// Lightweight Web Audio API sound synthesizer — zero external audio files required.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.08,
    endFreq?: number,
    delay = 0
  ) {
    const ctx = this.getContext();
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
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  correct(streak = 1) {
    const boost = Math.min(streak - 1, 6) * 28;
    this.playTone(523.25 + boost, 0.11, 'triangle', 0.09, undefined, 0);
    this.playTone(659.25 + boost, 0.16, 'triangle', 0.09, undefined, 0.06);
  }

  wrong() {
    this.playTone(195, 0.16, 'sawtooth', 0.06, 130, 0);
    this.playTone(150, 0.22, 'square', 0.04, 105, 0.09);
  }

  shoot(kind: 'archer' | 'ice' | 'cannon' | 'lightning') {
    if (kind === 'archer') {
      this.playTone(840, 0.055, 'triangle', 0.028, 420);
    } else if (kind === 'ice') {
      this.playTone(1040, 0.09, 'sine', 0.025, 640);
    } else if (kind === 'cannon') {
      this.playTone(170, 0.13, 'sawtooth', 0.045, 65);
    } else {
      this.playTone(920, 0.08, 'sawtooth', 0.03, 360);
    }
  }

  meteor() {
    this.playTone(260, 0.35, 'sawtooth', 0.08, 55, 0);
    this.playTone(140, 0.42, 'square', 0.06, 42, 0.12);
  }

  chest() {
    this.playTone(587.33, 0.1, 'triangle', 0.08, undefined, 0);
    this.playTone(739.99, 0.1, 'triangle', 0.08, undefined, 0.07);
    this.playTone(880, 0.2, 'triangle', 0.09, undefined, 0.14);
  }

  build() {
    this.playTone(300, 0.08, 'triangle', 0.07, 440, 0);
    this.playTone(440, 0.1, 'triangle', 0.06, 560, 0.05);
  }

  upgrade() {
    this.playTone(440, 0.09, 'triangle', 0.07, undefined, 0);
    this.playTone(554.37, 0.09, 'triangle', 0.07, undefined, 0.05);
    this.playTone(659.25, 0.18, 'triangle', 0.08, undefined, 0.1);
  }

  waveStart() {
    this.playTone(220, 0.18, 'sawtooth', 0.045, 293.66, 0);
    this.playTone(293.66, 0.26, 'triangle', 0.05, 329.63, 0.12);
  }

  enemyLeak() {
    this.playTone(150, 0.2, 'sawtooth', 0.06, 85);
  }

  hitBoss(isCrit: boolean) {
    if (isCrit) {
      this.playTone(660, 0.09, 'sawtooth', 0.07, 990, 0);
      this.playTone(880, 0.16, 'triangle', 0.08, 1200, 0.05);
    } else {
      this.playTone(280, 0.09, 'square', 0.05, 160);
    }
  }

  victory() {
    this.playTone(523.25, 0.14, 'triangle', 0.08, undefined, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.08, undefined, 0.1);
    this.playTone(783.99, 0.14, 'triangle', 0.08, undefined, 0.2);
    this.playTone(1046.5, 0.34, 'triangle', 0.09, undefined, 0.32);
  }

  defeat() {
    this.playTone(311.13, 0.2, 'triangle', 0.07, 290, 0);
    this.playTone(277.18, 0.2, 'triangle', 0.07, 250, 0.16);
    this.playTone(220, 0.38, 'sawtooth', 0.05, 175, 0.32);
  }

  click() {
    this.playTone(620, 0.04, 'sine', 0.025, 500);
  }
}

export const sfx = new SoundEngine();
