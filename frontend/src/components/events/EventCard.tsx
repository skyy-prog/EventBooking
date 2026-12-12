import { MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { Tooltip } from 'radix-ui';
import { Link } from 'react-router';
import { useReducedMotionSafe } from '../../hooks/useReducedMotionSafe';
import type { Event } from '../../types';
import { formatDay, formatMonth, formatPrice, formatTime } from '../../utils/format';
import { TiltCard } from '../ui/TiltCard';
import { EventArt } from './EventArt';

export function seatsLabel(seats: number) {
  if (seats === 0) return 'Sold out';
  if (seats <= 20) return `Only ${seats} left`;
  return `${seats.toLocaleString('en-IN')} seats left`;
}

interface EventCardProps {
  event: Event;
  enableLayoutTransition?: boolean;
  tilt?: boolean;
}

export function EventCard({
  event,
  enableLayoutTransition = false,
  tilt = true,
}: EventCardProps) {
  const reduceMotion = useReducedMotionSafe();
  const total = Math.max(event.totalSeats, 1);
  const availableRatio = Math.max(0, Math.min(1, event.availableSeats / total));
  const lowAvailability = event.availableSeats === 0 || availableRatio < 0.2;

  const cardInner = (
    <Link
      to={`/events/${event._id}`}
      className="glass-panel group flex h-full flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:border-violet-glow/45 hover:shadow-[0_0_40px_rgba(108,77,255,0.3)]"
    >
      <div className="relative overflow-hidden">
        <motion.div
          layoutId={enableLayoutTransition ? `event-art-${event._id}` : undefined}
          className="overflow-hidden"
        >
          <motion.div
            whileHover={reduceMotion ? undefined : { scale: 1.045 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <EventArt
              category={event.category}
              imageUrl={event.imageUrl}
              className="aspect-16/10"
            />
          </motion.div>
        </motion.div>
        {/* Gradient overlay into dark surface */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-surface via-ink/20 to-transparent"
        />
        <div className="glass-panel-elevated absolute top-3 left-3 w-14 rounded-2xl py-1.5 text-center shadow-[0_4px_20px_rgba(11,10,26,0.65)]">
          <div className="font-display text-xl leading-none font-bold text-primary">
            {formatDay(event.startsAt)}
          </div>
          <div className="mt-0.5 text-xs font-semibold text-amber uppercase">
            {formatMonth(event.startsAt)}
          </div>
        </div>
        <span className="glass-panel-elevated absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-semibold text-primary capitalize">
          {event.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg leading-snug font-bold text-primary transition-colors group-hover:text-violet-glow">
          {event.name}
        </h3>
        <p className="mt-2 flex items-start gap-1.5 text-sm text-muted">
          <MapPin className="mt-0.5 size-4 shrink-0 text-violet-glow" aria-hidden />
          <span className="line-clamp-1">{event.venue}</span>
        </p>
        <p className="mt-1 text-xs font-medium text-disabled">
          Doors & show at {formatTime(event.startsAt)}
        </p>

        {/* Seats-left progress bar: turns amber under 20% */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <span
                  tabIndex={0}
                  className={`font-semibold ${
                    lowAvailability ? 'text-amber' : 'text-muted'
                  }`}
                  aria-label={seatsLabel(event.availableSeats)}
                >
                  {seatsLabel(event.availableSeats)}
                </span>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  sideOffset={5}
                  className="glass-panel-elevated z-50 rounded-xl px-3 py-2 text-xs text-primary shadow-[0_0_24px_rgba(108,77,255,0.35)]"
                >
                  Live seat availability ({Math.round(availableRatio * 100)}% left)
                  <Tooltip.Arrow className="fill-surface-elevated" />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
            <span className="text-disabled">
              {event.totalSeats.toLocaleString('en-IN')} cap
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                lowAvailability
                  ? 'bg-amber shadow-[0_0_12px_rgba(255,176,32,0.6)]'
                  : 'bg-linear-to-r from-violet to-violet-glow'
              }`}
              style={{ width: `${Math.max(availableRatio * 100, event.availableSeats > 0 ? 4 : 0)}%` }}
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-dashed border-white/[0.08] pt-3">
          <span className="font-display text-lg font-extrabold text-primary">
            {formatPrice(event.ticketPrice)}
          </span>
          <span className="rounded-full bg-violet/15 px-3 py-1 text-xs font-semibold text-violet-glow transition group-hover:bg-amber group-hover:text-ink">
            Pick seat
          </span>
        </div>
      </div>
    </Link>
  );

  if (!tilt) return cardInner;

  return (
    <TiltCard maxTilt={6} className="h-full">
      {cardInner}
    </TiltCard>
  );
}
