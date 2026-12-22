'use client';

import { CURRENCIES, type Currency } from '@/lib/format';
import { useCurrency } from './CurrencyProvider';

const SYMBOLS: Record<Currency, string> = { INR: '₹', USD: '$', GBP: '£', AUD: 'A$' };

/** One tap to switch, instead of a drop-down. */
export default function CurrencySelector() {
  const { currency, setCurrency } = useCurrency();
  return (
    <div role="radiogroup" aria-label="Show prices in" className="flex rounded-full border border-line bg-raised p-0.5">
      {CURRENCIES.map((code) => (
        <button
          key={code} type="button" role="radio" aria-checked={code === currency} aria-label={code} title={code}
          onClick={() => setCurrency(code)}
          className={`min-w-9 rounded-full px-2.5 py-1 text-sm font-semibold transition-colors ${code === currency ? 'bg-chalk text-night' : 'text-haze hover:text-chalk'}`}
        >
          {SYMBOLS[code]}
        </button>
      ))}
    </div>
  );
}
