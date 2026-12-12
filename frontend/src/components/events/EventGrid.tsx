import { motion } from 'framer-motion';
import { useReducedMotionSafe } from '../../hooks/useReducedMotionSafe';
import type { Event } from '../../types';
import { Skeleton } from '../ui/States';
import { EventCard } from './EventCard';

const grid = 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3';

interface EventGridProps {
  events: Event[];
  enableLayoutTransition?: boolean;
}

export function EventGrid({ events, enableLayoutTransition = false }: EventGridProps) {
  const reduceMotion = useReducedMotionSafe();

  return (
    <div className={grid}>
      {events.map((event, index) => (
        <motion.div
          key={event._id}
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{
            duration: reduceMotion ? 0 : 0.35,
            delay: reduceMotion ? 0 : Math.min(index * 0.05, 0.25),
            ease: 'easeOut',
          }}
        >
          <EventCard event={event} enableLayoutTransition={enableLayoutTransition} />
        </motion.div>
      ))}
    </div>
  );
}

export function EventGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className={grid} role="status" aria-label="Loading events">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-96" />
      ))}
    </div>
  );
}
