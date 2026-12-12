import { LogOut, Ticket } from 'lucide-react';
import { ReactLenis } from 'lenis/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { CursorGlow } from '../components/ui/CursorGlow';
import { MagneticWrap } from '../components/ui/MagneticButton';
import { button } from '../components/ui/styles';
import { useAuth } from '../context/auth';
import { useReducedMotionSafe } from '../hooks/useReducedMotionSafe';
import { useUiStore } from '../store/useUiStore';
import { CATEGORIES } from '../types';

export function Layout() {
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotionSafe();
  const isNavScrolled = useUiStore((s) => s.isNavScrolled);
  const setNavScrolled = useUiStore((s) => s.setNavScrolled);
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const mobileMenuOpen = openMenuPath === pathname;

  // Disable Lenis on the interactive 3D seat map route so wheel zoom works cleanly on the canvas.
  const isSeatRoute = pathname.endsWith('/seats');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [setNavScrolled]);

  const navItems = [
    { to: '/events', label: 'Browse events' },
    ...(user ? [{ to: '/bookings', label: 'My bookings' }] : []),
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin' }] : []),
  ];

  const shell = (
    <div className="relative flex min-h-screen flex-col bg-ink text-primary">
      <CursorGlow />

      {/* Floating glass navbar that shrinks on scroll */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
        <motion.nav
          aria-label="Primary"
          animate={
            reduceMotion
              ? undefined
              : {
                  paddingTop: isNavScrolled ? 8 : 12,
                  paddingBottom: isNavScrolled ? 8 : 12,
                }
          }
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className={`mx-auto flex w-[90%] flex-wrap items-center justify-between gap-2 rounded-full border transition-all duration-300 ${
            isNavScrolled
              ? 'border-white/12 bg-surface/85 px-4 shadow-[0_12px_40px_rgba(11,10,26,0.8),0_0_32px_rgba(108,77,255,0.22)] backdrop-blur-xl sm:px-5'
              : 'border-white/[0.08] bg-surface/65 px-4 shadow-[0_8px_32px_rgba(11,10,26,0.5)] backdrop-blur-md sm:px-6'
          }`}
        >
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-full font-display text-lg font-extrabold tracking-tight text-primary sm:text-xl"
          >
            <span className="grid size-8 place-items-center rounded-full bg-violet text-amber shadow-[0_0_20px_rgba(108,77,255,0.5)]">
              <Ticket className="size-4" aria-hidden />
            </span>
            <span>Frontrow</span>
          </Link>

          {/* Desktop nav links with animated active pill */}
          <div className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active =
                pathname === item.to ||
                (item.to === '/events' && pathname.startsWith('/events'));
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`relative rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                    active ? 'text-primary' : 'text-muted hover:text-primary'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 380, damping: 30 }
                      }
                      className="absolute inset-0 -z-10 rounded-full border border-violet-glow/30 bg-violet/20 shadow-[0_0_20px_rgba(108,77,255,0.3)]"
                    />
                  )}
                  {item.label}
                </NavLink>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-medium text-muted sm:inline">
                  {user.name}
                </span>
                <MagneticWrap strength={0.18}>
                  <button
                    className={button('ghost', 'h-9 px-3.5 text-xs sm:text-sm')}
                    onClick={signOut}
                  >
                    <LogOut className="size-4" aria-hidden />
                    <span className="hidden sm:inline">Log out</span>
                  </button>
                </MagneticWrap>
              </div>
            ) : (
              <>
                <Link to="/login" className={button('ghost', 'h-9 px-3.5')}>
                  Log in
                </Link>
                <MagneticWrap>
                  <Link to="/register" className={button('accent', 'h-9 px-4')}>
                    Sign up
                  </Link>
                </MagneticWrap>
              </>
            )}

            <button
              type="button"
              onClick={() => setOpenMenuPath((curr) => (curr === pathname ? null : pathname))}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="grid size-9 place-items-center rounded-full border border-white/10 text-muted hover:text-primary md:hidden"
            >
              <span className="flex flex-col gap-1">
                <span className="block h-0.5 w-4 rounded-full bg-current" />
                <span className="block h-0.5 w-3 rounded-full bg-current" />
              </span>
            </button>
          </div>
        </motion.nav>

        {/* Mobile nav drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="glass-panel-elevated mx-auto mt-2 flex w-[90%] flex-col gap-1 rounded-2xl p-3 md:hidden"
            >
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `rounded-full px-4 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-violet/25 text-primary'
                        : 'text-muted hover:bg-white/[0.05] hover:text-primary'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="relative z-20 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={pathname}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {!isSeatRoute && (
        <footer className="relative z-20 mt-24 border-t border-white/[0.08] bg-surface/50 backdrop-blur-md">
          <div className="mx-auto grid w-[90%] gap-10 px-4 py-12 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-full bg-violet text-amber">
                  <Ticket className="size-4" aria-hidden />
                </span>
                <p className="font-display text-2xl font-extrabold text-primary">
                  Frontrow
                </p>
              </div>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
                Concerts, conferences, sport and theatre — step inside the venue before the
                lights go down.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wider text-disabled uppercase">
                Categories
              </p>
              <ul className="mt-3 space-y-2 text-sm capitalize">
                {CATEGORIES.map((category) => (
                  <li key={category}>
                    <Link
                      to={`/events?category=${category}`}
                      className="text-muted transition hover:text-amber"
                    >
                      {category}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </footer>
      )}
    </div>
  );

  if (reduceMotion || isSeatRoute) return shell;

  return (
    <ReactLenis root options={{ lerp: 0.1, smoothWheel: true }}>
      {shell}
    </ReactLenis>
  );
}
