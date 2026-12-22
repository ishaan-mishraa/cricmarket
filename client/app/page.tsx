import Link from 'next/link';
import MarketMap, { MarketLegend } from '@/components/MarketMap';
import PlayerCard from '@/components/PlayerCard';
import Price from '@/components/Price';
import PurseBoard from '@/components/PurseBoard';
import { getPlayers, getSeasons, getTeams } from '@/lib/api';
import { isAuctionBuy, withPrevious } from '@/lib/players';
import { toPurse } from '@/lib/purse';

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export default async function Home() {
  const seasons = await getSeasons();
  const [season] = seasons;
  const hasPrevious = seasons.some(({ year }) => year === season.year - 1);
  const [teams, current, previous] = await Promise.all([
    getTeams(season.year), getPlayers(season.year), hasPrevious ? getPlayers(season.year - 1) : null,
  ]);
  const players = withPrevious(current, previous);

  const rows = teams.flatMap((team) => {
    const purse = toPurse(team);
    return purse ? [{ name: team.name, purse }] : [];
  });
  const bought = players.filter(isAuctionBuy);
  const topBuys = bought.toSorted((a, b) => (b.price ?? 0) - (a.price ?? 0)).slice(0, 6);
  const spent = sum(players.map((player) => player.price ?? 0));

  return (
    <div className="space-y-20">
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div>
            <h1 className="display text-balance text-6xl sm:text-8xl">IPL {season.year}, priced</h1>
            <p className="mt-4 max-w-xl text-pretty text-lg text-haze">
              All {players.filter((player) => player.price).length} players in this season&apos;s squads, worth <Price inr={spent} /> together.
              Each tile is a player, sized by price and grouped by team. Its colour shows how the price changed since {season.year - 1}.
            </p>
          </div>
          {hasPrevious && <MarketLegend players={players} season={season.year} />}
        </div>
        <MarketMap players={players} season={season.year} />
        <p className="text-sm text-dim">Point at a tile for details, or open it to see the player. Prices without a published figure are left out.</p>
      </section>

      {topBuys.length > 0 && (
        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="display text-4xl sm:text-5xl">Top buys</h2>
              <p className="mt-2 text-haze">{bought.length} players were sold at the {season.year} auction for <Price inr={sum(rows.map(({ purse }) => purse.auction))} />.</p>
            </div>
            <Link href="/players" className="font-semibold text-violet hover:text-chalk">All players</Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {topBuys.map((player) => <li key={player.slug}><PlayerCard player={player} /></li>)}
          </ul>
        </section>
      )}

      <section>
        <h2 className="display text-4xl sm:text-5xl">Money left</h2>
        <p className="mb-6 mt-2 text-haze">
          Every team had <Price inr={season.purse} /> to spend. Together they have <Price inr={sum(rows.map(({ purse }) => purse.left))} /> left.
        </p>
        <PurseBoard rows={rows} season={season.year} />
      </section>
    </div>
  );
}
