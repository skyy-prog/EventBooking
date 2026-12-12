import { ArrowLeft, Keyboard, Radio, ShieldCheck } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { SceneSkeleton } from '../../components/three/SceneSkeleton';
import { ErrorState, Skeleton } from '../../components/ui/States';
import { button } from '../../components/ui/styles';
import { useAuth } from '../../context/auth';
import { useReducedMotionSafe } from '../../hooks/useReducedMotionSafe';
import { useSeatSocket } from '../../hooks/useSeatSocket';
import { useWebGLSupport } from '../../hooks/useWebGLSupport';
import { bookingApi, eventApi } from '../../services';
import { errorMessage } from '../../services/api';
import { useSeatStore } from '../../store/useSeatStore';
import type { Booking, Seat } from '../../types';
import { formatDate, formatTime } from '../../utils/format';
import { BookingSuccessOverlay } from './BookingSuccessOverlay';
import { CameraControlBar } from './CameraControlBar';
import { SeatInfoPanel } from './SeatInfoPanel';
import { SeatMap2DFallback } from './SeatMap2DFallback';
import { SeatMiniMap } from './SeatMiniMap';
import { SelectionSummaryBar } from './SelectionSummaryBar';

const VenueScene = lazy(() => import('../../components/three/VenueScene'));

export function SeatBookingPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotionSafe();
  const webglSupported = useWebGLSupport();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [force2D, setForce2D] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const {
    event,
    layout,
    seats,
    inspectedSeatId,
    selectedSeatIds,
    holdExpiresAt,
    cameraPreset,
    cameraTrigger,
    viewFromSeatMode,
    highlightFrontRowUntil,
    nearbyHighlightIds,
    pulsingSeatUntil,
    setSeatData,
    setInspectedSeatId,
    triggerCameraPreset,
    setViewFromSeatMode,
    setNearbyHighlightIds,
    resetStore,
  } = useSeatStore();

  const userId = user?._id;
  const loadSeats = useCallback(async () => {
    if (!id) return;
    try {
      const data = await eventApi.seats(id);
      setSeatData(data.event, data.layout, data.seats, userId);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, setSeatData, userId]);

  useEffect(() => {
    let ignore = false;
    if (id) {
      eventApi.seats(id).then(
        (data) => {
          if (ignore) return;
          setSeatData(data.event, data.layout, data.seats, userId);
          setError('');
          setLoading(false);
        },
        (err) => {
          if (ignore) return;
          setError(errorMessage(err));
          setLoading(false);
        },
      );
    }
    return () => {
      ignore = true;
      resetStore();
    };
  }, [id, resetStore, setSeatData, userId]);

  // Real-time Socket.IO updates for this event room
  useSeatSocket(id, user?._id);

  const inspectedSeat = useMemo(
    () => seats.find((s) => s._id === inspectedSeatId) ?? null,
    [seats, inspectedSeatId],
  );

  const selectedSeats = useMemo(() => {
    const idSet = new Set(selectedSeatIds);
    return seats.filter((s) => idSet.has(s._id) || s.isMine);
  }, [seats, selectedSeatIds]);

  const use2DFallback = !webglSupported || force2D;

  const ensureAuth = useCallback(() => {
    if (user) return true;
    toast.info('Please log in to lock and book seats');
    navigate('/login', { state: { from: location.pathname } });
    return false;
  }, [user, navigate, location.pathname]);

  const holdSeatBatch = useCallback(
    async (targetIds: string[], successMsg: string) => {
      if (!ensureAuth() || !id) return;
      setBusy(true);
      try {
        await eventApi.holdSeats(id, targetIds);
        await loadSeats();
        toast.success(successMsg);
      } catch (err) {
        toast.error(errorMessage(err));
        await loadSeats();
      } finally {
        setBusy(false);
      }
    },
    [ensureAuth, id, loadSeats],
  );

  const handleBookSingle = useCallback(
    (seat: Seat) => {
      const next = Array.from(new Set([...selectedSeatIds, seat._id])).slice(0, 6);
      holdSeatBatch(next, `Locked ${seat.section} ${seat.row}-${seat.number} for 5 minutes`);
    },
    [holdSeatBatch, selectedSeatIds],
  );

  const handleAddToSelection = useCallback(
    (seat: Seat) => {
      if (selectedSeatIds.length >= 6 && !selectedSeatIds.includes(seat._id)) {
        toast.error('You can select up to 6 seats at once');
        return;
      }
      const next = Array.from(new Set([...selectedSeatIds, seat._id]));
      holdSeatBatch(next, `Added ${seat.row}-${seat.number} to selection`);
    },
    [holdSeatBatch, selectedSeatIds],
  );

  const handleReleaseSeat = useCallback(
    async (seat: Seat) => {
      if (!ensureAuth() || !id) return;
      setBusy(true);
      try {
        await eventApi.releaseSeats(id, [seat._id]);
        await loadSeats();
        toast.success(`Released ${seat.row}-${seat.number}`);
      } catch (err) {
        toast.error(errorMessage(err));
      } finally {
        setBusy(false);
      }
    },
    [ensureAuth, id, loadSeats],
  );

  const handleFindNearby = useCallback(
    (origin: Seat) => {
      const available = seats
        .filter((s) => s.status === 'available')
        .map((s) => ({
          seat: s,
          dist: Math.hypot(s.x - origin.x, s.y - origin.y, s.z - origin.z),
        }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 5);

      if (available.length === 0) {
        toast.error('No available seats left in this venue');
        return;
      }
      setNearbyHighlightIds(available.map((item) => item.seat._id));
      setInspectedSeatId(available[0].seat._id);
      toast.success(
        `Highlighted ${available.length} nearby available seats near ${origin.row}-${origin.number}`,
      );
    },
    [seats, setInspectedSeatId, setNearbyHighlightIds],
  );

  const handleCheckout = useCallback(async () => {
    if (!ensureAuth() || !id || selectedSeatIds.length === 0) return;
    setBusy(true);
    try {
      const booking = await bookingApi.confirmSeats(id, selectedSeatIds);
      setConfirmedBooking(booking);
      setInspectedSeatId(null);
      setViewFromSeatMode(false);
      await loadSeats();
    } catch (err) {
      toast.error(errorMessage(err));
      await loadSeats();
    } finally {
      setBusy(false);
    }
  }, [ensureAuth, id, loadSeats, selectedSeatIds, setInspectedSeatId, setViewFromSeatMode]);

  // Keyboard accessibility: Arrow keys move between seats, Enter selects/holds, Esc closes panel or 360 mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'Escape') {
        if (viewFromSeatMode) {
          setViewFromSeatMode(false);
        } else if (inspectedSeatId) {
          setInspectedSeatId(null);
        }
        return;
      }

      if (seats.length === 0) return;

      if (
        e.key === 'ArrowRight' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown'
      ) {
        e.preventDefault();
        if (!inspectedSeat) {
          const firstAvail = seats.find((s) => s.status === 'available') ?? seats[0];
          setInspectedSeatId(firstAvail._id);
          return;
        }
        const currIdx = seats.findIndex((s) => s._id === inspectedSeat._id);
        if (e.key === 'ArrowRight') {
          const next = seats[(currIdx + 1) % seats.length];
          setInspectedSeatId(next._id);
        } else if (e.key === 'ArrowLeft') {
          const prev = seats[(currIdx - 1 + seats.length) % seats.length];
          setInspectedSeatId(prev._id);
        } else if (e.key === 'ArrowUp') {
          const prevRow = seats.find(
            (s) =>
              s.rowIndex === inspectedSeat.rowIndex - 1 &&
              s.colIndex === inspectedSeat.colIndex,
          ) ??
            seats.find((s) => s.rowIndex === inspectedSeat.rowIndex - 1);
          if (prevRow) setInspectedSeatId(prevRow._id);
        } else if (e.key === 'ArrowDown') {
          const nextRow = seats.find(
            (s) =>
              s.rowIndex === inspectedSeat.rowIndex + 1 &&
              s.colIndex === inspectedSeat.colIndex,
          ) ??
            seats.find((s) => s.rowIndex === inspectedSeat.rowIndex + 1);
          if (nextRow) setInspectedSeatId(nextRow._id);
        }
      }

      if (
        e.key === 'Enter' &&
        inspectedSeat &&
        target?.tagName !== 'BUTTON' &&
        target?.tagName !== 'A'
      ) {
        e.preventDefault();
        if (inspectedSeat.status === 'available') {
          handleAddToSelection(inspectedSeat);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleAddToSelection,
    inspectedSeat,
    inspectedSeatId,
    seats,
    setInspectedSeatId,
    setViewFromSeatMode,
    viewFromSeatMode,
  ]);

  if (error) {
    return (
      <div className="mx-auto w-[90%] px-4 pt-10">
        <ErrorState message={error} onRetry={loadSeats} />
      </div>
    );
  }

  if (loading || !event || !layout) {
    return (
      <div className="mx-auto w-[90%] space-y-4 px-4 pt-6">
        <Skeleton className="h-14" />
        <SceneSkeleton label="Building 3D venue & seating…" className="h-[68vh]" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-[90%] flex-col gap-4 px-3 pt-4 pb-8 sm:px-6">
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to={`/events/${event._id}`}
            className={button('secondary', 'h-10 px-4 text-xs')}
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-primary sm:text-2xl">
                {event.name}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-glow/30 bg-violet/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber">
                <Radio className="size-3 animate-pulse" aria-hidden />
                Live
              </span>
            </div>
            <p className="text-xs text-muted">
              {formatDate(event.startsAt)} · {formatTime(event.startsAt)} · {event.venue}
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-4 text-xs text-muted lg:flex">
          <span className="inline-flex items-center gap-1.5">
            <Keyboard className="size-3.5 text-violet-glow" aria-hidden />
            Arrows navigate · Enter locks · Esc closes
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-amber" aria-hidden />
            {seats.length.toLocaleString('en-IN')} seats
          </span>
        </div>
      </div>

      {/* Camera quick-view controls & legend */}
      <CameraControlBar
        activePreset={cameraPreset}
        viewFromSeatMode={viewFromSeatMode}
        use2DFallback={use2DFallback}
        onPreset={triggerCameraPreset}
        onToggle2D={() => {
          setViewFromSeatMode(false);
          setForce2D((v) => !v);
        }}
      />

      {/* Main 3D / 2D Interactive Venue Viewport */}
      <div className="relative h-[62vh] min-h-[440px] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-ink shadow-[0_0_50px_rgba(108,77,255,0.22)] sm:h-[68vh]">
        {use2DFallback ? (
          <SeatMap2DFallback
            layout={layout}
            seats={seats}
            inspectedSeatId={inspectedSeatId}
            selectedSeatIds={selectedSeatIds}
            nearbyHighlightIds={nearbyHighlightIds}
            onSelectSeat={(seat) => setInspectedSeatId(seat._id)}
          />
        ) : (
          <Suspense
            fallback={
              <SceneSkeleton label="Loading 3D venue & lighting…" className="h-full" />
            }
          >
            <VenueScene
              event={event}
              layout={layout}
              seats={seats}
              inspectedSeat={inspectedSeat}
              selectedSeatIds={selectedSeatIds}
              cameraPreset={cameraPreset}
              cameraTrigger={cameraTrigger}
              viewFromSeatMode={viewFromSeatMode}
              highlightFrontRowUntil={highlightFrontRowUntil}
              nearbyHighlightIds={nearbyHighlightIds}
              pulsingSeatUntil={pulsingSeatUntil}
              reduceMotion={reduceMotion}
              onSelectSeat={(seat) => setInspectedSeatId(seat._id)}
            />
          </Suspense>
        )}

        {/* Inspected seat info side panel */}
        <AnimatePresence>
          {inspectedSeat && !viewFromSeatMode && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-end sm:inset-x-auto sm:top-4 sm:right-4 sm:bottom-auto">
              <div className="pointer-events-auto w-full sm:w-84">
                <SeatInfoPanel
                  seat={inspectedSeat}
                  isSelected={selectedSeatIds.includes(inspectedSeat._id)}
                  busy={busy}
                  canViewFromSeat={!use2DFallback}
                  onClose={() => setInspectedSeatId(null)}
                  onBookSingle={handleBookSingle}
                  onAddToSelection={handleAddToSelection}
                  onReleaseSeat={handleReleaseSeat}
                  onFindNearby={handleFindNearby}
                  onViewFromSeat={() => setViewFromSeatMode(true)}
                />
              </div>
            </div>
          )}
        </AnimatePresence>

        {/* 360 View-from-seat mini-map & exit bar */}
        {viewFromSeatMode && inspectedSeat && (
          <div className="absolute right-4 bottom-4 z-20">
            <SeatMiniMap
              seats={seats}
              layout={layout}
              currentSeat={inspectedSeat}
              onExit={() => setViewFromSeatMode(false)}
            />
          </div>
        )}
      </div>

      {/* Sticky bottom checkout summary bar */}
      <SelectionSummaryBar
        selectedSeats={selectedSeats}
        holdExpiresAt={holdExpiresAt}
        busy={busy}
        onRemoveSeat={handleReleaseSeat}
        onCheckout={handleCheckout}
      />

      {confirmedBooking && (
        <BookingSuccessOverlay
          booking={confirmedBooking}
          onClose={() => setConfirmedBooking(null)}
        />
      )}
    </div>
  );
}
