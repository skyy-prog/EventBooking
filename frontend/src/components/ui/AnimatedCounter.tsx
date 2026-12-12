import NumberFlow from '@number-flow/react';

interface AnimatedCounterProps {
  value: number;
  currency?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function AnimatedCounter({
  value,
  currency = false,
  className = '',
  ariaLabel,
}: AnimatedCounterProps) {
  if (currency) {
    return (
      <NumberFlow
        value={value / 100}
        locales="en-IN"
        format={{
          style: 'currency',
          currency: 'INR',
          maximumFractionDigits: value % 100 === 0 ? 0 : 2,
        }}
        className={className}
        aria-label={ariaLabel}
      />
    );
  }

  return (
    <NumberFlow
      value={value}
      locales="en-IN"
      className={className}
      aria-label={ariaLabel}
    />
  );
}
