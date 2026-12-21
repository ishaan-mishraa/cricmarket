import type { Metadata } from 'next';
import Pagination from '@/components/Pagination';
import PlayerCard from '@/components/PlayerCard';
import SearchFilter from '@/components/SearchFilter';
import { getPlayers, getSeasons } from '@/lib/api';
import { pickSeason, readPage, readText } from '@/lib/params';

export const metadata: Metadata = { title: 'Players' };

const PAGE_SIZE = 48;

export default async function PlayersPage({ searchParams }: PageProps<'/players'>) {
  const params = await searchParams;
  const search = readText(params.search);
  const role = readText(params.role);
  const page = readPage(params.page);
  const seasons = await getSeasons();
  const season = params.season === 'all' ? undefined : pickSeason(params.season, seasons).year;

  const { players, meta } = await getPlayers({ limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE, search, role, season });

  const hrefFor = (target: number) => {
    const query = new URLSearchParams({ season: String(season ?? 'all'), page: String(target) });
    if (search) query.set('search', search);
    if (role) query.set('role', role);
    return `/players?${query}`;
  };

  return (
    <div className="space-y-6 pb-12">
      <h1 className="pt-4 text-3xl font-bold tracking-tight text-zinc-50">Players</h1>
      <SearchFilter years={seasons.map(({ year }) => year)} season={String(season ?? 'all')} />
      <p className="text-sm text-zinc-500">
        {meta.total} {meta.total === 1 ? 'player' : 'players'}{season ? ` in IPL ${season} squads` : ' since 2021'}
      </p>

      {players.length === 0 ? (
        <p className="py-12 text-center text-zinc-500">No players match this search.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {players.map((player) => {
            const latest = [...player.valuations].sort((a, b) => b.year - a.year)[0];
            return (
              <PlayerCard key={player.id} slug={player.slug} name={player.name} role={player.role}
                imageUrl={player.image_url} price={latest?.actual_price_local ?? null}
                detail={latest && [latest.teams?.name, !season && latest.year].filter(Boolean).join(', ')} />
            );
          })}
        </div>
      )}
      <Pagination page={page} pageCount={Math.ceil(meta.total / PAGE_SIZE)} hrefFor={hrefFor} />
    </div>
  );
}
