import 'server-only';
import { cache } from 'react';
import { connection } from 'next/server';
import { toPlayerRow } from './players';
import type { Player, PlayerPage, PlayerRow, Season, Team } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const TIMEOUT_MS = 6000;

async function request(path: string): Promise<Response> {
  if (!API_URL) throw new Error('NEXT_PUBLIC_API_URL is not defined');
  // Fetch per request, so a build never depends on the API being up.
  await connection();
  const load = () => fetch(`${API_URL}${path}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  // A request occasionally hangs or drops. Trying once more is faster than waiting, and better than an error page.
  return load().catch(load);
}

async function getJson<T>(path: string): Promise<T> {
  const res = await request(path);
  if (!res.ok) throw new Error(`API ${path} returned ${res.status}`);
  return res.json();
}

/** Newest season first. */
export const getSeasons = cache(async (): Promise<Season[]> => {
  const { seasons } = await getJson<{ seasons: Season[] }>('/seasons');
  if (seasons.length === 0) throw new Error('No seasons in the database');
  return seasons;
});

export async function getTeams(season: number): Promise<Team[]> {
  return (await getJson<{ teams: Team[] }>(`/teams?season=${season}`)).teams;
}

/** Everyone in one season's squads or, without a season, every player with their latest price. */
export async function getPlayers(season?: number): Promise<PlayerRow[]> {
  const getPage = (offset: number) =>
    getJson<PlayerPage>(`/players?limit=1000&offset=${offset}${season ? `&season=${season}` : ''}`);

  const first = await getPage(0);
  const { total, limit } = first.meta; // the API may allow fewer per request than we asked for
  const offsets = Array.from({ length: Math.max(Math.ceil(total / limit) - 1, 0) }, (_, i) => (i + 1) * limit);
  const rest = await Promise.all(offsets.map(getPage));
  return [first, ...rest].flatMap((page) => page.players.map((player) => toPlayerRow(player, !season)));
}

/** Returns null when the player does not exist. */
export const getPlayerBySlug = cache(async (slug: string): Promise<Player | null> => {
  const res = await request(`/players/${encodeURIComponent(slug)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Player lookup returned ${res.status}`);
  return (await res.json()).player;
});
