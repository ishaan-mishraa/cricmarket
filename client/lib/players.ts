import { searchByName } from './search';
import type { PlayerRow, PlayerSummary } from '@/types';

/** Flatten an API player to one row, using their latest season. */
export function toPlayerRow({ valuations, ...player }: PlayerSummary): PlayerRow {
  const latest = valuations.reduce<PlayerSummary['valuations'][number] | null>(
    (best, entry) => (best && best.year >= entry.year ? best : entry), null);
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
