import { Armchair, CalendarClock, QrCode, RotateCw, Ticket } from 'lucide-react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { MagneticWrap } from '../components/ui/MagneticButton';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { TiltCard } from '../components/ui/TiltCard';
import { button } from '../components/ui/styles';
import { useAsync } from '../hooks/useAsync';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';
import { bookingApi } from '../services';
import { errorMessage } from '../services/api';
import type { Booking } from '../types';
import {
  formatDate,
  formatDay,
  formatMonth,
  formatPrice,
  formatTime,
  hasStarted,
} from '../utils/format';

function BookingTicket({
  booking,
  onCancel,
}: {
  booking: Booking;
  onCancel: () => void;
}) {
  const { event } = booking;
  const reduceMotion = useReducedMotionSafe();
  const [flipped, setFlipped] = useState(false);

  const cancelled = booking.status === 'cancelled';
  const past = hasStarted(event.startsAt);
  const canCancel = !cancelled && !past;

  const statusChip = cancelled
    ? { label: 'Cancelled', cls: 'border-white/10 bg-booked/60 text-muted' }
    : past
      ? { label: 'Past', cls: 'border-white/10 bg-surface-elevated text-muted' }
      : {
          label: 'Upcoming',
          cls: 'border-amber/40 bg-amber/15 text-amber shadow-[0_0_16px_rgba(255,176,32,0.2)]',
        };

  return (
    <li>
      <TiltCard maxTilt={5} className="perspective-1000">
        <motion.div
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.52, ease: [0.22, 1, 0.36, 1] }}
          className="preserve-3d relative min-h-[220px] w-full"
        >
          {/* Front face: perforated glass ticket */}
          <div className="backface-hidden stub glass-panel-elevated grid w-full overflow-hidden rounded-2xl shadow-[0_0_36px_rgba(108,77,255,0.22)] [--notch:50%] sm:grid-cols-[7.5rem_1fr_13.5rem]">
            {/* Left date stub */}
            <div
              className={`flex items-center justify-center gap-2 p-5 sm:flex-col sm:gap-0 ${
                cancelled
                  ? 'bg-booked/50 text-muted'
                  : 'bg-linear-to-b from-violet/40 to-surface-elevated text-primary'
              }`}
            >
              <span className="font-display text-3xl font-extrabold">
                {formatDay(event.startsAt)}
              </span>
              <span className="text-xs font-bold tracking-wider text-amber uppercase">
                {formatMonth(event.startsAt)}
              </span>
            </div>

            {/* Center details */}
            <div className="flex flex-col justify-between p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-xs font-semibold ${statusChip.cls}`}
                  >
                    <CalendarClock className="size-3" aria-hidden />
                    {statusChip.label}
                  </span>
                  <span className="text-xs font-medium text-disabled">
                    {event.eventCode}
                  </span>
                </div>

                <h2 className="mt-2.5 text-xl font-bold text-primary">
                  <Link
                    to={`/events/${event._id}`}
                    className="transition hover:text-violet-glow"
                  >
                    {event.name}
                  </Link>
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {formatDate(event.startsAt)} at {formatTime(event.startsAt)} ·{' '}
                  {event.venue}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                {booking.seats && booking.seats.length > 0 ? (
                  booking.seats.slice(0, 4).map((s) => (
                    <span
                      key={s.seatId}
                      className="inline-flex items-center gap-1 rounded-full border border-violet-glow/30 bg-violet/15 px-2.5 py-0.5 text-xs font-medium text-primary"
                    >
                      <Armchair className="size-3 text-amber" aria-hidden />
                      {s.section} {s.row}-{s.number}
                    </span>
                  ))
                ) : (
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-xs text-muted">
                    {booking.tickets} × General Admission
                  </span>
                )}
                {booking.seats && booking.seats.length > 4 && (
                  <span className="text-xs text-muted">
                    +{booking.seats.length - 4} more
                  </span>
                )}
              </div>
            </div>

            {/* Right tear-off stub */}
            <div className="flex items-center justify-between gap-3 border-t-2 border-dashed border-white/15 p-5 sm:flex-col sm:items-end sm:justify-between sm:border-t-0 sm:border-l-2">
              <div className="sm:text-right">
                <p className="text-xs text-muted">
                  {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                </p>
                <p className="font-display text-2xl font-extrabold text-amber">
                  {formatPrice(booking.totalPrice)}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className={button('secondary', 'h-9 px-3.5 text-xs')}
                >
                  <QrCode className="size-3.5 text-amber" aria-hidden />
                  Flip for details
                </button>
                {canCancel && (
                  <button
                    type="button"
                    onClick={onCancel}
                    className={button('ghost', 'h-9 px-3 text-xs text-muted hover:text-amber')}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Back face: QR code + full seat & booking details */}
          <div className="backface-hidden rotate-y-180 stub glass-panel-elevated absolute inset-0 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 shadow-[0_0_40px_rgba(255,176,32,0.22)] [--notch:50%]">
            <div className="flex items-center gap-4">
              {!cancelled ? (
                <div className="rounded-2xl bg-primary p-2.5 shadow-[0_0_24px_rgba(108,77,255,0.3)]">
                  <QRCodeSVG
                    value={booking._id}
                    size={112}
                    aria-label="Booking ID QR code"
                  />
                </div>
              ) : (
                <div className="grid size-28 place-items-center rounded-2xl border border-white/10 bg-booked/40 text-xs font-semibold text-muted">
                  Cancelled
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold tracking-wider text-amber uppercase">
                  Pass #{booking._id.slice(-8).toUpperCase()}
                </p>
                <p className="font-display text-lg font-bold text-primary">
                  {event.name}
                </p>
                <p className="text-xs text-muted">
                  Booked on {formatDate(booking.createdAt)} ·{' '}
                  {booking.tickets} × {formatPrice(booking.ticketPriceAtBooking)}
                </p>
                {booking.seats && booking.seats.length > 0 && (
                  <p className="text-xs text-primary">
                    Seats:{' '}
                    {booking.seats
                      .map((s) => `${s.section} ${s.row}-${s.number}`)
                      .join(', ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:flex-col sm:items-end">
              <button
                type="button"
                onClick={() => setFlipped(false)}
                className={button('secondary', 'h-9 px-4 text-xs')}
              >
                <RotateCw className="size-3.5" aria-hidden />
                Flip back
              </button>
              {canCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className={button('danger', 'h-9 px-4 text-xs')}
                >
                  Cancel booking
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </TiltCard>
    </li>
  );
}

export function MyBookingsPage() {
  const { data, error, loading, reload } = useAsync(bookingApi.mine, 'mine');
  const [selected, setSelected] = useState<Booking>();
  const [saving, setSaving] = useState(false);

  async function cancel(booking: Booking) {
    setSaving(true);
    try {
      await bookingApi.cancel(booking._id);
      toast.success('Booking cancelled');
    } catch (err) {
      toast.error(errorMessage(err));
    }
    setSaving(false);
    setSelected(undefined);
    reload();
  }

  return (
    <div className="mx-auto w-[90%] px-4 pt-8 pb-12">
      <div className="mb-8">
        <p className="text-xs font-semibold tracking-widest text-amber uppercase">
          Your passes
        </p>
        <h1 className="mt-1 text-4xl font-extrabold text-primary">My bookings</h1>
        <p className="mt-1 text-sm text-muted">
          Hover any ticket for 3D tilt or flip to reveal your gate QR code.
        </p>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <div className="space-y-4" role="status" aria-label="Loading bookings">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : data?.length ? (
        <ul className="space-y-5">
          {data.map((booking) => (
            <BookingTicket
              key={booking._id}
              booking={booking}
              onCancel={() => setSelected(booking)}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={Ticket}
          title="No bookings yet"
          text="Your passes will appear here as soon as you lock your seats."
        >
          <MagneticWrap>
            <Link to="/events" className={button('accent')}>
              Browse events
            </Link>
          </MagneticWrap>
        </EmptyState>
      )}

      {selected && (
        <Modal title="Cancel this booking?" onClose={() => setSelected(undefined)}>
          <p className="text-muted">
            Your {selected.tickets} ticket{selected.tickets > 1 && 's'} for{' '}
            <strong className="text-primary">{selected.event.name}</strong> will be
            released back to the venue. This can't be undone.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button
              className={button('secondary')}
              onClick={() => setSelected(undefined)}
            >
              Keep booking
            </button>
            <button
              className={button('danger')}
              disabled={saving}
              onClick={() => cancel(selected)}
            >
              {saving ? 'Cancelling…' : 'Cancel booking'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
