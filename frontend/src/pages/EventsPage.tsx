import {
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { DateRangeFilter, formatCalendarDate } from '../components/events/DateRangeFilter';
import { EventArt } from '../components/events/EventArt';
import { EventGrid, EventGridSkeleton } from '../components/events/EventGrid';
import { AnimatedCounter } from '../components/ui/AnimatedCounter';
import { Field } from '../components/ui/Field';
import { MagneticWrap } from '../components/ui/MagneticButton';
import { ErrorState } from '../components/ui/States';
import { button, field } from '../components/ui/styles';
import { useAsync } from '../hooks/useAsync';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';
import { eventApi } from '../services';
import { CATEGORIES } from '../types';
import { formatDate, formatPrice } from '../utils/format';

// A date picker gives "YYYY-MM-DD"; convert to the start or end of that LOCAL day.
const dayStart = (d: string) =>
  d ? new Date(`${d}T00:00:00`).toISOString() : undefined;
const dayEnd = (d: string) => (d ? new Date(`${d}T23:59:59.999`).toISOString() : undefined);
const toPaise = (rupees: string) =>
  rupees && Number(rupees) >= 0 ? Math.round(Number(rupees) * 100) : undefined;

function EmptyEventsIllustration({ onReset }: { onReset: () => void }) {
  return (
    <div className="glass-panel flex flex-col items-center rounded-2xl px-6 py-16 text-center shadow-[0_0_40px_rgba(108,77,255,0.16)]">
      <svg
        width="140"
        height="110"
        viewBox="0 0 140 110"
        fill="none"
        aria-hidden
        className="mb-5"
      >
        <defs>
          <linearGradient id="emptyStage" x1="0" y1="0" x2="140" y2="110">
            <stop offset="0%" stopColor="#6C4DFF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFB020" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        <rect
          x="16"
          y="20"
          width="108"
          height="70"
          rx="14"
          fill="#14122B"
          stroke="url(#emptyStage)"
          strokeWidth="2"
        />
        <path
          d="M44 20 L60 90 M96 20 L80 90"
          stroke="#6C4DFF"
          strokeOpacity="0.3"
          strokeWidth="1.5"
        />
        <circle cx="70" cy="52" r="16" fill="#1D1A3D" stroke="#FFB020" strokeWidth="2" />
        <path
          d="M64 47 L76 57 M76 47 L64 57"
          stroke="#FFB020"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <h3 className="text-xl font-bold text-primary">No events match those filters</h3>
      <p className="mt-2 max-w-sm text-sm text-muted">
        Try broadening your search, clearing price bounds, or switching categories.
      </p>
      <div className="mt-6">
        <MagneticWrap>
          <button className={button('accent')} onClick={onReset}>
            Reset all filters
          </button>
        </MagneticWrap>
      </div>
    </div>
  );
}

export function EventsPage() {
  const [params, setParams] = useSearchParams();
  const reduceMotion = useReducedMotionSafe();
  const get = (key: string) => params.get(key) ?? '';
  const [search, setSearch] = useState(get('q'));
  const [showFilters, setShowFilters] = useState(false);

  function update(key: string, value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        if (key !== 'page') next.delete('page');
        return next;
      },
      { replace: true },
    );
  }

  function updateDateRange(from: string, to: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (from) next.set('from', from);
        else next.delete('from');
        if (to) next.set('to', to);
        else next.delete('to');
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  }

  // Wait until typing pauses before searching.
  useEffect(() => {
    if (search === (params.get('q') ?? '')) return;
    const timer = setTimeout(() => update('q', search), 350);
    return () => clearTimeout(timer);
  });

  const page = Number(get('page')) || 1;
  const list = useAsync(
    () =>
      eventApi.list({
        q: get('q') || undefined,
        category: get('category') || undefined,
        from: dayStart(get('from')),
        to: dayEnd(get('to')),
        minPrice: toPaise(get('minPrice')),
        maxPrice: toPaise(get('maxPrice')),
        page,
        limit: 9,
      }),
    params.toString(),
  );
  const spotlight = useAsync(
    () => eventApi.list({ featured: 'true', limit: 1 }),
    'spotlight',
  );
  const featured = spotlight.data?.data[0];
  const filtered = [...params.keys()].some((key) => key !== 'page');

  const clear = () => {
    setSearch('');
    setParams({}, { replace: true });
  };

  const activeCategory = get('category');

  return (
    <div className="mx-auto w-[90%] px-4 pt-8 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-amber uppercase">
            Live calendar
          </p>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">Browse events</h1>
        </div>
        {list.data && !list.loading && (
          <p className="text-sm text-muted" aria-live="polite">
            <AnimatedCounter
              value={list.data.meta.total}
              className="font-display font-bold text-primary"
            />{' '}
            upcoming events
          </p>
        )}
      </div>

      {/* Sticky glass search + filter bar */}
      <div className="glass-panel-elevated sticky top-20 z-30 mt-6 rounded-2xl p-3 shadow-[0_12px_36px_rgba(11,10,26,0.75)]">
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <label className="relative flex-1">
            <Search
              className="absolute top-3.5 left-4 size-4 text-violet-glow"
              aria-hidden
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search events by name or venue"
              placeholder="Search by event or venue…"
              className={`${field} rounded-full pl-11`}
            />
          </label>
          <button
            type="button"
            className={button(showFilters ? 'primary' : 'secondary', 'h-11 px-5')}
            onClick={() => setShowFilters((open) => !open)}
            aria-expanded={showFilters}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            Filters
          </button>
          {filtered && (
            <button
              type="button"
              className={button('ghost', 'h-11 px-4')}
              onClick={clear}
              aria-label="Clear all filters"
            >
              <X className="size-4" aria-hidden />
              Clear
            </button>
          )}
        </div>

        {/* Animated category chips with sliding highlight (layoutId) */}
        <div
          className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]"
          role="group"
          aria-label="Event categories"
        >
          {['', ...CATEGORIES].map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category || 'all'}
                type="button"
                onClick={() => update('category', category)}
                aria-pressed={active}
                className={`relative h-9 rounded-full px-4 text-sm font-semibold whitespace-nowrap capitalize transition-colors ${
                  active ? 'text-ink' : 'text-muted hover:text-primary'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="browse-category-pill"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 -z-10 rounded-full bg-amber shadow-[0_0_24px_rgba(255,176,32,0.4)]"
                  />
                )}
                {!active && (
                  <span
                    aria-hidden
                    className="absolute inset-0 -z-10 rounded-full border border-white/[0.08] bg-white/[0.03]"
                  />
                )}
                {category || 'All events'}
              </button>
            );
          })}
        </div>

        {/* Animated filter drawer */}
        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.24, ease: 'easeOut' }}
              className="overflow-hidden"
            >
              <div className="mt-3 grid gap-4 border-t border-white/[0.08] pt-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Date range">
                  <DateRangeFilter
                    from={get('from')}
                    to={get('to')}
                    onChange={(range) =>
                      updateDateRange(
                        formatCalendarDate(range?.from),
                        formatCalendarDate(range?.to),
                      )
                    }
                  />
                </Field>
                {(
                  [
                    ['minPrice', 'Minimum price (₹)', 'number'],
                    ['maxPrice', 'Maximum price (₹)', 'number'],
                  ] as const
                ).map(([key, label, type]) => (
                  <Field key={key} label={label}>
                    <input
                      type={type}
                      min={type === 'number' ? 0 : undefined}
                      value={get(key)}
                      placeholder={key === 'minPrice' ? '0' : '5000'}
                      onChange={(e) => update(key, e.target.value)}
                      className={field}
                    />
                  </Field>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Spotlight banner when unfiltered */}
      {!filtered && page === 1 && featured && (
        <Link
          to={`/events/${featured._id}`}
          className="glass-panel group mt-8 grid overflow-hidden rounded-2xl transition hover:border-violet-glow/50 hover:shadow-[0_0_40px_rgba(108,77,255,0.3)] sm:grid-cols-2"
        >
          <div className="flex flex-col justify-center p-6 sm:p-10">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-violet/20 px-3 py-1 text-xs font-semibold text-amber">
              <Sparkles className="size-3.5" aria-hidden /> Featured this season
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-primary transition group-hover:text-violet-glow">
              {featured.name}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {formatDate(featured.startsAt)} · {featured.venue}
            </p>
            <div className="mt-5 flex items-center gap-4">
              <span className="font-display text-2xl font-extrabold text-amber">
                {formatPrice(featured.ticketPrice)}
              </span>
              <span className="rounded-full bg-amber px-4 py-1.5 text-xs font-bold text-ink">
                Explore event
              </span>
            </div>
          </div>
          <EventArt
            category={featured.category}
            imageUrl={featured.imageUrl}
            className="min-h-56 max-sm:order-first"
          />
        </Link>
      )}

      <div className="mt-8">
        {list.error ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : list.loading ? (
          <EventGridSkeleton count={9} />
        ) : list.data?.data.length ? (
          <EventGrid events={list.data.data} enableLayoutTransition />
        ) : (
          <EmptyEventsIllustration onReset={clear} />
        )}

        {list.data && list.data.meta.pages > 1 && (
          <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-4">
            <button
              className={button('secondary', 'size-10')}
              disabled={page <= 1}
              onClick={() => update('page', String(page - 1))}
              aria-label="Previous page"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-sm text-muted">
              Page <strong className="text-primary">{page}</strong> of{' '}
              {list.data.meta.pages}
            </span>
            <button
              className={button('secondary', 'size-10')}
              disabled={page >= list.data.meta.pages}
              onClick={() => update('page', String(page + 1))}
              aria-label="Next page"
            >
              <ChevronRight className="size-4" />
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
