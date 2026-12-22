import type { Metadata } from 'next';
import PlayerBrowser from '@/components/PlayerBrowser';
import SeasonTabs from '@/components/SeasonTabs';
import { getPlayers, getSeasons } from '@/lib/api';
import { pickSeason } from '@/lib/params';

export const metadata: Metadata = { title: 'Players' };

export default async function PlayersPage({ searchParams }: PageProps<'/players'>) {
  const params = await searchParams;
  const seasons = await getSeasons();
  const season = params.season === 'all' ? undefined : pickSeason(params.season, seasons).year;

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold tracking-tight">Players</h1>
      <SeasonTabs years={seasons.map(({ year }) => year)} current={season ?? 'all'} withAll />
      <PlayerBrowser players={await getPlayers(season)} season={season} />
    </div>
  );
}
