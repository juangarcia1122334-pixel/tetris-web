import { loadAudioPrefs } from "./audioPrefs";

/**
 * Procedural retro chiptune SFX + BGM (original, not licensed Tetris audio).
 */
class GameAudio {
  private ctx: AudioContext | null = null;
  private bgmInterval: ReturnType<typeof setInterval> | null = null;
  private bgmStep = 0;
  private lastPlaceAt = 0;
  private lastGameOverAt = 0;

  resume(): void {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  private getCtx(): AudioContext | null {
    return this.ctx;
  }

  /** Simple square / triangle blip with AD envelope. */
  private tone(
    freq: number,
    start: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    out: AudioNode
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    const eps = 0.0001;
    g.gain.setValueAtTime(eps, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(peakGain, eps), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(eps, t0 + duration);
    osc.connect(g).connect(out);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  /** Piece locks with no line clear — chunky 8-bit “set down” click. */
  private playPiecePlaced(): void {
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    if (now - this.lastPlaceAt < 70) return;
    this.lastPlaceAt = now;
    const ctx = this.getCtx();
    if (!ctx) return;
    const dest = ctx.destination;
    this.tone(155, 0, 0.04, "square", 0.11, dest);
    this.tone(98, 0.018, 0.055, "square", 0.09, dest);
    this.tone(620, 0.04, 0.022, "square", 0.055, dest);
  }

  /** Escalating clears: 1 < 2 < 3 < Tetris in pitch, length, and loudness. */
  private playLineClears(clearedLines: number): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const dest = ctx.destination;

    if (clearedLines === 1) {
      this.tone(523, 0, 0.09, "square", 0.09, dest);
      this.tone(659, 0.06, 0.1, "square", 0.1, dest);
      return;
    }
    if (clearedLines === 2) {
      this.tone(392, 0, 0.08, "square", 0.095, dest);
      this.tone(523, 0.08, 0.1, "square", 0.11, dest);
      this.tone(659, 0.16, 0.12, "square", 0.12, dest);
      return;
    }
    if (clearedLines === 3) {
      this.tone(330, 0, 0.08, "square", 0.1, dest);
      this.tone(415, 0.08, 0.09, "square", 0.11, dest);
      this.tone(523, 0.16, 0.1, "square", 0.12, dest);
      this.tone(659, 0.24, 0.14, "square", 0.14, dest);
      this.tone(784, 0.36, 0.16, "square", 0.13, dest);
      return;
    }

    const peak = 0.11;
    const seq = [523, 659, 784, 988, 1175, 1318];
    seq.forEach((f, i) => {
      this.tone(f, i * 0.065, 0.16, "square", peak + i * 0.008, dest);
    });
    this.tone(1046, 0.45, 0.18, "square", 0.09, dest);
    this.tone(1318, 0.45, 0.18, "square", 0.08, dest);
    this.tone(1568, 0.45, 0.22, "square", 0.075, dest);
    this.tone(784, 0.62, 0.28, "square", 0.07, dest);
    this.tone(523, 0.62, 0.35, "square", 0.065, dest);
  }

  playLockOrClear(clearedLines: number): void {
    if (!loadAudioPrefs().sfxEnabled) return;
    this.resume();
    const ctx = this.getCtx();
    if (!ctx) return;

    if (clearedLines <= 0) {
      this.playPiecePlaced();
      return;
    }
    this.playLineClears(clearedLines);
  }

  playRotate(): void {
    if (!loadAudioPrefs().sfxEnabled) return;
    this.resume();
    const ctx = this.getCtx();
    if (!ctx) return;
    this.tone(740, 0, 0.035, "square", 0.045, ctx.destination);
  }

  playHold(): void {
    if (!loadAudioPrefs().sfxEnabled) return;
    this.resume();
    const ctx = this.getCtx();
    if (!ctx) return;
    this.tone(440, 0, 0.04, "triangle", 0.052, ctx.destination);
    this.tone(554, 0.045, 0.048, "triangle", 0.045, ctx.destination);
  }

  playGameOver(): void {
    this.stopBgm();
    if (!loadAudioPrefs().sfxEnabled) return;
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    if (now - this.lastGameOverAt < 450) return;
    this.lastGameOverAt = now;
    this.resume();
    const ctx = this.getCtx();
    if (!ctx) return;
    const dest = ctx.destination;
    [349, 311, 277, 247, 220].forEach((f, i) => {
      this.tone(f, i * 0.1, 0.16, "sawtooth", 0.07, dest);
    });
  }

  /**
   * Faster arpeggiated square + gritty bass — C64 / Game Boy pocket-radio vibe.
   */
  startBgm(): void {
    if (!loadAudioPrefs().musicEnabled) return;
    this.resume();
    const ctx = this.getCtx();
    if (!ctx) return;
    this.stopBgm();

    const lead = [
      523, 659, 784, 659, 523, 494, 587, 494, 392, 494, 523, 587, 659, 784, 880, 784, 659, 587, 523, 494, 440, 392,
      784, 880, 988, 880, 784, 659, 587, 523, 494, 523, 587, 659,
    ];
    const bass = [65, 65, 82, 65, 73, 65, 82, 73, 49, 55, 62, 55];

    this.bgmInterval = window.setInterval(() => {
      if (!loadAudioPrefs().musicEnabled) {
        this.stopBgm();
        return;
      }
      const c = this.getCtx();
      if (!c || c.state !== "running") return;

      const f = lead[this.bgmStep % lead.length];
      const bf = bass[Math.floor(this.bgmStep / 3) % bass.length];
      this.bgmStep++;

      this.tone(f, 0, 0.14, "square", 0.048, c.destination);
      this.tone(f * 2, 0, 0.1, "square", 0.012, c.destination);
      this.tone(bf, 0, 0.2, "sawtooth", 0.022, c.destination);
    }, 152);
  }

  stopBgm(): void {
    if (this.bgmInterval !== null) {
      window.clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
    this.bgmStep = 0;
  }
}

export const gameAudio = new GameAudio();
