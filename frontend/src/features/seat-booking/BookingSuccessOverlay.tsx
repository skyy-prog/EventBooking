import confetti from 'canvas-confetti';
import { CheckCircle2, QrCode, RotateCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { button } from '../../components/ui/styles';
import { useReducedMotionSafe } from '../../hooks/useReducedMotionSafe';
import type { Booking } from '../../types';
import { formatDate, formatPrice, formatTime } from '../../utils/format';

interface BookingSuccessOverlayProps {
  booking: Booking;
  onClose: () => void;
}

export function BookingSuccessOverlay({ booking, onClose }: BookingSuccessOverlayProps) {
  const reduceMotion = useReducedMotionSafe();
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (reduceMotion) return;
    confetti({
      particleCount: 70,
      spread: 70,
      origin: { y: 0.65 },
      colors: ['#6C4DFF', '#8F7BFF', '#FFB020', '#F4F3FF'],
    });
  }, [reduceMotion]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Booking confirmed"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 p-4 backdrop-blur-md"
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, scale: 0.9, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="w-full max-w-md"
      >
        <div className="mb-4 flex items-center justify-center gap-2 text-amber">
          <CheckCircle2 className="size-6" aria-hidden />
          <p className="font-display text-lg font-extrabold">Seats confirmed</p>
        </div>

        {/* Interactive 3D flipping ticket */}
        <div className="perspective-1000">
          <motion.div
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="preserve-3d relative min-h-[340px] w-full"
          >
            {/* Front face */}
            <div className="backface-hidden stub glass-panel-elevated absolute inset-0 flex flex-col justify-between rounded-2xl p-6 shadow-[0_0_50px_rgba(108,77,255,0.4)] [--notch:68%]">
              <div>
                <p className="text-xs font-semibold tracking-widest text-amber uppercase">
                  {booking.event.eventCode} · Confirmed Pass
                </p>
                <h3 className="mt-1 text-2xl font-extrabold text-primary">
                  {booking.event.name}
                </h3>
                <p className="mt-1 text-sm text-muted">
                  {formatDate(booking.event.startsAt)} · {formatTime(booking.event.startsAt)}
                </p>
                <p className="text-sm text-muted">{booking.event.venue}</p>

                {booking.seats && booking.seats.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {booking.seats.map((s) => (
                      <span
                        key={s.seatId}
                        className="rounded-full border border-amber/35 bg-amber/15 px-3 py-1 text-xs font-semibold text-amber"
                      >
                        {s.section} · {s.row}-{s.number}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-end justify-between border-t border-dashed border-white/15 pt-4">
                <div>
                  <p className="text-xs text-muted">Total paid</p>
                  <p className="font-display text-2xl font-extrabold text-primary">
                    {formatPrice(booking.totalPrice)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className={button('secondary', 'h-9 px-3.5 text-xs')}
                >
                  <QrCode className="size-3.5 text-amber" aria-hidden />
                  Flip for QR
                </button>
              </div>
            </div>

            {/* Back face (QR code) */}
            <div className="backface-hidden rotate-y-180 stub glass-panel-elevated absolute inset-0 flex flex-col items-center justify-between rounded-2xl p-6 shadow-[0_0_50px_rgba(255,176,32,0.3)] [--notch:68%]">
              <p className="text-xs font-semibold tracking-widest text-amber uppercase">
                Entry Pass · Scan at Gate
              </p>
              <div className="rounded-2xl bg-primary p-3">
                <QRCodeSVG value={booking._id} size={148} aria-label="Booking QR code" />
              </div>
              <div className="flex w-full items-center justify-between border-t border-dashed border-white/15 pt-4">
                <span className="font-mono text-xs text-muted">
                  #{booking._id.slice(-8).toUpperCase()}
                </span>
                <button
                  type="button"
                  onClick={() => setFlipped(false)}
                  className={button('secondary', 'h-9 px-3.5 text-xs')}
                >
                  <RotateCw className="size-3.5" aria-hidden />
                  Flip back
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link to="/bookings" className={button('accent', 'h-11 px-6')}>
            View My Bookings
          </Link>
          <button
            type="button"
            onClick={onClose}
            className={button('secondary', 'h-11 px-5')}
          >
            Stay on venue map
          </button>
        </div>
      </motion.div>
    </div>
  );
}
