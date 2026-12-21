'use client';

import { PURSE_TONES, type PurseSegment } from '@/lib/purse';
import { useCurrency } from './CurrencyProvider';

export default function PurseBar({ segments, className = 'h-2' }: { segments: PurseSegment[]; className?: string }) {
  const { formatPrice } = useCurrency();
  const describe = ({ label, amount }: PurseSegment) => `${label}: ${formatPrice(amount)}`;
  return (
    <span role="img" aria-label={segments.map(describe).join(', ')} className={`flex w-full gap-0.5 overflow-hidden rounded-full ${className}`}>
      {segments.filter(({ amount }) => amount > 0).map((segment) => (
        <span
          key={segment.label}
          title={describe(segment)}
          className={`min-w-[3px] ${PURSE_TONES[segment.tone]}`}
          style={{ flex: `${segment.amount} 0 0` }}
        />
      ))}
    </span>
  );
}
