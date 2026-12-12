import { useReducedMotion } from 'framer-motion';

/** Returns true when the user prefers reduced motion. */
export function useReducedMotionSafe(): boolean {
  return Boolean(useReducedMotion());
}
