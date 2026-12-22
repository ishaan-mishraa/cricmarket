import { searchByName } from './search';
import type { PlayerRow, PlayerSummary } from '@/types';

/** Flatten an API player to one row, using their latest season. With full history, also note the season before. */
export function toPlayerRow({ valuations, ...player }: PlayerSummary, hasHistory = false): PlayerRow {
  const latest = valuations.reduce<PlayerSummary['valuations'][number] | null>(
    (best, entry) => (best && best.year >= entry.year ? best : entry), null);
  const before = latest && valuations.find((entry) => entry.year === latest.year - 1);
  return {
    slug: player.slug,
    name: player.name,
    role: player.role,
    nationality: player.nationality,
    imageUrl: player.image_url,
    team: latest?.teams?.name ?? null,
    year: latest?.year ?? null,
    price: latest?.actual_price_local ?? null,
    type: latest?.acquisition_type ?? null,
    ...(hasHistory && latest && latest.year > 2021 && {
      previous: before ? { price: before.actual_price_local, team: before.teams?.name ?? null } : null,
    }),
  };
}

export const SORT_OPTIONS = [
  { value: 'price', label: 'Highest price' },
  { value: 'lowest', label: 'Lowest price' },
  { value: 'name', label: 'Name, A to Z' },
];

export interface PlayerFilters {
  search: string;
  role: string;
  team: string;
  country: string;
  sort: string;
}

export function filterPlayers(players: PlayerRow[], { search, role, team, country, sort }: PlayerFilters): PlayerRow[] {
  const matches = players.filter((player) =>
    (!role || player.role === role) && (!team || player.team === team) && (!country || player.nationality === country));
  const byName = (a: PlayerRow, b: PlayerRow) => a.name.localeCompare(b.name);
  // Unpublished prices always go last.
  const byPrice = (direction: 1 | -1) => (a: PlayerRow, b: PlayerRow) => {
    if (a.price === null || b.price === null) return Number(a.price === null) - Number(b.price === null) || byName(a, b);
    return direction * (a.price - b.price) || byName(a, b);
  };
  return searchByName(matches, search)
    .toSorted(sort === 'name' ? byName : byPrice(sort === 'lowest' ? 1 : -1));
}

/** Players bought in the auction room, as opposed to retained, traded or signed later. */
export const isAuctionBuy = ({ type }: Pick<PlayerRow, 'type'>) => type === 'Auction' || type === 'Right to Match';

export const isOverseas = ({ nationality }: Pick<PlayerRow, 'nationality'>) => nationality !== null && nationality !== 'India';

/** Add each player's price from the season before, so changes can be shown. */
export function withPrevious(current: PlayerRow[], previous: PlayerRow[] | null): PlayerRow[] {
  if (!previous) return current;
  const earlier = new Map(previous.map((player) => [player.slug, player]));
  return current.map((player) => {
    const before = earlier.get(player.slug);
    return { ...player, previous: before ? { price: before.price, team: before.team } : null };
  });
}

export type PriceChange = 'up' | 'down' | 'same' | 'new';

/** How a price compares with the season before. Null when that season is not loaded. */
export function priceChange({ price, previous }: Pick<PlayerRow, 'price' | 'previous'>): PriceChange | null {
  if (previous === undefined) return null;
  if (previous === null) return 'new';
  if (price === null || previous.price === null || price === previous.price) return 'same';
  return price > previous.price ? 'up' : 'down';
}

/** "Matheesha Pathirana" -> ["Matheesha", "Pathirana"], "Quinton de Kock" -> ["Quinton", "de Kock"] */
export function splitName(name: string): [string, string] {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return ['', name.trim()];
  let start = words.length - 1;
  while (start > 1 && /^(de|du|van|der|von|ul|al)$/i.test(words[start - 1])) start--;
  return [words.slice(0, start).join(' '), words.slice(start).join(' ')];
}
