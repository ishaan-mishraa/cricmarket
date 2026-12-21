import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { draftPlayer, dropPlayer } from '@/app/actions/draft';
import AIScoutingReport from '@/components/AIScoutingReport';
import PlayerPhoto from '@/components/PlayerPhoto';
import Price from '@/components/Price';
import StatsTable from '@/components/StatsTable';
import TeamLogo from '@/components/TeamLogo';
import ValuationChart from '@/components/ValuationChart';
import { getPlayerBySlug, getSeasons } from '@/lib/api';
import { wikimediaCredit } from '@/lib/format';
import { readText } from '@/lib/params';
import { getSquad, MAX_SQUAD, totalSpent } from '@/lib/squad';
import { createClient } from '@/utils/supabase/server';

export async function generateMetadata({ params }: PageProps<'/players/[slug]'>): Promise<Metadata> {
  const player = await getPlayerBySlug((await params).slug);
  return { title: player?.name ?? 'Player not found' };
}

const button = 'flex w-full items-center justify-center rounded-xl px-6 py-3 font-semibold';

export default async function PlayerProfile({ params, searchParams }: PageProps<'/players/[slug]'>) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const [player, [season]] = await Promise.all([getPlayerBySlug(slug), getSeasons()]);
  if (!player) notFound();

  const history = [...player.valuations].sort((a, b) => b.year - a.year);
  const latest = history[0];
  const seasonPrice = history.find((entry) => entry.year === season.year)?.actual_price_local ?? null;
  const chart = history.flatMap((entry) => entry.actual_price_local
    ? [{ year: entry.year, price: Number(entry.actual_price_local), team: entry.teams?.name ?? '', type: entry.acquisition_type ?? '' }]
    : []).reverse();
  const credit = wikimediaCredit(player.image_url);
  const error = readText(query.error);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const squad = user ? await getSquad(supabase, user.id) : [];

  let draftControl;
  if (squad.some((slot) => slot.player_id === player.id)) {
    draftControl = (
      <form action={dropPlayer.bind(null, player.id, player.slug)}>
        <button type="submit" className={`${button} border border-rose-500/40 text-rose-400 hover:bg-rose-500/10`}>Drop from squad</button>
      </form>
    );
  } else if (seasonPrice === null) {
    draftControl = <p className="text-sm text-zinc-500">Not available to draft for IPL {season.year}</p>;
  } else if (!user) {
    draftControl = <Link href="/login" className={`${button} bg-zinc-100 text-zinc-900 hover:bg-zinc-300`}>Sign in to draft</Link>;
  } else if (squad.length >= MAX_SQUAD) {
    draftControl = <p className="text-sm text-zinc-400">Your squad is full ({MAX_SQUAD} players)</p>;
  } else if (seasonPrice > season.purse - totalSpent(squad)) {
    draftControl = <p className="text-sm text-zinc-400">Not enough purse left</p>;
  } else {
    draftControl = (
      <form action={draftPlayer.bind(null, player.id, player.slug)}>
        <button type="submit" className={`${button} bg-emerald-500 text-zinc-950 hover:bg-emerald-400`}>Draft player</button>
      </form>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <Link href="/players" className="inline-flex items-center gap-2 pt-4 text-sm font-medium text-zinc-400 hover:text-zinc-100">
        <ArrowLeft className="h-4 w-4" /> All players
      </Link>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-4">
          <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 lg:max-w-none">
            <PlayerPhoto name={player.name} src={player.image_url} sizes="(max-width: 1024px) 384px, 400px" preload textClass="text-7xl" />
          </div>
          {credit && <p className="text-xs text-zinc-500"><a href={credit} className="underline hover:text-zinc-300">Photo: Wikimedia Commons</a></p>}
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">{player.name}</h1>
            <p className="mt-1 text-zinc-400">{[player.role, player.nationality].filter(Boolean).join(', ')}</p>
            <p className="mt-1 text-sm text-zinc-500">{[player.batting_style, player.bowling_style].filter(Boolean).join(', ')}</p>
          </div>
          {latest?.teams && (
            <div className="flex items-center gap-4 rounded-xl border border-zinc-800 p-4">
              <TeamLogo name={latest.teams.name} />
              <div>
                <p className="text-sm text-zinc-500">{latest.year === season.year ? 'Current team' : `Last IPL team (${latest.year})`}</p>
                <p className="font-semibold text-zinc-100">{latest.teams.name}</p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/20 p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              {latest && (
                <div>
                  <h2 className="text-sm text-zinc-500">IPL {latest.year} price{latest.acquisition_type && ` (${latest.acquisition_type.toLowerCase()})`}</h2>
                  <p className="mt-1 text-4xl font-bold text-emerald-400"><Price inr={latest.actual_price_local} /></p>
                </div>
              )}
              <div className="w-full sm:w-auto">{draftControl}</div>
            </div>
            {error && <p role="alert" className="mt-4 text-sm text-rose-400">{error}</p>}
            {chart.length > 0 && (
              <div className="mt-6 border-t border-zinc-800 pt-6">
                <h3 className="mb-4 text-sm text-zinc-500">Price by season</h3>
                <ValuationChart data={chart} />
              </div>
            )}
          </section>
          <StatsTable stats={player.player_stats} />
          <AIScoutingReport slug={player.slug} signedIn={!!user} />
        </div>
      </div>
    </div>
  );
}
