import { clsx } from 'clsx';

const base =
  'inline-flex items-center justify-center gap-2 rounded-full text-sm font-semibold transition-all duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100';

const variants = {
  // Amber primary CTA with glow (also mapped cleanly)
  accent:
    'bg-amber text-ink shadow-[0_0_28px_rgba(255,176,32,0.35)] hover:brightness-110 hover:shadow-[0_0_38px_rgba(255,176,32,0.5)]',
  // Electric violet primary button
  primary:
    'bg-violet text-primary shadow-[0_0_30px_rgba(108,77,255,0.35)] hover:bg-violet-glow hover:shadow-[0_0_40px_rgba(143,123,255,0.5)]',
  // Glass secondary button
  secondary:
    'border border-white/10 bg-surface-elevated/70 text-primary backdrop-blur-md hover:border-violet-glow/50 hover:bg-surface-elevated',
  // Subtle ghost button
  ghost: 'text-muted hover:bg-white/[0.06] hover:text-primary',
  // Danger/cancel in palette (amber/ink border or muted high-contrast pill)
  danger:
    'border border-amber/40 bg-amber/15 text-amber hover:bg-amber hover:text-ink',
};

export const button = (
  variant: keyof typeof variants = 'primary',
  size = 'h-11 px-5',
  extra?: string,
) => clsx(base, variants[variant], size, extra);

export const field =
  'h-11 w-full min-w-0 rounded-2xl border border-white/10 bg-surface/80 px-4 text-sm text-primary placeholder:text-muted/70 backdrop-blur-md transition focus:border-violet-glow focus:ring-4 focus:ring-violet/20 focus:outline-none';
