import { Ticket } from 'lucide-react';
import { Link, Outlet } from 'react-router';

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-white text-slate-900 antialiased">
      <header className="border-b border-slate-200">
        <nav className="mx-auto flex h-16 w-[90%] items-center px-4">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <Ticket className="size-5" aria-hidden="true" />
            Event Booking
          </Link>
        </nav>
      </header>
      <main className="mx-auto w-[90%] px-4 py-16">
        <Outlet />
      </main>
    </div>
  );
}
