import { getPlayers } from '@/lib/api';
import { teamStyle } from '@/lib/teams';

export interface SearchEntry {
  slug: string;
  name: string;
  team: string | null;
  short: string;
  year: number | null;
  price: number | null;
  imageUrl: string | null;
}

/** Every player, for the search box in the menu. The CDN keeps it for an hour, so it rarely reaches the API. */
export async function GET() {
  const players = await getPlayers();
  const entries: SearchEntry[] = players.map(({ slug, name, team, year, price, imageUrl }) => ({
    slug, name, team, short: teamStyle(team).short, year, price, imageUrl,
  }));
  return Response.json(entries, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
