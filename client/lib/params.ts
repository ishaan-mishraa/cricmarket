import type { Season } from '@/types';

type Param = string | string[] | undefined;

export const readText = (value: Param): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

export function readPage(value: Param): number {
  const page = Number(readText(value));
  return Number.isInteger(page) && page > 0 ? Math.min(page, 1000) : 1;
}

/** Use the requested season if we have it, otherwise the latest one. */
export function pickSeason(value: Param, seasons: Season[]): Season {
  return seasons.find((season) => season.year === Number(readText(value))) ?? seasons[0];
}
