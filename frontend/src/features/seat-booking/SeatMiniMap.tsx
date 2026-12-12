import { LogOut } from 'lucide-react';
import { useMemo } from 'react';
import type { Seat, VenueLayoutConfig } from '../../types';
import { button } from '../../components/ui/styles';

interface SeatMiniMapProps {
  seats: Seat[];
  layout: VenueLayoutConfig;
  currentSeat: Seat;
  onExit: () => void;
}

export function SeatMiniMap({ seats, layout, currentSeat, onExit }: SeatMiniMapProps) {
  const { bounds, sampledSeats } = useMemo(() => {
    let minX = -20;
    let maxX = 20;
    let minZ = layout.stage.z - 6;
    let maxZ = 40;
    for (const s of seats) {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.z < minZ) minZ = s.z;
      if (s.z > maxZ) maxZ = s.z;
    }
    // Downsample slightly if > 1,500 seats for ultra-lightweight SVG minimap
    const step = seats.length > 1500 ? Math.ceil(seats.length / 900) : 1;
    const sampled = seats.filter((_, idx) => idx % step === 0);
    return {
      bounds: { minX: minX - 4, maxX: maxX + 4, minZ: minZ - 4, maxZ: maxZ + 4 },
      sampledSeats: sampled,
    };
  }, [seats, layout.stage.z]);

  const width = bounds.maxX - bounds.minX;
  const height = bounds.maxZ - bounds.minZ;

  return (
    <div className="glass-panel-elevated flex flex-col gap-3 rounded-2xl p-3.5 shadow-[0_0_40px_rgba(108,77,255,0.35)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-amber uppercase">
            360° Seat Preview
          </p>
          <p className="text-xs font-semibold text-primary">
            {currentSeat.section} · Row {currentSeat.row} · #{currentSeat.number}
          </p>
        </div>
        <button
          type="button"
          onClick={onExit}
          className={button('accent', 'h-8 px-3 text-xs')}
        >
          <LogOut className="size-3.5" aria-hidden />
          Exit view
        </button>
      </div>

      <svg
        viewBox={`${bounds.minX} ${bounds.minZ} ${width} ${height}`}
        className="h-36 w-52 rounded-xl border border-white/[0.08] bg-ink/80"
        aria-label="Seat location mini-map"
      >
        <rect
          x={-layout.stage.width / 2}
          y={layout.stage.z - layout.stage.depth / 2}
          width={layout.stage.width}
          height={layout.stage.depth}
          rx={1.5}
          fill="#1D1A3D"
          stroke="#FFB020"
          strokeWidth={0.5}
        />
        {sampledSeats.map((s) => (
          <circle
            key={s._id}
            cx={s.x}
            cy={s.z}
            r={0.45}
            fill={s.status === 'booked' ? '#3A3858' : '#6C4DFF'}
            opacity={0.65}
          />
        ))}
        {/* Pulsing dot for current seat */}
        <circle
          cx={currentSeat.x}
          cy={currentSeat.z}
          r={2.1}
          fill="#FFB020"
          opacity={0.35}
          className="animate-ping"
        />
        <circle cx={currentSeat.x} cy={currentSeat.z} r={1.2} fill="#FFB020" />
      </svg>
      <p className="text-[11px] text-muted">
        Drag or move your device to look 360° around the venue.
      </p>
    </div>
  );
}
