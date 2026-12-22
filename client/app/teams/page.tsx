import type { Metadata } from 'next';
import Price from '@/components/Price';
import PurseBoard from '@/components/PurseBoard';
import SeasonTabs from '@/components/SeasonTabs';
import { getPlayers, getSeasons, getTeams } from '@/lib/api';
import { pickSeason } from '@/lib/params';
import { isOverseas } from '@/lib/players';
import { toPurse } from '@/lib/purse';

export const metadata: Metadata = { title: 'Teams' };

export default async function TeamsPage({ searchParams }: PageProps<'/teams'>) {
  const seasons = await getSeasons();
  const season = pickSeason((await searchParams).season, seasons);
  const [teams, players] = await Promise.all([getTeams(season.year), getPlayers(season.year)]);

  // Gujarat and Lucknow joined in 2022, so teams without a purse that season are left out.
  const rows = teams.flatMap((team) => {
    const purse = toPurse(team);
    if (!purse) return [];
    const squad = players.filter((player) => player.team === team.name).toSorted((a, b) => (b.price ?? 0) - (a.price ?? 0));
    return [{ name: team.name, purse, squad: { players: squad.length, overseas: squad.filter(isOverseas).length, top: squad[0] ?? null } }];
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Teams</h1>
        <p className="mt-2 max-w-prose text-zinc-400">
          How each team used its <Price inr={season.purse} /> purse for IPL {season.year}. Choose a team to see its squad.
        </p>
      </div>
      <SeasonTabs years={seasons.map(({ year }) => year)} current={season.year} />
      <PurseBoard rows={rows} season={season.year} />
    </div>
  );
}
