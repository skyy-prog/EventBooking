import { useMemo } from 'react';
import type { Seat, VenueLayoutConfig } from '../../types';
import { formatPrice } from '../../utils/format';

interface SeatMap2DFallbackProps {
  layout: VenueLayoutConfig;
  seats: Seat[];
  inspectedSeatId: string | null;
  selectedSeatIds: string[];
  nearbyHighlightIds: string[];
  onSelectSeat: (seat: Seat) => void;
}

/** Accessible 2D tiered seating grid used when WebGL is unavailable or toggled. */
export function SeatMap2DFallback({
  layout,
  seats,
  inspectedSeatId,
  selectedSeatIds,
  nearbyHighlightIds,
  onSelectSeat,
}: SeatMap2DFallbackProps) {
  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);
  const nearbySet = useMemo(() => new Set(nearbyHighlightIds), [nearbyHighlightIds]);

  const sections = useMemo(() => {
    const grouped = new Map<string, Map<string, Seat[]>>();
    for (const seat of seats) {
      let rowMap = grouped.get(seat.section);
      if (!rowMap) {
        rowMap = new Map();
        grouped.set(seat.section, rowMap);
      }
      const list = rowMap.get(seat.row) ?? [];
      list.push(seat);
      rowMap.set(seat.row, list);
    }
    return grouped;
  }, [seats]);

  return (
    <div className="glass-panel h-full overflow-auto rounded-2xl p-4 sm:p-6">
      <div className="mx-auto mb-6 max-w-xl rounded-full border border-amber/40 bg-linear-to-r from-violet/25 via-amber/20 to-violet/25 py-2 text-center font-display text-xs font-bold tracking-widest text-primary uppercase shadow-[0_0_24px_rgba(108,77,255,0.3)]">
        Stage
      </div>

      <div className="space-y-6">
        {layout.sections.map((sec) => {
          const rowMap = sections.get(sec.name);
          if (!rowMap) return null;
          return (
            <section key={sec.name} aria-label={`${sec.name} section`}>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-display font-bold text-primary">{sec.name}</span>
                <span className="font-semibold text-amber">{formatPrice(sec.price)}</span>
              </div>
              <div className="space-y-1.5 overflow-x-auto pb-2">
                {Array.from(rowMap.entries()).map(([rowName, rowSeats]) => (
                  <div key={rowName} className="flex items-center gap-1.5">
                    <span className="w-7 shrink-0 text-right font-mono text-[11px] text-muted">
                      {rowName}
                    </span>
                    <div className="flex gap-1">
                      {rowSeats.map((seat) => {
                        const isSelected = selectedSet.has(seat._id) || seat.isMine;
                        const isInspected = inspectedSeatId === seat._id;
                        const isNearby = nearbySet.has(seat._id);
                        const heldOther = seat.status === 'held' && !isSelected;
                        const booked = seat.status === 'booked';

                        let colorCls =
                          'bg-violet/80 hover:bg-violet-glow text-primary shadow-[0_0_8px_rgba(108,77,255,0.35)]';
                        if (isSelected) {
                          colorCls =
                            'bg-amber text-ink font-bold shadow-[0_0_12px_rgba(255,176,32,0.5)]';
                        } else if (booked) {
                          colorCls = 'bg-booked text-disabled';
                        } else if (heldOther) {
                          colorCls =
                            'bg-violet/35 text-muted animate-pulse ring-1 ring-violet-glow/40';
                        } else if (isNearby) {
                          colorCls = 'bg-violet-glow ring-2 ring-amber text-primary';
                        }

                        return (
                          <button
                            key={seat._id}
                            type="button"
                            onClick={() => onSelectSeat(seat)}
                            aria-label={`${seat.section} Row ${seat.row} Seat ${seat.number}, ${seat.status}, ${formatPrice(seat.price)}`}
                            className={`grid size-6 shrink-0 place-items-center rounded-md text-[10px] transition ${colorCls} ${
                              isInspected ? 'ring-2 ring-amber ring-offset-1 ring-offset-ink' : ''
                            }`}
                          >
                            {seat.number}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
