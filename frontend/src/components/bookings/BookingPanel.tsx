import NumberFlow from '@number-flow/react';
import confetti from 'canvas-confetti';
import { CircleCheck, Minus, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { toast } from 'sonner';
import { useAuth } from '../../context/auth';
import { useReducedMotionSafe } from '../../hooks/useReducedMotionSafe';
import { errorMessage } from '../../services/api';
import { eventApi } from '../../services';
import type { Booking, Event } from '../../types';
import { formatDate, formatPrice, formatTime, hasStarted } from '../../utils/format';
import { seatsLabel } from '../events/EventCard';
import { MagneticWrap } from '../ui/MagneticButton';
import { Modal } from '../ui/Modal';
import { button } from '../ui/styles';

// Quick general-admission ticket panel alongside the 3D seat picker.
export function BookingPanel({
  event,
  onBooked,
}: {
  event: Event;
  onBooked: () => void;
}) {
  const { user } = useAuth();
  const location = useLocation();
  const reduceMotion = useReducedMotionSafe();
  const [quantity, setQuantity] = useState(1);
  const [step, setStep] = useState<'choose' | 'confirm' | 'saving'>('choose');
  const [booking, setBooking] = useState<Booking>();

  const closed = hasStarted(event.startsAt)
    ? 'Booking closed, this event has started'
    : event.availableSeats === 0
      ? 'Sold out'
      : '';
  const tickets = Math.min(quantity, Math.max(event.availableSeats, 1));
  const total = event.ticketPrice * tickets;

  async function confirm() {
    setStep('saving');
    try {
      setBooking(await eventApi.book(event._id, tickets));
      toast.success('Booking confirmed');
      if (!reduceMotion) {
        confetti({
          particleCount: 48,
          spread: 55,
          origin: { y: 0.72 },
          scalar: 0.75,
          ticks: 110,
          colors: ['#6C4DFF', '#8F7BFF', '#FFB020', '#F4F3FF'],
        });
      }
    } catch (error) {
      toast.error(errorMessage(error));
    }
    setStep('choose');
    setQuantity(1);
    onBooked();
  }

  return (
    <div className="glass-panel rounded-2xl">
      <div className="p-6">
        <div className="flex items-baseline justify-between gap-3">
          <p>
            <span className="font-display text-2xl font-extrabold text-primary">
              {formatPrice(event.ticketPrice)}
            </span>
            {event.ticketPrice > 0 && (
              <span className="text-xs text-muted"> base ticket</span>
            )}
          </p>
          <p className="text-xs font-semibold text-amber">
            {seatsLabel(event.availableSeats)}
          </p>
        </div>

        <AnimatePresence>
          {booking && (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
              animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
              transition={{ duration: reduceMotion ? 0 : 0.35 }}
              className="stub mt-5 flex gap-3 rounded-2xl border border-violet-glow/30 bg-violet/15 p-4 text-sm text-primary [--notch:100%]"
            >
              <CircleCheck className="size-5 shrink-0 text-amber" aria-hidden />
              <p>
                Confirmed! {booking.tickets} ticket{booking.tickets > 1 && 's'} booked for{' '}
                {formatPrice(booking.totalPrice)}.{' '}
                <Link to="/bookings" className="font-semibold text-amber underline">
                  View my bookings
                </Link>
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {closed ? (
          <p className="mt-5 rounded-2xl border border-white/[0.08] bg-surface-elevated/60 p-4 text-center text-sm font-semibold text-muted">
            {closed}
          </p>
        ) : (
          <div className="mt-5 flex items-center justify-between">
            <span className="text-sm font-medium text-muted">Quick allocation</span>
            <div className="flex items-center gap-2">
              <button
                className={button('secondary', 'size-9')}
                onClick={() => setQuantity(tickets - 1)}
                disabled={tickets <= 1}
                aria-label="Remove one ticket"
              >
                <Minus className="size-4" />
              </button>
              <input
                type="number"
                aria-label="Number of tickets"
                min={1}
                max={event.availableSeats}
                value={tickets}
                onChange={(e) =>
                  setQuantity(Math.max(1, Math.floor(+e.target.value) || 1))
                }
                className="w-12 appearance-none bg-transparent text-center font-display text-lg font-bold text-primary [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                className={button('secondary', 'size-9')}
                onClick={() => setQuantity(tickets + 1)}
                disabled={tickets >= event.availableSeats}
                aria-label="Add one ticket"
              >
                <Plus className="size-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {!closed && (
        <div className="border-t border-dashed border-white/10 p-6 pt-5">
          <div className="flex justify-between text-xs text-muted">
            <span>
              {tickets} × {formatPrice(event.ticketPrice)}
            </span>
            <span>{formatPrice(total)}</span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-sm font-semibold text-muted">Quick total</span>
            <NumberFlow
              value={total / 100}
              locales="en-IN"
              format={{ style: 'currency', currency: 'INR', maximumFractionDigits: 2 }}
              className="font-display text-xl font-bold text-primary"
              aria-label={`Total ${formatPrice(total)}`}
            />
          </div>
          {user ? (
            <MagneticWrap className="mt-4 w-full" strength={0.14}>
              <button
                className={button('secondary', 'h-11 w-full')}
                onClick={() => setStep('confirm')}
              >
                Quick book best available
              </button>
            </MagneticWrap>
          ) : (
            <Link
              to="/login"
              state={{ from: location.pathname }}
              className={button('secondary', 'mt-4 h-11 w-full')}
            >
              Log in to book
            </Link>
          )}
        </div>
      )}

      {step !== 'choose' && (
        <Modal title="Confirm quick booking" onClose={() => setStep('choose')}>
          <p className="font-semibold text-primary">{event.name}</p>
          <p className="text-sm text-muted">
            {formatDate(event.startsAt)} at {formatTime(event.startsAt)}, {event.venue}
          </p>
          <p className="mt-4 flex justify-between border-t border-dashed border-white/10 pt-4 text-primary">
            <span>
              {tickets} ticket{tickets > 1 && 's'}
            </span>
            <strong className="text-amber">{formatPrice(total)}</strong>
          </p>
          <p className="mt-2 text-xs text-muted">
            You can cancel any time before the event starts. This demo takes no payment.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button className={button('secondary')} onClick={() => setStep('choose')}>
              Go back
            </button>
            <button
              className={button('accent')}
              onClick={confirm}
              disabled={step === 'saving'}
            >
              {step === 'saving' ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
