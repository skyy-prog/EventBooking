import { useCallback, useRef, useState, type MouseEvent } from 'react';
import { useReducedMotionSafe } from './useReducedMotionSafe';

/** Magnetic hover offset for buttons and interactive pills on desktop pointers. */
export function useMagnetic(strength = 0.28) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduceMotion = useReducedMotionSafe();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const onMouseMove = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      if (reduceMotion || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      setOffset({ x: dx * strength, y: dy * strength });
    },
    [reduceMotion, strength],
  );

  const onMouseLeave = useCallback(() => {
    setOffset({ x: 0, y: 0 });
  }, []);

  return { ref, offset, onMouseMove, onMouseLeave };
}
