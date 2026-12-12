import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useMagnetic } from '../../hooks/useMagnetic';
import { useReducedMotionSafe } from '../../hooks/useReducedMotionSafe';

interface MagneticWrapProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

/** Magnetic hover wrapper with subtle spring attraction and press-scale feedback. */
export function MagneticWrap({ children, className = '', strength = 0.25 }: MagneticWrapProps) {
  const { ref, offset, onMouseMove, onMouseLeave } = useMagnetic(strength);
  const reduceMotion = useReducedMotionSafe();

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      animate={reduceMotion ? undefined : { x: offset.x, y: offset.y }}
      whileTap={reduceMotion ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 360, damping: 24, mass: 0.5 }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
}
