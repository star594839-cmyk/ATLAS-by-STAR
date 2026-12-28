import { useEffect, useRef } from 'react';
import { PatternState } from '../../types/atlas';
import { ParticleEngine } from './ParticleEngine';

export interface LivingConstellationHandle {
  setPattern: (state: PatternState, duration?: number) => void;
  triggerExploreConvergence: () => void;
  resetFromConvergence: () => void;
  triggerRipple: (x: number, y: number) => void;
}

interface LivingConstellationCanvasProps {
  isDark: boolean;
  intensity?: number; // 1 = hero, 0.25 = inner platform
  quietZoneStrength?: number;
  autoCycle?: boolean;
  activePattern?: PatternState;
  onPatternChange?: (state: PatternState) => void;
  engineRef?: React.MutableRefObject<LivingConstellationHandle | null>;
  className?: string;
}

declare global {
  interface Window {
    __STAR_ATLAS_DEBUG__?: {
      renderFrame: (pattern: PatternState, timeSec?: number) => void;
      setPattern: (pattern: PatternState) => void;
    };
  }
}

export function LivingConstellationCanvas({
  isDark,
  intensity = 1,
  quietZoneStrength = 0.92,
  autoCycle = true,
  activePattern,
  onPatternChange,
  engineRef,
  className = '',
}: LivingConstellationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const particleEngineRef = useRef<ParticleEngine | null>(null);
  const optionsRef = useRef({
    isDark,
    intensity,
    quietZoneStrength,
    reducedMotion: false,
  });
  const onPatternChangeRef = useRef(onPatternChange);

  useEffect(() => {
    onPatternChangeRef.current = onPatternChange;
  }, [onPatternChange]);

  useEffect(() => {
    optionsRef.current.isDark = isDark;
    optionsRef.current.intensity = intensity;
    optionsRef.current.quietZoneStrength = quietZoneStrength;
  }, [isDark, intensity, quietZoneStrength]);

  useEffect(() => {
    if (!particleEngineRef.current) return;
    particleEngineRef.current.setAutoCycle(autoCycle);
  }, [autoCycle]);

  useEffect(() => {
    if (!activePattern || !particleEngineRef.current) return;
    if (particleEngineRef.current.getCurrentPattern() !== activePattern) {
      particleEngineRef.current.setPattern(activePattern, 1.85);
    }
  }, [activePattern]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const engine = new ParticleEngine((next) => {
      onPatternChangeRef.current?.(next);
    });
    engine.setAutoCycle(autoCycle);
    if (activePattern) {
      engine.setPattern(activePattern, 0, true);
    }
    particleEngineRef.current = engine;

    if (engineRef) {
      engineRef.current = {
        setPattern: (state, duration = 1.85) => engine.setPattern(state, duration),
        triggerExploreConvergence: () => engine.triggerExploreConvergence(),
        resetFromConvergence: () => engine.resetFromConvergence(),
        triggerRipple: (x, y) => engine.addRipple(x, y),
      };
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    optionsRef.current.reducedMotion = motionQuery.matches;

    const handleMotionChange = (e: MediaQueryListEvent) => {
      optionsRef.current.reducedMotion = e.matches;
    };
    motionQuery.addEventListener('change', handleMotionChange);

    let viewW = 0;
    let viewH = 0;
    let dpr = 1;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      viewW = Math.max(1, Math.floor(rect.width));
      viewH = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.resize(viewW, viewH);
      engine.render(ctx, optionsRef.current);
    };

    resize();

    const resizeObserver = new ResizeObserver(() => {
      resize();
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let isHidden = document.hidden;

    const loop = (now: number) => {
      if (isHidden) {
        rafId = 0;
        return;
      }
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      engine.step(dt, optionsRef.current);
      engine.render(ctx, optionsRef.current);
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (!rafId && !isHidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleVisibility = () => {
      isHidden = document.hidden;
      if (isHidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      engine.setPointer(e.clientX - rect.left, e.clientY - rect.top, true);
    };

    const handlePointerLeave = () => {
      engine.setPointer(viewW * 0.5, viewH * 0.5, false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);

    // Expose dev-only deterministic frame helper for visual inspection/testing
    if (import.meta.env.DEV) {
      window.__STAR_ATLAS_DEBUG__ = {
        renderFrame: (pattern: PatternState, timeSec = 0) => {
          engine.renderDeterministicFrame(ctx, pattern, timeSec, optionsRef.current);
        },
        setPattern: (pattern: PatternState) => {
          engine.setPattern(pattern, 1.85);
        },
      };
    }

    startLoop();

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      motionQuery.removeEventListener('change', handleMotionChange);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      if (engineRef) {
        engineRef.current = null;
      }
      particleEngineRef.current = null;
      if (import.meta.env.DEV && window.__STAR_ATLAS_DEBUG__) {
        delete window.__STAR_ATLAS_DEBUG__;
      }
    };
    // Intentionally initialize engine once; prop changes flow through refs/effects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none select-none overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
