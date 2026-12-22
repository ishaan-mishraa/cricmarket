'use client';

import { useCurrency } from './CurrencyProvider';

/** Shows an INR amount in the selected currency. Null means the price was never published. */
export default function Price({ inr, format = 'short' }: { inr: number | null; format?: 'short' | 'full' }) {
  const { formatPrice } = useCurrency();
  if (inr === null) return <span className="text-sm font-normal text-zinc-400">Not disclosed</span>;
  return <>{formatPrice(inr, format)}</>;
}
