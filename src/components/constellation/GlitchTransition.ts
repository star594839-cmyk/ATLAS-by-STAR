import { PatternState } from '../../types/atlas';

export interface GlitchStateSnapshot {
  from: PatternState;
  to: PatternState;
  progress: number; // 0 to 1
  active: boolean;
}

const DEFAULT_CYCLE: PatternState[] = [
  'constellation',
  'orbital',
  'satellite',
  'rocket',
  'network',
];

export function hash2D(a: number, b: number, seed = 42): number {
  let n = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

export class GlitchTransition {
  public current: PatternState = 'constellation';
  public target: PatternState = 'constellation';
  public progress = 1; // 1 = settled
  private duration = 1.9; // seconds for dot-by-dot glitch dissolve
  private holdElapsed = 0;
  private holdDuration = 7.4; // seconds before auto-advancing
  private autoCycleEnabled = true;

  public setAutoCycle(enabled: boolean): void {
    this.autoCycleEnabled = enabled;
  }

  public trigger(next: PatternState, duration = 1.9): void {
    if (next === this.target && this.progress < 1) return;
    if (next === this.current && this.progress >= 1) return;
    this.current = this.target;
    this.target = next;
    this.progress = 0;
    this.duration = duration;
    this.holdElapsed = 0;
  }

  public forceInstant(state: PatternState): void {
    this.current = state;
    this.target = state;
    this.progress = 1;
    this.holdElapsed = 0;
  }

  public update(dt: number, paused = false): void {
    if (paused) return;

    if (this.progress < 1) {
      this.progress = Math.min(1, this.progress + dt / this.duration);
      if (this.progress >= 1) {
        this.current = this.target;
        this.holdElapsed = 0;
      }
      return;
    }

    if (this.autoCycleEnabled && this.current !== 'india') {
      this.holdElapsed += dt;
      if (this.holdElapsed >= this.holdDuration) {
        const idx = DEFAULT_CYCLE.indexOf(this.current);
        const nextIdx = (idx + 1) % DEFAULT_CYCLE.length;
        this.trigger(DEFAULT_CYCLE[nextIdx], 1.95);
      }
    }
  }

  public getSnapshot(): GlitchStateSnapshot {
    return {
      from: this.current,
      to: this.target,
      progress: this.progress,
      active: this.progress < 1,
    };
  }

  /**
   * Computes deterministic per-dot glitch dissolve transform for horizontal scanline LEDs.
   * Phases: break apart -> flicker -> horizontal scatter -> particle fade -> reform.
   */
  public evaluateDot(
    gx: number,
    gy: number,
    fromVal: number,
    toVal: number,
    time: number
  ): { intensity: number; offsetX: number; flicker: number } {
    if (this.progress >= 1) {
      return { intensity: toVal, offsetX: 0, flicker: 1 };
    }

    const p = this.progress;
    // Row-band + seeded noise threshold creates a sweeping horizontal glitch dissolve
    const rowJitter = hash2D(0, gy, 19);
    const cellNoise = hash2D(gx, gy, 73);
    const threshold = rowJitter * 0.45 + cellNoise * 0.35 + 0.1;

    // Normalized local phase for this dot across the transition window
    const localStart = threshold * 0.42;
    const localEnd = localStart + 0.48;
    const localP = Math.max(0, Math.min(1, (p - localStart) / (localEnd - localStart)));

    // Smooth ease-in-out
    const smooth = localP * localP * (3 - 2 * localP);

    // Peak horizontal scatter happens mid-transition
    const scatterBell = Math.sin(localP * Math.PI);
    const direction = cellNoise > 0.5 ? 1 : -1;
    const rowBandBurst = rowJitter > 0.72 ? 2.4 : 1.0;
    const offsetX =
      direction * scatterBell * scatterBell * (14 + cellNoise * 38) * rowBandBurst;

    // Controlled flicker strictly during the dissolve band
    let flicker = 1;
    if (localP > 0.08 && localP < 0.92 && Math.abs(fromVal - toVal) > 0.15) {
      const f = Math.sin(time * 42 + gx * 0.7 + gy * 1.9);
      if (f < -0.55) {
        flicker = 0.25;
      } else if (f > 0.75) {
        flicker = 1.25;
      }
    }

    // Dissolve dips slightly near midpoint before reforming cleanly into target
    const dissolveDip = 1 - scatterBell * 0.32;
    const intensity = (fromVal * (1 - smooth) + toVal * smooth) * dissolveDip;

    return { intensity, offsetX, flicker };
  }
}
