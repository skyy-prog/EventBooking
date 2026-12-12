import { Armchair, Compass, Eye, LocateFixed, Plus, Trash2, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { MagneticWrap } from '../../components/ui/MagneticButton';
import { button } from '../../components/ui/styles';
import type { Seat } from '../../types';
import { formatPrice } from '../../utils/format';

interface SeatInfoPanelProps {
  seat: Seat;
  isSelected: boolean;
  busy: boolean;
  canViewFromSeat: boolean;
  onClose: () => void;
  onBookSingle: (seat: Seat) => void;
  onAddToSelection: (seat: Seat) => void;
  onReleaseSeat: (seat: Seat) => void;
  onFindNearby: (seat: Seat) => void;
  onViewFromSeat: () => void;
}

const TIER_LABEL: Record<Seat['section'], string> = {
  'Front Row': 'Front Row VIP',
  Premium: 'Premium Lower Bowl',
  Standard: 'Standard Bowl',
  Balcony: 'Upper Balcony',
};

export function SeatInfoPanel({
  seat,
  isSelected,
  busy,
  canViewFromSeat,
  onClose,
  onBookSingle,
  onAddToSelection,
  onReleaseSeat,
  onFindNearby,
  onViewFromSeat,
}: SeatInfoPanelProps) {
  const heldByOther = seat.status === 'held' && !seat.isMine && !isSelected;
  const booked = seat.status === 'booked';
  const available = seat.status === 'available' || isSelected || seat.isMine;

  const badge = isSelected || seat.isMine
    ? { text: 'Selected (Held for you)', cls: 'bg-amber/20 text-amber border-amber/40' }
    : booked
      ? { text: 'Booked', cls: 'bg-booked/50 text-muted border-white/10' }
      : heldByOther
        ? {
            text: 'Held by another user',
            cls: 'bg-violet/25 text-violet-glow border-violet/40',
          }
        : {
            text: 'Available',
            cls: 'bg-violet/25 text-violet-glow border-violet-glow/40',
          };

  return (
    <motion.aside
      role="dialog"
      aria-label={`Seat ${seat.row}${seat.number} details`}
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.2 }}
      className="glass-panel-elevated w-full max-w-sm rounded-2xl p-5 shadow-[0_0_50px_rgba(108,77,255,0.35)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badge.cls}`}
          >
            <Armchair className="size-3.5" aria-hidden />
            {badge.text}
          </span>
          <h2 className="mt-3 text-2xl font-extrabold text-primary">
            Row {seat.row} · Seat {seat.number}
          </h2>
          <p className="text-sm text-muted">
            {seat.section} · {TIER_LABEL[seat.section]}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close seat details"
          className={button('ghost', 'size-9 shrink-0')}
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/[0.08] bg-ink/50 p-3 text-center">
        <div>
          <p className="text-[11px] text-disabled uppercase">Section</p>
          <p className="mt-0.5 text-sm font-semibold text-primary">{seat.section}</p>
        </div>
        <div>
          <p className="text-[11px] text-disabled uppercase">Row / Seat</p>
          <p className="mt-0.5 text-sm font-semibold text-primary">
            {seat.row}-{seat.number}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-disabled uppercase">Price</p>
          <p className="mt-0.5 font-display text-sm font-bold text-amber">
            {formatPrice(seat.price)}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        {canViewFromSeat && (
          <button
            type="button"
            onClick={onViewFromSeat}
            className={button('secondary', 'h-10 w-full')}
          >
            <Eye className="size-4 text-amber" aria-hidden />
            View from seat (360°)
          </button>
        )}

        {booked && (
          <div className="space-y-3">
            <p className="rounded-xl border border-white/[0.08] bg-booked/30 px-3.5 py-2.5 text-center text-sm text-muted">
              This seat is already booked
            </p>
            <button
              type="button"
              onClick={() => onFindNearby(seat)}
              className={button('primary', 'h-11 w-full')}
            >
              <LocateFixed className="size-4" aria-hidden />
              Find nearby seats
            </button>
          </div>
        )}

        {heldByOther && (
          <p className="rounded-xl border border-violet/30 bg-violet/15 px-3.5 py-3 text-center text-sm text-violet-glow">
            Someone is booking this seat right now
          </p>
        )}

        {available && !isSelected && !seat.isMine && (
          <>
            <MagneticWrap className="w-full" strength={0.14}>
              <button
                type="button"
                disabled={busy}
                onClick={() => onBookSingle(seat)}
                className={button('accent', 'h-11 w-full')}
              >
                <Compass className="size-4" aria-hidden />
                {busy ? 'Locking seat…' : 'Book this seat'}
              </button>
            </MagneticWrap>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAddToSelection(seat)}
              className={button('secondary', 'h-10 w-full')}
            >
              <Plus className="size-4" aria-hidden />
              Add to selection (up to 6)
            </button>
          </>
        )}

        {(isSelected || seat.isMine) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onReleaseSeat(seat)}
            className={button('danger', 'h-10 w-full')}
          >
            <Trash2 className="size-4" aria-hidden />
            Remove from selection
          </button>
        )}
      </div>
    </motion.aside>
  );
}
