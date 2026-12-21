import Form from 'next/form';
import Link from 'next/link';
import { Search } from 'lucide-react';
import PlayerCard from '@/components/PlayerCard';
import Price from '@/components/Price';
import PurseBoard from '@/components/PurseBoard';
import { getPlayers, getSeasons, getTeams } from '@/lib/api';
import { isAuctionBuy } from '@/lib/players';
import { toPurse } from '@/lib/purse';

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export default async function Home() {
  const [season] = await getSeasons();
  const [teams, players] = await Promise.all([getTeams(season.year), getPlayers(season.year)]);

  const rows = teams.flatMap((team) => {
    const purse = toPurse(team);
    return purse ? [{ name: team.name, purse }] : [];
  });
  const bought = players.filter(isAuctionBuy);
  const [topBuy, ...nextBuys] = bought.toSorted((a, b) => (b.price ?? 0) - (a.price ?? 0)).slice(0, 7);

  return (
    <div className="space-y-16">
      <div className="space-y-8">
        <section className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl">
              IPL {season.year}: {bought.length} players sold for <Price inr={sum(rows.map(({ purse }) => purse.auction))} />
            </h1>
            <p className="mt-4 text-pretty text-lg text-zinc-400">
              See what every team paid for its players, back to 2021, and what is left in each purse.
            </p>
          </div>
          <Form action="/players" role="search" className="relative w-full sm:w-80">
            <Search aria-hidden className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
            <input
              type="search" name="search" required aria-label="Search players by name" placeholder="Search for a player"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 py-3 pl-10 pr-3 text-zinc-100 placeholder-zinc-400 transition-colors hover:border-zinc-500"
            />
          </Form>
        </section>

        {topBuy && (
          <section>
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-semibold">Top buys at the auction</h2>
              <Link href="/players" className="text-sm font-medium text-zinc-400 hover:text-zinc-100">See all players</Link>
            </div>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-[minmax(0,2.4fr)_repeat(3,minmax(0,1fr))]">
              <li className="col-span-2 sm:row-span-2 lg:col-span-1"><PlayerCard player={topBuy} large /></li>
              {nextBuys.map((player, i) => (
                // Three columns have room for five cards beside the large one, so the sixth is hidden there.
                <li key={player.slug} className={i === 5 ? 'sm:max-lg:hidden' : ''}><PlayerCard player={player} /></li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <section>
        <h2 className="text-xl font-semibold">What each team has left</h2>
        <p className="mb-5 mt-1 text-zinc-400">
          Every team had <Price inr={season.purse} /> to spend. Together they have <Price inr={sum(rows.map(({ purse }) => purse.left))} /> left.
        </p>
        <PurseBoard rows={rows} season={season.year} />
      </section>
    </div>
  );
}
