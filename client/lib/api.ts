import 'server-only';
import { connection } from 'next/server';
import type { Player, PlayerPage, Season, Team } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function request(path: string): Promise<Response> {
  if (!API_URL) throw new Error('NEXT_PUBLIC_API_URL is not defined');
  // Fetch per request, so a build never depends on the API being up.
  await connection();
  return fetch(`${API_URL}${path}`, { next: { revalidate: 3600 } });
}

async function getJson<T>(path: string): Promise<T> {
  const res = await request(path);
  if (!res.ok) throw new Error(`API ${path} returned ${res.status}`);
  return res.json();
}

/** Newest season first. */
export async function getSeasons(): Promise<Season[]> {
  const { seasons } = await getJson<{ seasons: Season[] }>('/seasons');
  if (seasons.length === 0) throw new Error('No seasons in the database');
  return seasons;
}

export async function getTeams(season: number): Promise<Team[]> {
  return (await getJson<{ teams: Team[] }>(`/teams?season=${season}`)).teams;
}

export async function getPlayers(options: {
  limit: number;
  offset: number;
  search?: string;
  role?: string;
  season?: number;
}): Promise<PlayerPage> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  return getJson<PlayerPage>(`/players?${params}`);
}

/** Returns null when the player does not exist. */
export async function getPlayerBySlug(slug: string): Promise<Player | null> {
  const res = await request(`/players/${encodeURIComponent(slug)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Player lookup returned ${res.status}`);
  return (await res.json()).player;
}
