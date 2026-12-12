 import '@fontsource-variable/mona-sans/wdth.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Drama,
  MapPin,
  Mic2,
  Presentation,
  Search,
  Sparkles as SparklesIcon,
  Trophy,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link, useNavigate } from 'react-router';
import { EventArt } from '../components/events/EventArt';
import { EventGrid, EventGridSkeleton } from '../components/events/EventGrid';
import { FeaturedCarousel } from '../components/events/FeaturedCarousel';
import { SceneSkeleton } from '../components/three/SceneSkeleton';
import { MagneticWrap } from '../components/ui/MagneticButton';
import { ErrorState } from '../components/ui/States';
import { TiltCard } from '../components/ui/TiltCard';
import { button } from '../components/ui/styles';
import { useAsync } from '../hooks/useAsync';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';
import { useWebGLSupport } from '../hooks/useWebGLSupport';
import { eventApi } from '../services';
import type { Event } from '../types';
import { formatDate, formatPrice, formatTime } from '../utils/format';

gsap.registerPlugin(ScrollTrigger);

const HeroTicketScene = lazy(() => import('../components/three/HeroTicketScene'));

const categories = [
  { id: 'concert', label: 'Concerts', subtitle: 'Arena & live stages', icon: Mic2 },
  {
    id: 'conference',
    label: 'Conferences',
    subtitle: 'Summits & keynotes',
    icon: Presentation,
  },
  { id: 'sports', label: 'Sports', subtitle: 'Stadium rivalries', icon: Trophy },
  { id: 'theatre', label: 'Theatre', subtitle: 'Intimate productions', icon: Drama },
] as const;

function HeroTicketFallback({ event }: { event: Event }) {
  return (
    <TiltCard maxTilt={10} className="mx-auto w-full max-w-sm">
      <Link
        to={`/events/${event._id}`}
        className="stub glass-panel-elevated block overflow-hidden rounded-2xl shadow-[0_0_50px_rgba(108,77,255,0.35)] [--notch:13.5rem]"
      >
        <EventArt
          category={event.category}
          imageUrl={event.imageUrl}
          className="h-54"
        />
        <div className="border-t-2 border-dashed border-white/15 p-6">
          <span className="rounded-full bg-violet/25 px-3 py-1 text-xs font-semibold text-amber uppercase">
            {event.category}
          </span>
          <h2 className="mt-3 text-2xl font-bold text-primary">{event.name}</h2>
          <p className="mt-1 text-sm text-muted">{event.venue}</p>
          <div className="mt-5 flex items-end justify-between gap-3">
            <p className="text-sm font-medium text-primary">
              {formatDate(event.startsAt)}
              <br />
              <span className="text-muted">{formatTime(event.startsAt)}</span>
            </p>
            <p className="font-display text-2xl font-extrabold text-amber">
              {formatPrice(event.ticketPrice)}
            </p>
          </div>
        </div>
      </Link>
    </TiltCard>
  );
}

const headlineLines = ['Be there when', 'the lights go down'];

// Display typeface for this page's headings (slightly widened Mona Sans).
const displayFont = {
  fontFamily: "'Mona Sans Variable', sans-serif",
  fontStretch: '108%',
};

export function LandingPage() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotionSafe();
  const webglSupported = useWebGLSupport();

  const heroSectionRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef(0);

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const featured = useAsync(
    () => eventApi.list({ featured: 'true', limit: 6 }),
    'featured',
  );
  const upcoming = useAsync(() => eventApi.list({ limit: 6 }), 'upcoming');
  const hero = featured.data?.data[0] ?? upcoming.data?.data[0];

  // ScrollTrigger drives the 3D ticket rotation/position as the user scrolls past the hero.
  useEffect(() => {
    if (reduceMotion || !heroSectionRef.current) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: heroSectionRef.current,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
        },
      });
    }, heroSectionRef);
    return () => ctx.revert();
  }, [reduceMotion]);

  // Live search suggestions from loaded events
  const allKnownEvents = useMemo(() => {
    const map = new Map<string, Event>();
    for (const ev of featured.data?.data ?? []) map.set(ev._id, ev);
    for (const ev of upcoming.data?.data ?? []) map.set(ev._id, ev);
    return Array.from(map.values());
  }, [featured.data, upcoming.data]);

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];
    return allKnownEvents
      .filter(
        (ev) =>
          ev.name.toLowerCase().includes(trimmed) ||
          ev.venue.toLowerCase().includes(trimmed) ||
          ev.category.toLowerCase().includes(trimmed),
      )
      .slice(0, 4);
  }, [allKnownEvents, query]);

  function onSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = query.trim();
    setSearchFocused(false);
    navigate(q ? `/events?q=${encodeURIComponent(q)}` : '/events');
  }

  return (
    <div className="pb-10">
      {/* Full-screen Cinematic Night Hero */}
      <section
        ref={heroSectionRef}
        className="relative flex min-h-[calc(100svh-5rem)] items-center overflow-hidden"
      >
        {/* Ambient radial spotlights strictly in Ink / Violet / Amber */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_75%_at_78%_30%,rgba(108,77,255,0.28),transparent_70%),radial-gradient(45%_55%_at_12%_85%,rgba(255,176,32,0.14),transparent_70%)]"
        />

        <div className="relative mx-auto grid w-[90%] items-center gap-10 px-4 py-10 sm:py-16 lg:grid-cols-[1.15fr_1fr]">
          <div className="relative z-30">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="glass-panel mb-7 inline-flex items-center gap-2.5 rounded-full py-1.5 pr-4 pl-3.5 text-[13px] font-medium text-primary"
            >
              <span aria-hidden className="size-1.5 rounded-full bg-amber shadow-[0_0_10px_2px_rgba(255,176,32,0.55)]" />
              Live 3D seat selection
            </motion.div>

            {/* Line-by-line animated headline */}
            <h1
              style={displayFont}
              className="text-[clamp(2.75rem,12.5vw,4rem)] leading-none tracking-[-0.045em] text-balance lg:text-[clamp(3rem,5.1vw,6rem)]"
            >
              {headlineLines.map((line, i) => (
                <span key={line} className="-mb-[0.14em] block overflow-hidden">
                  <motion.span
                    // Bottom padding keeps the descenders in "lights go" from being cut off.
                    className={`block w-fit pr-[0.06em] pb-[0.18em] ${i === 1 ? 'bg-linear-to-r/oklch from-violet-glow to-amber bg-clip-text font-extrabold text-transparent' : 'font-medium text-primary'}`}
                    initial={reduceMotion ? false : { y: '105%', opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.65,
                      delay: reduceMotion ? 0 : i * 0.14,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.25 }}
              className="mt-8 max-w-xl text-base leading-[1.7] tracking-[-0.005em] text-pretty text-muted sm:text-lg"
            >
              Step inside the venue in interactive 3D before you book. Preview your
              exact sightline, lock seats live, and walk in ready for the encore.
            </motion.p>

            {/* Glass pill search bar with live suggestions */}
            <div className="relative mt-8 w-[90%]">
              <form
                onSubmit={onSearchSubmit}
                className="glass-panel-elevated flex items-center gap-2 rounded-full p-2 shadow-[0_0_40px_rgba(108,77,255,0.22)] focus-within:border-violet-glow/60 focus-within:shadow-[0_0_44px_rgba(108,77,255,0.4)]"
              >
                <label className="flex min-w-0 flex-1 items-center gap-3 pl-3 text-muted">
                  <Search className="size-5 shrink-0 text-violet-glow" aria-hidden />
                  <input
                    name="q"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                    aria-label="Search events by name or venue"
                    placeholder="Search artist, venue, or category…"
                    autoComplete="off"
                    className="w-full min-w-0 bg-transparent text-sm font-medium tracking-[-0.01em] text-primary placeholder:font-normal placeholder:text-muted/70 focus:outline-none sm:text-base"
                  />
                </label>
                <MagneticWrap strength={0.2}>
                  <button className={button('accent', 'h-11 px-5 shrink-0')}>
                    Find events
                  </button>
                </MagneticWrap>
              </form>

              <AnimatePresence>
                {searchFocused && suggestions.length > 0 && (
                  <motion.ul
                    initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    role="listbox"
                    aria-label="Suggested events"
                    className="glass-panel-elevated absolute top-full right-0 left-0 z-40 mt-2 overflow-hidden rounded-2xl p-1.5 shadow-[0_18px_48px_rgba(11,10,26,0.9)]"
                  >
                    {suggestions.map((ev) => (
                      <li key={ev._id}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            navigate(`/events/${ev._id}`);
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition hover:bg-violet/20"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-primary">
                              {ev.name}
                            </p>
                            <p className="flex items-center gap-1 truncate text-xs text-muted">
                              <MapPin className="size-3 shrink-0 text-violet-glow" aria-hidden />
                              {ev.venue}
                            </p>
                          </div>
                          <span style={displayFont} className="shrink-0 text-sm font-semibold text-amber tabular-nums">
                            {formatPrice(ev.ticketPrice)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>

            {hero && (
              <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
                <Link
                  to={`/events/${hero._id}/seats`}
                  className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-amber transition hover:gap-3"
                >
                  Explore {hero.name} in 3D <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            )}
          </div>

          {/* Interactive 3D Ticket Canvas */}
          <div className="relative z-20">
            {featured.loading && upcoming.loading ? (
              <SceneSkeleton label="Preparing 3D stage pass…" className="h-[460px]" />
            ) : webglSupported ? (
              <Suspense
                fallback={
                  <SceneSkeleton label="Loading 3D ticket pass…" className="h-[460px]" />
                }
              >
                <HeroTicketScene
                  event={hero}
                  scrollProgressRef={scrollProgressRef}
                  reduceMotion={reduceMotion}
                  onTicketClick={() => hero && navigate(`/events/${hero._id}`)}
                />
              </Suspense>
            ) : (
              hero && <HeroTicketFallback event={hero} />
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto w-[90%] space-y-24 px-4 pt-10">
        {/* Popular categories with 3D tilt, floating icon, and cursor glow */}
        <section aria-labelledby="categories">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-amber">
                Explore by mood
              </p>
              <h2 id="categories" style={displayFont} className="mt-1 text-3xl font-bold tracking-[-0.035em] sm:text-4xl">
                Popular categories
              </h2>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map(({ id, label, subtitle, icon: Icon }, idx) => (
              <motion.div
                key={id}
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
              >
                <TiltCard maxTilt={9} glowColor="rgba(255, 176, 32, 0.22)">
                  <Link
                    to={`/events?category=${id}`}
                    className="glass-panel flex items-center gap-4 rounded-2xl p-5 transition hover:border-violet-glow/45 hover:shadow-[0_0_32px_rgba(108,77,255,0.25)]"
                  >
                    <motion.span
                      animate={
                        reduceMotion
                          ? undefined
                          : { y: [0, -4, 0] }
                      }
                      transition={{
                        duration: 3.2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: idx * 0.35,
                      }}
                      className="grid size-12 shrink-0 place-items-center rounded-2xl bg-violet/20 text-amber shadow-[0_0_20px_rgba(108,77,255,0.3)]"
                    >
                      <Icon className="size-6" aria-hidden />
                    </motion.span>
                    <div>
                      <p style={displayFont} className="text-lg font-semibold tracking-[-0.02em] text-primary">
                        {label}
                      </p>
                      <p className="text-[13px] text-muted">{subtitle}</p>
                    </div>
                  </Link>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Featured events coverflow carousel */}
        {featured.data?.data.length ? (
          <section aria-labelledby="featured">
            <div className="mb-6">
              <p className="text-sm font-medium text-amber">
                Headliners
              </p>
              <h2 id="featured" style={displayFont} className="mt-1 text-3xl font-bold tracking-[-0.035em] sm:text-4xl">
                Featured events
              </h2>
            </div>
            <FeaturedCarousel events={featured.data.data} />
          </section>
        ) : null}

        {/* Coming up next grid */}
        <section aria-labelledby="upcoming">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-amber">
                On the calendar
              </p>
              <h2 id="upcoming" style={displayFont} className="mt-1 text-3xl font-bold tracking-[-0.035em] sm:text-4xl">
                Coming up next
              </h2>
            </div>
            <MagneticWrap strength={0.18}>
              <Link to="/events" className={button('secondary', 'h-10 px-5')}>
                See all events
              </Link>
            </MagneticWrap>
          </div>
          {upcoming.error ? (
            <ErrorState message={upcoming.error} onRetry={upcoming.reload} />
          ) : upcoming.loading ? (
            <EventGridSkeleton />
          ) : upcoming.data?.data.length ? (
            <EventGrid events={upcoming.data.data} />
          ) : (
            <p className="text-muted">No upcoming events yet. Check back soon.</p>
          )}
        </section>
      </div>
    </div>
  );
}