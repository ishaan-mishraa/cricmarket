'use client';

import { priceChange } from '@/lib/players';
import type { PlayerRow } from '@/types';
import { useCurrency } from './CurrencyProvider';

const STYLE = { up: 'bg-up text-night', down: 'bg-down text-night', new: 'bg-new text-white' };

/** How much more or less a player cost than the season before. Nothing when the price did not change. */
export default function PriceChangeChip({ player }: { player: Pick<PlayerRow, 'price' | 'previous'> }) {
  const { formatPrice } = useCurrency();
  const change = priceChange(player);
  if (!change || change === 'same') return null;
  const before = player.previous?.price ?? null;
  const label = change === 'new' ? 'New'
    : `${change === 'up' ? '▲' : '▼'} ${formatPrice(Math.abs((player.price ?? 0) - (before ?? 0)))}`;
  const title = change === 'new' ? 'Not in a squad the season before' : `${change === 'up' ? 'Up' : 'Down'} from ${formatPrice(before ?? 0)} the season before`;
  return <span title={title} className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${STYLE[change]}`}>{label}</span>;
}
