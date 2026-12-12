import { Ticket } from 'lucide-react';

interface SceneSkeletonProps {
  label?: string;
  className?: string;
}

/** Branded Cinematic Night loader shown while lazy 3D scenes load. */
export function SceneSkeleton({
  label = 'Dimming the house lights…',
  className = 'h-[440px]',
}: SceneSkeletonProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={`glass-panel relative flex flex-col items-center justify-center overflow-hidden rounded-2xl ${className}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(108,77,255,0.28),transparent_65%)]"
      />
      <div className="relative flex flex-col items-center gap-4">
        <div className="grid size-14 animate-pulse place-items-center rounded-full border border-violet-glow/40 bg-violet/20 text-amber shadow-[0_0_40px_rgba(108,77,255,0.45)]">
          <Ticket className="size-6" aria-hidden />
        </div>
        <p className="font-display text-sm font-semibold tracking-wide text-muted">
          {label}
        </p>
      </div>
    </div>
  );
}
