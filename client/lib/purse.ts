import type { Team } from '@/types';

export interface Purse {
  total: number;
  /** Retained, traded and drafted players. */
  before: number;
  auction: number;
  left: number;
}

export interface PurseSegment {
  label: string;
  amount: number;
  tone: 'before' | 'auction' | 'left';
}

/** Money already spent is grey. Money still available is green. */
export const PURSE_TONES: Record<PurseSegment['tone'], string> = {
  before: 'bg-zinc-500',
  auction: 'bg-zinc-300',
  left: 'bg-emerald-500',
};

export const purseSegments = ({ before, auction, left }: Purse): PurseSegment[] => [
  { label: 'Spent before the auction', amount: before, tone: 'before' },
  { label: 'Spent at the auction', amount: auction, tone: 'auction' },
  { label: 'Left', amount: left, tone: 'left' },
];

/** The team's purse for the season it was loaded for, or null if it did not play that season. */
export function toPurse(team: Team): Purse | null {
  const row = team.team_seasons[0];
  if (!row) return null;
  const left = row.remaining_purse ?? 0;
  const auction = row.auction_spend ?? 0;
  return { total: row.total_purse, left, auction, before: Math.max(row.total_purse - auction - left, 0) };
}
