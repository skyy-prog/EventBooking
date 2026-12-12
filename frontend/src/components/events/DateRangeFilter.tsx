import { CalendarDays } from 'lucide-react';
import { Popover } from 'radix-ui';
import { DayPicker, type DateRange } from 'react-day-picker';
import { button } from '../ui/styles';

function parseDate(value: string) {
  return value ? new Date(`${value}T00:00:00`) : undefined;
}

export function formatCalendarDate(value: Date | undefined) {
  if (!value) return '';
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

export function DateRangeFilter({
  from,
  to,
  onChange,
}: {
  from: string;
  to: string;
  onChange: (range: DateRange | undefined) => void;
}) {
  const selected =
    from || to ? { from: parseDate(from), to: parseDate(to) } : undefined;
  const label =
    from && to
      ? `${from} – ${to}`
      : from
        ? `From ${from}`
        : to
          ? `Until ${to}`
          : 'Any date';

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={button('secondary', 'h-11 w-full justify-start rounded-2xl px-3.5')}
          aria-label={`Choose event date range. Current: ${label}`}
        >
          <CalendarDays className="size-4 shrink-0 text-violet-glow" aria-hidden />
          <span className="truncate">{label}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="glass-panel-elevated z-50 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl p-3 text-primary shadow-[0_0_40px_rgba(108,77,255,0.35)]"
        >
          <DayPicker
            mode="range"
            defaultMonth={selected?.from ?? selected?.to}
            selected={selected}
            onSelect={onChange}
            className="[--rdp-accent-color:#6C4DFF] [--rdp-accent-background-color:#6C4DFF] [--rdp-day_button-border-radius:0.75rem] [--rdp-day_button-height:2.5rem] [--rdp-day_button-width:2.5rem]"
            classNames={{
              month_caption:
                'flex h-10 items-center justify-center font-semibold text-primary',
              nav: 'absolute top-3 right-2 left-2 flex justify-between',
              button_previous:
                'grid size-8 place-items-center rounded-lg text-muted hover:bg-white/10 hover:text-primary',
              button_next:
                'grid size-8 place-items-center rounded-lg text-muted hover:bg-white/10 hover:text-primary',
              weekday: 'p-1 text-xs font-medium text-muted',
              day_button:
                'grid size-10 place-items-center rounded-xl text-sm text-primary hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-amber',
              selected: 'bg-violet text-primary',
              range_start: 'rounded-l-xl bg-violet text-primary',
              range_end: 'rounded-r-xl bg-amber text-ink font-bold',
              range_middle: 'bg-violet/25 text-primary',
              today: 'font-bold text-amber',
            }}
          />
          <Popover.Close asChild>
            <button type="button" className={button('ghost', 'h-9 px-3')}>
              Done
            </button>
          </Popover.Close>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
