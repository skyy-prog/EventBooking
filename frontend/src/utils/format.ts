const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export const formatPrice = (paise: number) =>
  paise === 0 ? 'Free' : money.format(paise / 100);

const date = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('en-IN', options);
  return (iso: string) => formatter.format(new Date(iso));
};

export const formatDate = date({
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
export const formatTime = date({ hour: 'numeric', minute: '2-digit' });
export const formatDay = date({ day: 'numeric' });
export const formatMonth = date({ month: 'short' });

export const hasStarted = (iso: string) => new Date(iso).getTime() <= Date.now();

// <input type="datetime-local"> wants local time as "YYYY-MM-DDTHH:mm".
export function toLocalInput(iso: string) {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}
