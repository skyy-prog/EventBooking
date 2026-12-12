import { SearchX } from 'lucide-react';
import { Suspense, lazy } from 'react';
import { Link, Route, Routes } from 'react-router';
import { Tooltip } from 'radix-ui';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SceneSkeleton } from './components/three/SceneSkeleton';
import { EmptyState } from './components/ui/States';
import { button } from './components/ui/styles';
import { Layout } from './layouts/Layout';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { EventDetailsPage } from './pages/EventDetailsPage';
import { EventsPage } from './pages/EventsPage';
import { LandingPage } from './pages/LandingPage';
import { MyBookingsPage } from './pages/MyBookingsPage';

const SeatBookingPage = lazy(() =>
  import('./features/seat-booking/SeatBookingPage').then((m) => ({
    default: m.SeatBookingPage,
  })),
);

const notFound = (
  <div className="mx-auto w-[90%] px-4 pt-16">
    <EmptyState icon={SearchX} title="Page not found" text="That address doesn't exist.">
      <Link to="/" className={button('accent')}>
        Go to the home page
      </Link>
    </EmptyState>
  </div>
);

export function App() {
  return (
    <Tooltip.Provider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<LandingPage />} />
          <Route path="events" element={<EventsPage />} />
          <Route path="events/:id" element={<EventDetailsPage />} />
          <Route
            path="events/:id/seats"
            element={
              <Suspense
                fallback={
                  <div className="mx-auto w-[90%] px-4 pt-8">
                    <SceneSkeleton label="Entering 3D venue…" className="h-[72vh]" />
                  </div>
                }
              >
                <SeatBookingPage />
              </Suspense>
            }
          />
          <Route path="login" element={<AuthPage key="login" mode="login" />} />
          <Route path="register" element={<AuthPage key="register" mode="register" />} />
          <Route element={<ProtectedRoute />}>
            <Route path="bookings" element={<MyBookingsPage />} />
          </Route>
          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="admin" element={<AdminPage />} />
          </Route>
          <Route path="*" element={notFound} />
        </Route>
      </Routes>
    </Tooltip.Provider>
  );
}
