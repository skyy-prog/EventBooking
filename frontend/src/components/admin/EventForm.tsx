import { useState, type FormEvent } from 'react';
import { DropdownMenu } from 'radix-ui';
import { errorMessage } from '../../services/api';
import { eventApi, type EventInput } from '../../services';
import { CATEGORIES, type Category, type Event } from '../../types';
import { toLocalInput } from '../../utils/format';
import { toast } from 'sonner';
import { Field } from '../ui/Field';
import { button, field } from '../ui/styles';

interface Props {
  event?: Event; // present when editing
  onDone: () => void;
}

export function EventForm({ event, onDone }: Props) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [category, setCategory] = useState<Category>(event?.category ?? CATEGORIES[0]);
  const originalStart = event ? toLocalInput(event.startsAt) : '';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '');

    const body: Partial<EventInput> = {
      eventCode: text('eventCode'),
      name: text('name'),
      venue: text('venue'),
      category: text('category') as Category,
      ticketPrice: Math.round(Number(text('price')) * 100), // rupees to paise
      description: text('description'),
      imageUrl: text('imageUrl').trim(),
      isFeatured: form.has('isFeatured'),
    };
    // Only send the date if it changed, so past events can still be edited.
    if (text('startsAt') !== originalStart) {
      body.startsAt = new Date(text('startsAt')).toISOString();
    }

    setSaving(true);
    setError('');
    try {
      if (event) await eventApi.update(event._id, body);
      else
        await eventApi.create({
          ...body,
          totalSeats: Number(text('totalSeats')),
        } as EventInput);
      toast.success(event ? 'Changes saved' : 'Event created');
      onDone();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field label="Event name">
          <input
            name="name"
            required
            maxLength={150}
            defaultValue={event?.name}
            className={field}
          />
        </Field>
      </div>
      <Field label="Event code">
        <input
          name="eventCode"
          required
          pattern="[A-Za-z0-9\-]{3,20}"
          title="3 to 20 letters, numbers or hyphens"
          defaultValue={event?.eventCode}
          className={`${field} uppercase`}
        />
      </Field>
      <Field label="Category">
        <input type="hidden" name="category" value={category} />
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button type="button" className={`${field} text-left capitalize`}>
              {category}
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="start"
              sideOffset={4}
              className="glass-panel-elevated z-50 min-w-48 rounded-2xl p-1 shadow-[0_0_40px_rgba(108,77,255,0.3)]"
            >
              {CATEGORIES.map((item) => (
                <DropdownMenu.Item
                  key={item}
                  onSelect={() => setCategory(item)}
                  className="cursor-pointer rounded-xl px-3 py-2 text-sm text-primary capitalize outline-none focus:bg-violet/25 focus:text-primary"
                >
                  {item}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </Field>
      <div className="sm:col-span-2">
        <Field label="Venue">
          <input
            name="venue"
            required
            maxLength={150}
            defaultValue={event?.venue}
            className={field}
          />
        </Field>
      </div>
      <Field label="Date and time">
        <input
          type="datetime-local"
          name="startsAt"
          required
          defaultValue={originalStart}
          className={field}
        />
      </Field>
      <Field label="Ticket price (₹)">
        <input
          type="number"
          name="price"
          required
          min={0}
          step="0.01"
          defaultValue={event && event.ticketPrice / 100}
          className={field}
        />
      </Field>
      {!event && (
        <Field label="Number of seats">
          <input
            type="number"
            name="totalSeats"
            required
            min={1}
            step={1}
            className={field}
          />
        </Field>
      )}
      <div className="sm:col-span-2">
        <Field label="Photo link (optional)">
          <input
            type="url"
            name="imageUrl"
            defaultValue={event?.imageUrl}
            className={field}
          />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Description">
          <textarea
            name="description"
            rows={3}
            maxLength={2000}
            defaultValue={event?.description}
            className={`${field} h-auto py-2.5`}
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm font-medium text-primary sm:col-span-2">
        <input
          type="checkbox"
          name="isFeatured"
          defaultChecked={event?.isFeatured}
          className="size-4 accent-amber"
        />
        Feature on the home page
      </label>
      {error && (
        <p role="alert" className="text-sm text-amber sm:col-span-2">
          {error}
        </p>
      )}
      <div className="flex justify-end sm:col-span-2">
        <button className={button('accent')} disabled={saving}>
          {saving ? 'Saving…' : event ? 'Save changes' : 'Create event'}
        </button>
      </div>
    </form>
  );
}
