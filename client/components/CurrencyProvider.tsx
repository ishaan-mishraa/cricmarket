'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { formatFull, formatShort, type Currency } from '@/lib/format';

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  /** Takes an amount in INR. */
  formatPrice: (amountInInr: number, style?: 'short' | 'full') => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export function CurrencyProvider({ children, rates }: { children: ReactNode; rates: Record<Currency, number> }) {
  const [currency, setCurrency] = useState<Currency>('INR');

  const formatPrice = (amountInInr: number, style: 'short' | 'full' = 'short') =>
    (style === 'short' ? formatShort : formatFull)(amountInInr * rates[currency], currency);

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatPrice }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used within CurrencyProvider');
  return context;
}
