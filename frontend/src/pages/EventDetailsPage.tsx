import {
  Armchair,
  ArrowLeft,
  CalendarDays,
  MapPin,
  Sparkles,
  Tag,
  type LucideIcon,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Link, useParams } from 'react-router';
import { BookingPanel } from '../components/bookings/BookingPanel';
import { EventArt } from '../components/events/EventArt';
import { MagneticWrap } from '../components/ui/MagneticButton';
import { ErrorState, Skeleton } from '../components/ui/States';
import { button } from '../components/ui/styles';
import { useAsync } from '../hooks/useAsync';
import { eventApi } from '../services';
import { formatDate, formatPrice, formatTime, hasStarted } from '../utils/format';

function Detail({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="glass-panel flex gap-3.5 rounded-2xl p-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-violet/20 text-amber shadow-[0_0_20px_rgba(108,77,255,0.25)]">
        <Icon className="size-5" aria-hidden />
      </span>
      <div>
        <dt className="text-xs font-medium tracking-wider text-disabled uppercase">
          {label}
        </dt>
        <dd className="mt-0.5 font-semibold text-primary">{value}</dd>
      </div>
    </div>
  );
}

export function EventDetailsPage() {
  const { id = '' } = useParams();
  const { data: event, error, reload } = useAsync(() => eventApi.get(id), id);

  if (error) {
    return (
      <div className="mx-auto w-[90%] px-4 pt-10">
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }
  // Keep showing the old data while seat counts refresh after a booking.
  if (!event || event._id !== id) {
    return (
      <div
        className="mx-auto w-[90%] space-y-5 px-4 pt-8"
        role="status"
        aria-label="Loading event"
      >
        <Skeleton className="h-80" />
        <Skeleton className="h-44" />
      </div>
    );
  }

  const closed = hasStarted(event.startsAt) || event.availableSeats === 0;

  return (
    <div className="mx-auto w-[90%] px-4 pt-6 pb-12">
      <Link
        to="/events"
        className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-surface/60 px-4 py-2 text-sm font-medium text-muted backdrop-blur-md transition hover:border-violet-glow/40 hover:text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden /> All events
      </Link>

      <motion.div
        layoutId={`event-art-${event._id}`}
        className="relative overflow-hidden rounded-2xl border border-white/10 shadow-[0_0_50px_rgba(108,77,255,0.25)]"
      >
        <EventArt
          category={event.category}
          imageUrl={event.imageUrl}
          className="h-60 sm:h-96"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink via-ink/25 to-transparent"
        />
        <div className="absolute right-5 bottom-5 left-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="glass-panel-elevated inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold text-amber uppercase">
              <Sparkles className="size-3.5" aria-hidden />
              {event.eventCode} · {event.category}
            </span>
          </div>
          {!closed && (
            <MagneticWrap>
              <Link
                to={`/events/${event._id}/seats`}
                className={button('accent', 'h-12 px-6 text-base')}
              >
                <Armchair className="size-5" aria-hidden />
                Pick your seat
              </Link>
            </MagneticWrap>
          )}
        </div>
      </motion.div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_25rem]">
        <div>
          <h1 className="text-4xl font-extrabold text-primary sm:text-5xl">
            {event.name}
          </h1>
          <p className="mt-2 font-display text-xl font-bold text-amber">
            Starting from {formatPrice(event.ticketPrice)}
          </p>

          <dl className="mt-8 grid gap-4 sm:grid-cols-2">
            <Detail
              icon={CalendarDays}
              label="Date and time"
              value={`${formatDate(event.startsAt)}, ${formatTime(event.startsAt)}`}
            />
            <Detail icon={MapPin} label="Venue" value={event.venue} />
            <Detail
              icon={Tag}
              label="Category"
              value={event.category[0].toUpperCase() + event.category.slice(1)}
            />
            <Detail
              icon={Armchair}
              label="Live availability"
              value={`${event.availableSeats.toLocaleString('en-IN')} of ${event.totalSeats.toLocaleString('en-IN')} seats`}
            />
          </dl>

          <div className="glass-panel mt-8 rounded-2xl p-6">
            <h2 className="text-2xl font-bold text-primary">About this event</h2>
            <p className="mt-3 max-w-prose leading-relaxed whitespace-pre-line text-muted">
              {event.description || 'The organiser has not added a description yet.'}
            </p>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {!closed && (
            <div className="glass-panel-elevated rounded-2xl p-6 shadow-[0_0_40px_rgba(108,77,255,0.28)]">
              <p className="text-xs font-semibold tracking-widest text-amber uppercase">
                Interactive 3D Venue
              </p>
              <h2 className="mt-1 text-2xl font-bold text-primary">
                Choose exact seats
              </h2>
              <p className="mt-2 text-sm text-muted">
                Walk into the 3D venue, preview sightlines with 360° view-from-seat, and
                lock up to 6 seats live.
              </p>
              <MagneticWrap className="mt-5 w-full" strength={0.16}>
                <Link
                  to={`/events/${event._id}/seats`}
                  className={button('accent', 'h-12 w-full text-base')}
                >
                  <Armchair className="size-5" aria-hidden />
                  Pick your seat
                </Link>
              </MagneticWrap>
            </div>
          )}

          <BookingPanel key={event._id} event={event} onBooked={reload} />
        </aside>
      </div>
    </div>
  );
}
