export interface OrbitRing {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  tilt: number;
  speed: number;
  phase: number;
  accent: boolean;
}

export class OrbitalSystem {
  private rings: OrbitRing[] = [
    // Two calm, minimal orbital arcs framing left and right sides of the hero
    {
      cx: 0.14,
      cy: 0.56,
      rx: 0.22,
      ry: 0.085,
      tilt: -0.4,
      speed: 0.1,
      phase: 0.6,
      accent: false,
    },
    {
      cx: 0.86,
      cy: 0.44,
      rx: 0.21,
      ry: 0.08,
      tilt: 0.36,
      speed: -0.09,
      phase: 2.2,
      accent: true,
    },
  ];

  public drawOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    time: number,
    isDark: boolean,
    parallaxX: number,
    parallaxY: number,
    alphaScale: number,
    convergence: number
  ): void {
    if (alphaScale <= 0.01) return;

    const minDim = Math.min(width, height);
    const breath = 1 + Math.sin(time * 0.32) * 0.015;
    const strokeMain = isDark
      ? `rgba(226, 232, 240, ${0.09 * alphaScale})`
      : `rgba(0, 28, 85, ${0.09 * alphaScale})`;
    const strokeAccent = isDark
      ? `rgba(96, 165, 250, ${0.18 * alphaScale})`
      : `rgba(0, 28, 85, ${0.14 * alphaScale})`;

    ctx.save();
    ctx.lineWidth = 0.85;

    for (const ring of this.rings) {
      const cx =
        ring.cx * width + (0.5 * width - ring.cx * width) * convergence * 0.65 + parallaxX * 10;
      const cy =
        ring.cy * height + (0.5 * height - ring.cy * height) * convergence * 0.65 + parallaxY * 8;
      const rx = (ring.rx * width + minDim * 0.025) * breath * (1 - convergence * 0.3);
      const ry = (ring.ry * height + minDim * 0.02) * breath * (1 - convergence * 0.3);
      const tilt = ring.tilt;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = ring.accent ? strokeAccent : strokeMain;
      if (ring.accent) {
        ctx.setLineDash([3, 10]);
      } else {
        ctx.setLineDash([]);
      }
      ctx.stroke();

      // Single calm orbiting node per ring
      const theta = time * ring.speed + ring.phase;
      const nx = Math.cos(theta) * rx;
      const ny = Math.sin(theta) * ry;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = isDark
        ? `rgba(147, 197, 253, ${0.65 * alphaScale})`
        : `rgba(0, 28, 85, ${0.6 * alphaScale})`;
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}
