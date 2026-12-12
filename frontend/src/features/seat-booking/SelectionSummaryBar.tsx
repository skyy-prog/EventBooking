import { Clock, Ticket, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';
import { MagneticWrap } from '../../components/ui/MagneticButton';
import { button } from '../../components/ui/styles';
import type { Seat } from '../../types';
import { formatPrice } from '../../utils/format';

interface SelectionSummaryBarProps {
  selectedSeats: Seat[];
  holdExpiresAt: string | null;
  busy: boolean;
  onRemoveSeat: (seat: Seat) => void;
  onCheckout: () => void;
}

function formatCountdown(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function SelectionSummaryBar({
  selectedSeats,
  holdExpiresAt,
  busy,
  onRemoveSeat,
  onCheckout,
}: SelectionSummaryBarProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!holdExpiresAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [holdExpiresAt]);

  if (selectedSeats.length === 0) return null;

  const remainingMs = holdExpiresAt
    ? Math.max(0, new Date(holdExpiresAt).getTime() - now)
    : 0;
  const totalPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);

  return (
    <div className="glass-panel-elevated sticky bottom-3 z-30 mx-auto w-[90%] rounded-2xl p-4 shadow-[0_12px_48px_rgba(11,10,26,0.9),0_0_40px_rgba(108,77,255,0.28)]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber">
              <Ticket className="size-3.5" aria-hidden />
              {selectedSeats.length} {selectedSeats.length === 1 ? 'seat' : 'seats'} held
            </span>
            {holdExpiresAt && remainingMs > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-amber/30 bg-amber/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber"
                aria-label="Seat hold countdown"
              >
                <Clock className="size-3" aria-hidden />
                {formatCountdown(remainingMs)}
              </span>
            )}
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {selectedSeats.map((seat) => (
              <span
                key={seat._id}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-surface px-3 py-1 text-xs font-medium text-primary"
              >
                <span>
                  {seat.section} {seat.row}-{seat.number}
                </span>
                <span className="text-amber">{formatPrice(seat.price)}</span>
                <button
                  type="button"
                  onClick={() => onRemoveSeat(seat)}
                  disabled={busy}
                  aria-label={`Remove seat ${seat.row}-${seat.number}`}
                  className="rounded-full p-0.5 text-muted transition hover:bg-white/10 hover:text-primary"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-[11px] font-medium tracking-wider text-muted uppercase">
              Total
            </p>
            <AnimatedCounter
              value={totalPrice}
              currency
              className="font-display text-2xl font-extrabold text-primary"
              ariaLabel={`Total ${formatPrice(totalPrice)}`}
            />
          </div>
          <MagneticWrap strength={0.16}>
            <button
              type="button"
              disabled={busy}
              onClick={onCheckout}
              className={button('accent', 'h-12 px-6 text-sm sm:text-base')}
            >
              {busy ? 'Confirming…' : 'Proceed to checkout'}
            </button>
          </MagneticWrap>
        </div>
      </div>
    </div>
  );
}
