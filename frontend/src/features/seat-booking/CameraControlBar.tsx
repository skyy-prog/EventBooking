import { Compass, Eye, Grid2x2, RotateCcw, Sparkles } from 'lucide-react';
import type { CameraPreset } from '../../store/useSeatStore';

interface CameraControlBarProps {
  activePreset: CameraPreset;
  viewFromSeatMode: boolean;
  use2DFallback: boolean;
  onPreset: (preset: CameraPreset) => void;
  onToggle2D: () => void;
}

const PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'frontRow', label: 'Front row' },
  { id: 'centre', label: 'Centre' },
  { id: 'balcony', label: 'Balcony' },
  { id: 'top', label: 'Top view' },
  { id: 'reset', label: 'Reset' },
];

export function CameraControlBar({
  activePreset,
  viewFromSeatMode,
  use2DFallback,
  onPreset,
  onToggle2D,
}: CameraControlBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {/* Camera quick-view bar */}
      {!use2DFallback && !viewFromSeatMode && (
        <div
          role="toolbar"
          aria-label="Venue camera views"
          className="glass-panel-elevated flex flex-wrap items-center gap-1.5 rounded-full p-1.5 shadow-[0_8px_32px_rgba(11,10,26,0.7)]"
        >
          <span className="hidden items-center gap-1.5 px-3 text-xs font-semibold text-muted sm:inline-flex">
            <Compass className="size-3.5 text-amber" aria-hidden /> Views
          </span>
          {PRESETS.map((preset) => {
            const active = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onPreset(preset.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  preset.id === 'frontRow'
                    ? active
                      ? 'bg-amber text-ink shadow-[0_0_20px_rgba(255,176,32,0.45)]'
                      : 'bg-amber/15 text-amber hover:bg-amber hover:text-ink'
                    : active
                      ? 'bg-violet text-primary shadow-[0_0_18px_rgba(108,77,255,0.45)]'
                      : 'text-muted hover:bg-white/[0.08] hover:text-primary'
                }`}
              >
                {preset.id === 'frontRow' && <Sparkles className="size-3" aria-hidden />}
                {preset.id === 'reset' && <RotateCcw className="size-3" aria-hidden />}
                {preset.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Legend + 2D/3D toggle */}
      <div className="glass-panel-elevated flex flex-wrap items-center gap-3 rounded-full px-4 py-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-primary">
          <span className="size-2.5 rounded-full bg-violet shadow-[0_0_8px_#8F7BFF]" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5 text-primary">
          <span className="size-2.5 rounded-full bg-amber shadow-[0_0_8px_#FFB020]" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5 text-muted">
          <span className="size-2.5 rounded-full bg-booked" />
          Booked
        </span>
        <span className="inline-flex items-center gap-1.5 text-muted">
          <span className="size-2.5 animate-pulse rounded-full bg-violet/40 ring-1 ring-violet-glow/40" />
          Held
        </span>

        <button
          type="button"
          onClick={onToggle2D}
          className="ml-1 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 font-semibold text-primary transition hover:border-violet-glow/50"
        >
          {use2DFallback ? (
            <>
              <Eye className="size-3.5 text-amber" aria-hidden /> 3D View
            </>
          ) : (
            <>
              <Grid2x2 className="size-3.5 text-violet-glow" aria-hidden /> 2D Map
            </>
          )}
        </button>
      </div>
    </div>
  );
}
