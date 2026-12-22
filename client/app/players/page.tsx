import type { Metadata } from 'next';
import PlayerBrowser from '@/components/PlayerBrowser';
import SeasonTabs from '@/components/SeasonTabs';
import { getPlayers, getSeasons } from '@/lib/api';
import { pickSeason } from '@/lib/params';
import { withPrevious } from '@/lib/players';

export const metadata: Metadata = { title: 'Players' };

export default async function PlayersPage({ searchParams }: PageProps<'/players'>) {
  const params = await searchParams;
  const seasons = await getSeasons();
  const season = params.season === 'all' ? undefined : pickSeason(params.season, seasons).year;

  return (
    <div className="space-y-5">
      <h1 className="display text-6xl sm:text-7xl">Players</h1>
      <SeasonTabs years={seasons.map(({ year }) => year)} current={season ?? 'all'} withAll />
      <PlayerBrowser season={season} players={season && seasons.some(({ year }) => year === season - 1)
        ? withPrevious(...(await Promise.all([getPlayers(season), getPlayers(season - 1)])))
        : await getPlayers(season)} />
    </div>
  );
}
