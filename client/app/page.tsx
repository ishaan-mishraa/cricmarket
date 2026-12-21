import Link from 'next/link';
import { connection } from 'next/server';
import MetricCard from '@/components/MetricCard';
import PlayerCard from '@/components/PlayerCard';
import { getSeasons, getTeams } from '@/lib/api';

export default async function Dashboard() {
  // Render per request, so a build never depends on the API being up.
  await connection();
  const [season] = await getSeasons();
  const teams = await getTeams(season.year);

  const purse = teams.reduce((sum, team) => sum + (team.team_seasons[0]?.total_purse ?? 0), 0);
  const remaining = teams.reduce((sum, team) => sum + (team.team_seasons[0]?.remaining_purse ?? 0), 0);
  const topPrices = teams
    .flatMap((team) => team.valuations.map((valuation) => ({ ...valuation, team: team.name })))
    .filter((valuation) => valuation.players && valuation.actual_price_local)
    .sort((a, b) => b.actual_price_local! - a.actual_price_local!)
    .slice(0, 6);

  return (
    <div className="space-y-12 pb-12">
      <section className="pt-4">
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">IPL {season.year} auction prices and squads</h1>
        <p className="mt-4 max-w-2xl text-lg text-zinc-400">
          What every team paid for every player since 2021, what is left in each purse, and how the players have performed.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/players" className="rounded-lg bg-zinc-100 px-5 py-2.5 font-semibold text-zinc-900 hover:bg-zinc-300">Browse players</Link>
          <Link href="/teams" className="rounded-lg border border-zinc-700 px-5 py-2.5 font-semibold text-zinc-100 hover:bg-zinc-800">See team purses</Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard title="Total purse" inr={purse} note={`${teams.length} teams`} />
        <MetricCard title="Used" inr={purse - remaining} note="Including retention deductions" />
        <MetricCard title="Left" inr={remaining} note="After the auction" />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold text-zinc-100">Most expensive players, {season.year}</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {topPrices.map(({ players: player, actual_price_local, team }) => player && (
            <PlayerCard key={player.slug} slug={player.slug} name={player.name} role={player.role}
              imageUrl={player.image_url} price={actual_price_local} detail={team} />
          ))}
        </div>
      </section>
    </div>
  );
}
