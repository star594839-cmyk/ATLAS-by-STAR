import { useEffect, useRef } from 'react';
import { PatternState } from '../../types/atlas';
import {
  LivingConstellationCanvas,
  LivingConstellationHandle,
} from './LivingConstellationCanvas';

interface InteractiveStarFieldProps {
  isDark: boolean;
  intensity?: number;
  quietZoneStrength?: number;
  autoCycle?: boolean;
  activePattern?: PatternState;
  onPatternChange?: (state: PatternState) => void;
  engineRef?: React.MutableRefObject<LivingConstellationHandle | null>;
  className?: string;
}

export function InteractiveStarField({
  isDark,
  intensity = 1,
  quietZoneStrength = 0.92,
  autoCycle = true,
  activePattern,
  onPatternChange,
  engineRef,
  className = '',
}: InteractiveStarFieldProps) {
  const localRef = useRef<LivingConstellationHandle | null>(null);
  const resolvedRef = engineRef ?? localRef;

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      // Trigger subtle expanding ripple on background clicks without interfering with controls
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a, input, textarea, select, [role="dialog"]')) {
        return;
      }
      resolvedRef.current?.triggerRipple(e.clientX, e.clientY);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [resolvedRef]);

  return (
    <LivingConstellationCanvas
      isDark={isDark}
      intensity={intensity}
      quietZoneStrength={quietZoneStrength}
      autoCycle={autoCycle}
      activePattern={activePattern}
      onPatternChange={onPatternChange}
      engineRef={resolvedRef}
      className={className}
    />
  );
}
