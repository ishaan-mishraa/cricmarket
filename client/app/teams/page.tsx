import type { Metadata } from 'next';
import SeasonTabs from '@/components/SeasonTabs';
import TeamCard from '@/components/TeamCard';
import { getSeasons, getTeams } from '@/lib/api';
import { pickSeason } from '@/lib/params';

export const metadata: Metadata = { title: 'Teams' };

export default async function TeamsPage({ searchParams }: PageProps<'/teams'>) {
  const seasons = await getSeasons();
  const season = pickSeason((await searchParams).season, seasons);

  // Gujarat and Lucknow joined in 2022, so skip teams with no purse that season.
  const teams = (await getTeams(season.year)).flatMap((team) => {
    const purse = team.team_seasons[0];
    if (!purse) return [];
    return [{
      name: team.name,
      purse: purse.total_purse,
      remaining: purse.remaining_purse ?? 0,
      roster: team.valuations
        .flatMap(({ players: player, actual_price_local }) =>
          player ? [{ name: player.name, role: player.role, slug: player.slug, price: actual_price_local }] : [])
        .sort((a, b) => (b.price ?? 0) - (a.price ?? 0)),
    }];
  });

  return (
    <div className="space-y-6 pb-12">
      <div className="pt-4">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-50">Teams, IPL {season.year}</h1>
        <p className="mt-2 text-zinc-400">
          Purse left after the auction. It can differ from the sum of player prices because of retention deductions and replacement signings.
        </p>
      </div>
      <SeasonTabs seasons={seasons} current={season.year} />
      <div className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-3">
        {teams.map((team) => <TeamCard key={`${season.year}-${team.name}`} team={team} />)}
      </div>
    </div>
  );
}
