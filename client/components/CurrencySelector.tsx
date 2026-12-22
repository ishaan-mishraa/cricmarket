'use client';

import { CURRENCIES, type Currency } from '@/lib/format';
import { useCurrency } from './CurrencyProvider';
import Select from './Select';

const SYMBOLS: Record<Currency, string> = { INR: '₹', USD: '$', GBP: '£', AUD: 'A$' };

export default function CurrencySelector() {
  const { currency, setCurrency } = useCurrency();
  return (
    <Select compact label="Currency" value={currency} onChange={(event) => setCurrency(event.target.value as Currency)}>
      {CURRENCIES.map((code) => <option key={code} value={code}>{SYMBOLS[code]} {code}</option>)}
    </Select>
  );
}
