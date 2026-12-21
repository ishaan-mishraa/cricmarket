'use client';

import { CURRENCIES, type Currency } from '@/lib/format';
import { useCurrency } from './CurrencyProvider';

const SYMBOLS: Record<Currency, string> = { INR: '₹', USD: '$', GBP: '£', AUD: '$' };

export default function CurrencySelector() {
  const { currency, setCurrency } = useCurrency();

  return (
    <select
      value={currency}
      onChange={(event) => setCurrency(event.target.value as Currency)}
      aria-label="Currency"
      className="cursor-pointer rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-600"
    >
      {CURRENCIES.map((code) => <option key={code} value={code}>{SYMBOLS[code]} {code}</option>)}
    </select>
  );
}
