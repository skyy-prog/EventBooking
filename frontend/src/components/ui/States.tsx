import { RotateCw, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { button } from './styles';

export const Skeleton = ({ className = '' }: { className?: string }) => (
  <div
    className={`relative overflow-hidden rounded-2xl border border-white/[0.05] bg-surface-elevated/60 ${className}`}
    aria-hidden
  >
    <div className="absolute inset-0 animate-pulse bg-linear-to-r from-transparent via-violet/10 to-transparent" />
  </div>
);

interface EmptyProps {
  icon: LucideIcon;
  title: string;
  text: string;
  children?: ReactNode;
}

export function EmptyState({ icon: Icon, title, text, children }: EmptyProps) {
  return (
    <div className="glass-panel flex flex-col items-center rounded-2xl px-6 py-14 text-center shadow-[0_0_40px_rgba(108,77,255,0.12)]">
      <div className="grid size-14 place-items-center rounded-full border border-violet/30 bg-violet/15 text-violet-glow shadow-[0_0_24px_rgba(108,77,255,0.3)]">
        <Icon className="size-7" aria-hidden />
      </div>
      <h3 className="mt-4 text-lg font-bold text-primary">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-muted">{text}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert">
      <EmptyState icon={TriangleAlert} title="This didn't load" text={message}>
        <button className={button('secondary')} onClick={onRetry}>
          <RotateCw className="size-4" aria-hidden /> Try again
        </button>
      </EmptyState>
    </div>
  );
}
