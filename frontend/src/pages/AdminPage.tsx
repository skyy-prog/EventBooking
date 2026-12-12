import {
  Armchair,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { EventForm } from '../components/admin/EventForm';
import { Field } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { button, field } from '../components/ui/styles';
import { useAsync } from '../hooks/useAsync';
import { errorMessage } from '../services/api';
import { eventApi } from '../services';
import type { Event } from '../types';
import { formatDate, formatPrice, hasStarted } from '../utils/format';

type Dialog = { type: 'create' } | { type: 'edit' | 'seats' | 'delete'; event: Event };

export function AdminPage() {
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<Dialog>();
  const { data, error, loading, reload } = useAsync(
    () => eventApi.list({ when: 'all', page, limit: 10 }),
    String(page),
  );

  const close = () => setDialog(undefined);
  const done = () => {
    close();
    reload();
  };

  async function addSeats(e: FormEvent<HTMLFormElement>, event: Event) {
    e.preventDefault();
    const seats = Number(new FormData(e.currentTarget).get('seats'));
    try {
      await eventApi.addSeats(event._id, seats);
      toast.success(`Added ${seats} seats`);
      done();
    } catch (err) {
      toast.error(errorMessage(err));
      close();
    }
  }

  async function remove(event: Event) {
    try {
      await eventApi.remove(event._id);
      toast.success('Event deleted');
    } catch (err) {
      toast.error(errorMessage(err));
    }
    done();
  }

  const actions = (event: Event) => (
    <div className="flex justify-end gap-1">
      <button
        className={button('ghost', 'size-9')}
        onClick={() => setDialog({ type: 'seats', event })}
        disabled={hasStarted(event.startsAt)}
        aria-label={`Add seats to ${event.name}`}
        title="Add seats"
      >
        <Armchair className="size-4" />
      </button>
      <button
        className={button('ghost', 'size-9')}
        onClick={() => setDialog({ type: 'edit', event })}
        aria-label={`Edit ${event.name}`}
        title="Edit"
      >
        <Pencil className="size-4" />
      </button>
      <button
        className={button('ghost', 'size-9')}
        onClick={() => setDialog({ type: 'delete', event })}
        aria-label={`Delete ${event.name}`}
        title="Delete"
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );

  return (
    <div className="mx-auto w-[90%] px-4 pt-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-widest text-amber uppercase">
            Control Room
          </p>
          <h1 className="mt-1 text-4xl font-extrabold">Manage events</h1>
        </div>
        <button
          className={button('accent')}
          onClick={() => setDialog({ type: 'create' })}
        >
          <Plus className="size-4" aria-hidden /> New event
        </button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <Skeleton className="h-96" />
      ) : !data?.data.length ? (
        <EmptyState
          icon={CalendarPlus}
          title="No events yet"
          text="Create your first event."
        />
      ) : (
        <ul className="glass-panel overflow-hidden rounded-2xl">
          {data.data.map((event) => {
            const sold = event.totalSeats - event.availableSeats;
            return (
              <li
                key={event._id}
                className="grid items-center gap-3 border-b border-white/[0.08] p-4 last:border-0 md:grid-cols-[minmax(0,2fr)_1fr_6rem_1fr_7.5rem]"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-primary">{event.name}</p>
                  <p className="truncate text-sm text-muted">
                    {event.eventCode}, {event.venue}
                  </p>
                </div>
                <p className="text-sm text-primary">
                  {formatDate(event.startsAt)}
                  {hasStarted(event.startsAt) && (
                    <span className="text-disabled"> (past)</span>
                  )}
                </p>
                <p className="text-sm font-semibold text-amber">
                  {formatPrice(event.ticketPrice)}
                </p>
                <div className="text-sm">
                  <p className="text-muted">
                    {sold} of {event.totalSeats} booked
                  </p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-linear-to-r from-violet to-amber"
                      style={{
                        width: `${(sold / Math.max(event.totalSeats, 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
                {actions(event)}
              </li>
            );
          })}
        </ul>
      )}

      {data && data.meta.pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-4">
          <button
            className={button('secondary', 'size-10')}
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="text-sm text-muted">
            Page {page} of {data.meta.pages}
          </span>
          <button
            className={button('secondary', 'size-10')}
            disabled={page >= data.meta.pages}
            onClick={() => setPage(page + 1)}
            aria-label="Next page"
          >
            <ChevronRight className="size-4" />
          </button>
        </nav>
      )}

      {dialog?.type === 'create' && (
        <Modal title="New event" onClose={close}>
          <EventForm onDone={done} />
        </Modal>
      )}
      {dialog?.type === 'edit' && (
        <Modal title="Edit event" onClose={close}>
          <EventForm event={dialog.event} onDone={done} />
        </Modal>
      )}
      {dialog?.type === 'seats' && (
        <Modal title="Add seats" onClose={close}>
          <form onSubmit={(e) => addSeats(e, dialog.event)}>
            <p className="mb-4 text-sm text-muted">
              {dialog.event.name} has {dialog.event.totalSeats} seats,{' '}
              {dialog.event.availableSeats} still available.
            </p>
            <Field label="Seats to add">
              <input
                type="number"
                name="seats"
                required
                min={1}
                step={1}
                autoFocus
                className={field}
              />
            </Field>
            <div className="mt-5 flex justify-end">
              <button className={button('accent')}>Add seats</button>
            </div>
          </form>
        </Modal>
      )}
      {dialog?.type === 'delete' && (
        <Modal title="Delete this event?" onClose={close}>
          <p className="text-muted">
            {dialog.event.name} will be removed. Events with bookings can't be deleted.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button className={button('secondary')} onClick={close}>
              Keep event
            </button>
            <button className={button('danger')} onClick={() => remove(dialog.event)}>
              Delete event
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
