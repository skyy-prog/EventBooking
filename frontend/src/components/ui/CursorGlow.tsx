import { useEffect, useState } from 'react';
import { useReducedMotionSafe } from '../../hooks/useReducedMotionSafe';

/** Desktop-only subtle radial violet/amber ambient cursor glow. */
export function CursorGlow() {
  const reduceMotion = useReducedMotionSafe();
  const [pos, setPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: -500,
    y: -500,
    visible: false,
  });

  useEffect(() => {
    if (reduceMotion) return;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch) return;

    let raf = 0;
    let nextX = -500;
    let nextY = -500;

    const flush = () => {
      raf = 0;
      setPos({ x: nextX, y: nextY, visible: true });
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      nextX = e.clientX;
      nextY = e.clientY;
      if (!raf) raf = window.requestAnimationFrame(flush);
    };

    const onLeave = () => setPos((prev) => ({ ...prev, visible: false }));

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [reduceMotion]);

  if (reduceMotion || !pos.visible) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
    >
      <div
        className="absolute size-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-3xl transition-opacity duration-300"
        style={{
          left: pos.x,
          top: pos.y,
          background:
            'radial-gradient(circle, rgba(108,77,255,0.42) 0%, rgba(255,176,32,0.12) 45%, transparent 72%)',
        }}
      />
    </div>
  );
}
