import { PatternState } from '../../types/atlas';
import { DotMatrixRenderer, snapDotSize } from './DotMatrixRenderer';
import { GlitchTransition, hash2D } from './GlitchTransition';
import { OrbitalSystem } from './OrbitalSystem';

interface GridDot {
  gx: number;
  gy: number;
  nx: number;
  ny: number;
  phase: number;
  depth: number;
  fromVal: number;
  toVal: number;
  fromAccent: boolean;
  toAccent: boolean;
}

interface RippleWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
}

export interface EngineRenderOptions {
  isDark: boolean;
  reducedMotion: boolean;
  intensity: number;
  quietZoneStrength: number;
}

export class ParticleEngine {
  private dots: GridDot[] = [];
  private renderer = new DotMatrixRenderer();
  private orbitals = new OrbitalSystem();
  private transition = new GlitchTransition();
  private ripples: RippleWave[] = [];

  private width = 0;
  private height = 0;
  private cellSpacing = 20;
  private time = 0;

  private pointerX = 0.5;
  private pointerY = 0.5;
  private pointerActive = false;
  private smoothPX = 0;
  private smoothPY = 0;

  private convergence = 0;
  private convergenceTarget = 0;
  private onPatternChange?: (state: PatternState) => void;

  constructor(onPatternChange?: (state: PatternState) => void) {
    this.onPatternChange = onPatternChange;
    // Calm single constellation state by default (no frantic auto-cycling glitch loops)
    this.transition.setAutoCycle(false);
    this.transition.forceInstant('constellation');
  }

  public setAutoCycle(_enabled: boolean): void {
    // Keep hero calm and minimal without noisy automatic pattern swaps
    this.transition.setAutoCycle(false);
  }

  public getCurrentPattern(): PatternState {
    return this.transition.target;
  }

  public setPattern(state: PatternState, duration = 0.9, instant = false): void {
    if (instant) {
      this.transition.forceInstant(state);
    } else {
      this.transition.trigger(state, duration);
    }
    this.refreshTargetSamples(instant);
    this.onPatternChange?.(state);
  }

  public triggerExploreConvergence(): void {
    this.convergenceTarget = 1;
    this.transition.trigger('india', 0.95);
    this.refreshTargetSamples(false);
    this.onPatternChange?.('india');
  }

  public resetFromConvergence(): void {
    this.convergenceTarget = 0;
    this.convergence = 0;
    this.transition.forceInstant('constellation');
    this.refreshTargetSamples(true);
    this.onPatternChange?.('constellation');
  }

  public setPointer(x: number, y: number, active: boolean): void {
    if (this.width <= 0 || this.height <= 0) return;
    this.pointerX = Math.max(0, Math.min(1, x / this.width));
    this.pointerY = Math.max(0, Math.min(1, y / this.height));
    this.pointerActive = active;
  }

  public addRipple(x: number, y: number): void {
    if (this.ripples.length >= 2) this.ripples.shift();
    this.ripples.push({
      x,
      y,
      radius: 0,
      maxRadius: Math.min(Math.max(this.width, this.height) * 0.24, 220),
      life: 1,
    });
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    // Airy, minimalist scanline spacing for a calmer aesthetic & effortless performance
    if (width >= 1200) {
      this.cellSpacing = 20;
    } else if (width >= 768) {
      this.cellSpacing = 24;
    } else {
      this.cellSpacing = 28;
    }

    const cols = Math.ceil(this.width / this.cellSpacing) + 2;
    const rows = Math.ceil(this.height / this.cellSpacing) + 2;

    this.dots = [];
    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const nx = (gx * this.cellSpacing) / this.width;
        const ny = (gy * this.cellSpacing) / this.height;
        const seed = hash2D(gx, gy, 17);
        this.dots.push({
          gx,
          gy,
          nx,
          ny,
          phase: seed * Math.PI * 2,
          depth: 0.4 + seed * 0.6,
          fromVal: 0,
          toVal: 0,
          fromAccent: false,
          toAccent: false,
        });
      }
    }

    this.refreshTargetSamples(true);
  }

  private refreshTargetSamples(initializeBoth = false): void {
    if (this.width <= 0 || this.height <= 0) return;
    const aspect = this.width / this.height;
    const snap = this.transition.getSnapshot();
    const qStrength = this.convergenceTarget > 0.5 ? 0 : 0.94;

    for (let i = 0; i < this.dots.length; i++) {
      const dot = this.dots[i];
      if (initializeBoth) {
        const sTo = this.renderer.samplePattern(
          snap.to,
          dot.nx,
          dot.ny,
          aspect,
          0,
          dot.gx,
          dot.gy,
          qStrength
        );
        dot.fromVal = sTo.intensity;
        dot.fromAccent = sTo.accent;
        dot.toVal = sTo.intensity;
        dot.toAccent = sTo.accent;
      } else {
        dot.fromVal = dot.toVal;
        dot.fromAccent = dot.toAccent;
        const sTo = this.renderer.samplePattern(
          snap.to,
          dot.nx,
          dot.ny,
          aspect,
          0,
          dot.gx,
          dot.gy,
          qStrength
        );
        dot.toVal = sTo.intensity;
        dot.toAccent = sTo.accent;
      }
    }
  }

  public step(dt: number, options: EngineRenderOptions): void {
    const safeDt = Math.min(dt, 0.05);
    if (!options.reducedMotion) {
      this.time += safeDt;
      this.transition.update(safeDt, false);
    }

    const targetPX = this.pointerActive ? this.pointerX - 0.5 : 0;
    const targetPY = this.pointerActive ? this.pointerY - 0.5 : 0;
    this.smoothPX += (targetPX - this.smoothPX) * Math.min(1, safeDt * 3.5);
    this.smoothPY += (targetPY - this.smoothPY) * Math.min(1, safeDt * 3.5);

    this.convergence += (this.convergenceTarget - this.convergence) * Math.min(1, safeDt * 3.6);

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += safeDt * 210;
      r.life = Math.max(0, 1 - r.radius / r.maxRadius);
      if (r.life <= 0) this.ripples.splice(i, 1);
    }
  }

  public render(ctx: CanvasRenderingContext2D, options: EngineRenderOptions): void {
    const { width, height } = this;
    if (width <= 0 || height <= 0) return;

    ctx.clearRect(0, 0, width, height);

    const { isDark, reducedMotion, intensity } = options;

    // 1. Minimal horizontal scanline guides
    ctx.save();
    ctx.strokeStyle = isDark
      ? `rgba(226, 232, 240, ${0.02 * intensity})`
      : `rgba(0, 28, 85, ${0.024 * intensity})`;
    ctx.lineWidth = 0.7;
    const ruleStep = this.cellSpacing * 4;
    ctx.beginPath();
    for (let y = ruleStep * 0.5; y < height; y += ruleStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.restore();

    // 2. Two serene orbital arcs framing the quiet center
    this.orbitals.drawOverlay(
      ctx,
      width,
      height,
      this.time,
      isDark,
      this.smoothPX,
      this.smoothPY,
      intensity,
      this.convergence
    );

    // 3. Calm horizontal scanline dot-matrix field (no glitch scatter, gentle breathing)
    const snap = this.transition.getSnapshot();
    const pointerPxX = this.pointerX * width;
    const pointerPxY = this.pointerY * height;
    const dotColorRGB = isDark ? '228, 234, 244' : '11, 14, 20';
    const accentColorRGB = isDark ? '96, 165, 250' : '0, 28, 85';
    const maxScale = width < 768 ? 0.72 : 0.85;
    const p = snap.progress;
    const smoothP = p * p * (3 - 2 * p);

    for (let i = 0; i < this.dots.length; i++) {
      const dot = this.dots[i];

      const baseVal = dot.fromVal * (1 - smoothP) + dot.toVal * smoothP;
      const breath = reducedMotion
        ? 0
        : Math.sin(this.time * 0.55 + dot.phase) * 0.04;

      let drawX =
        dot.gx * this.cellSpacing +
        this.smoothPX * dot.depth * 8 * (1 - this.convergence * 0.65);
      let drawY =
        dot.gy * this.cellSpacing +
        this.smoothPY * dot.depth * 6 * (1 - this.convergence * 0.65);

      if (this.convergence > 0.01 && snap.to !== 'india') {
        drawX += (width * 0.5 - drawX) * this.convergence * 0.35;
        drawY += (height * 0.5 - drawY) * this.convergence * 0.35;
      }

      let dotIntensity = (baseVal + breath) * intensity * 0.78;
      let isAccent =
        (dot.toAccent && smoothP > 0.4) || (dot.fromAccent && smoothP <= 0.4);

      if (this.pointerActive && !reducedMotion) {
        const dist = Math.hypot(drawX - pointerPxX, drawY - pointerPxY);
        if (dist < 110) {
          const glow = (1 - dist / 110) * 0.34;
          dotIntensity += glow;
          if (glow > 0.16) isAccent = true;
        }
      }

      for (let r = 0; r < this.ripples.length; r++) {
        const wave = this.ripples[r];
        const band = Math.abs(Math.hypot(drawX - wave.x, drawY - wave.y) - wave.radius);
        if (band < 26) {
          const boost = (1 - band / 26) * wave.life * 0.5;
          dotIntensity += boost;
          if (boost > 0.18) isAccent = true;
        }
      }

      const clamped = Math.max(0, Math.min(1, dotIntensity));
      const radius = snapDotSize(clamped, maxScale);
      if (radius <= 0.1) continue;

      const alpha = Math.min(0.76, 0.1 + clamped * 0.62);
      ctx.beginPath();
      ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
      ctx.fillStyle = isAccent
        ? `rgba(${accentColorRGB}, ${alpha})`
        : `rgba(${dotColorRGB}, ${alpha})`;
      ctx.fill();
    }

    // 4. Single understated expanding ripple circle on click
    for (let i = 0; i < this.ripples.length; i++) {
      const wave = this.ripples[i];
      ctx.save();
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
      ctx.strokeStyle = isDark
        ? `rgba(96, 165, 250, ${wave.life * 0.22})`
        : `rgba(0, 28, 85, ${wave.life * 0.2})`;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }
  }

  public renderDeterministicFrame(
    ctx: CanvasRenderingContext2D,
    pattern: PatternState,
    timeSec: number,
    options: EngineRenderOptions
  ): void {
    this.time = timeSec;
    this.transition.forceInstant(pattern);
    this.refreshTargetSamples(true);
    this.render(ctx, options);
  }
}
