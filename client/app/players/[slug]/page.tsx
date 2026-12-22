import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { draftPlayer, dropPlayer } from '@/app/actions/draft';
import AIScoutingReport from '@/components/AIScoutingReport';
import Flag from '@/components/Flag';
import PriceChangeChip from '@/components/PriceChangeChip';
import PlayerPhoto from '@/components/PlayerPhoto';
import Price from '@/components/Price';
import PriceHistory from '@/components/PriceHistory';
import StatsTable from '@/components/StatsTable';
import SubmitButton from '@/components/SubmitButton';
import { getPlayerBySlug, getSeasons } from '@/lib/api';
import { wikimediaCredit } from '@/lib/format';
import { readText } from '@/lib/params';
import { splitName } from '@/lib/players';
import { playingStyle, roleLabel } from '@/lib/roles';
import { getSquad, MAX_SQUAD, totalSpent } from '@/lib/squad';
import { teamSlug, teamTint } from '@/lib/teams';
import { createClient } from '@/utils/supabase/server';

// The AI notes run here. Gemini gets at most a few attempts, so a minute is plenty.
export const maxDuration = 60;

export async function generateMetadata({ params }: PageProps<'/players/[slug]'>): Promise<Metadata> {
  const player = await getPlayerBySlug((await params).slug);
  return { title: player?.name ?? 'Player not found' };
}

const button = 'block w-full rounded-lg px-6 py-3 text-center font-semibold transition-colors disabled:opacity-60';

export default async function PlayerProfile({ params, searchParams }: PageProps<'/players/[slug]'>) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const [player, [season]] = await Promise.all([getPlayerBySlug(slug), getSeasons()]);
  if (!player) notFound();

  const latest = player.valuations.toSorted((a, b) => b.year - a.year)[0];
  const team = latest?.teams?.name ?? null;
  const latestPrice = latest?.actual_price_local === null || !latest ? null : Number(latest.actual_price_local);
  const earlier = latest && player.valuations.find((entry) => entry.year === latest.year - 1);
  // The first season on record has nothing to compare with.
  const previous = !latest || latest.year <= 2021 ? undefined
    : earlier ? { price: earlier.actual_price_local === null ? null : Number(earlier.actual_price_local), team: earlier.teams?.name ?? null } : null;
  const [first, last] = splitName(player.name);
  const seasonPrice = latest?.year === season.year && latest.actual_price_local !== null ? Number(latest.actual_price_local) : null;
  const credit = wikimediaCredit(player.image_url);
  const error = readText(query.error);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const squad = user ? await getSquad(supabase, user.id) : [];

  let draftControl;
  if (squad.some((slot) => slot.player_id === player.id)) {
    draftControl = (
      <form action={dropPlayer.bind(null, player.id, player.slug)}>
        <SubmitButton pendingText="Dropping..." className={`${button} border border-white/30 text-white hover:bg-white/10`}>Drop from squad</SubmitButton>
      </form>
    );
  } else if (seasonPrice === null) {
    draftControl = <p className="text-haze">Not in an IPL {season.year} squad</p>;
  } else if (!user) {
    draftControl = <Link href="/login" className={`${button} bg-chalk text-night hover:bg-white`}>Sign in to draft</Link>;
  } else if (squad.length >= MAX_SQUAD) {
    draftControl = <p className="text-haze">Your squad is full ({MAX_SQUAD} players)</p>;
  } else if (seasonPrice > season.purse - totalSpent(squad)) {
    draftControl = <p className="text-haze">Not enough left in your purse</p>;
  } else {
    draftControl = (
      <form action={draftPlayer.bind(null, player.id, player.slug)}>
        <SubmitButton pendingText="Drafting..." className={`${button} bg-money text-night hover:brightness-110`}>Draft player</SubmitButton>
      </form>
    );
  }

  return (
    <div className="space-y-8">
      <Link href="/players" className="inline-flex items-center gap-2 text-sm font-medium text-haze hover:text-chalk">
        <ArrowLeft aria-hidden className="h-4 w-4" />All players
      </Link>

      <header className="overflow-hidden rounded-2xl" style={{ backgroundColor: teamTint(team, 36) }}>
        <div className="grid grid-cols-[8rem_minmax(0,1fr)] sm:grid-cols-[14rem_minmax(0,1fr)] md:grid-cols-[20rem_minmax(0,1fr)]">
          <div className="relative aspect-square">
            <PlayerPhoto name={player.name} src={player.image_url} team={team} alt={player.name} preload
              sizes="(max-width: 640px) 128px, 320px" textClass="text-5xl md:text-8xl" />
          </div>
          <div className="flex min-w-0 flex-col justify-end gap-4 p-4 sm:p-7 md:p-9">
            <div>
              <p className="text-lg text-chalk/80 sm:text-2xl">{first}</p>
              <h1 className="display break-words text-5xl sm:text-7xl lg:text-8xl">{last}</h1>
            </div>
            <div className="space-y-1 text-chalk/90">
              {player.nationality && (
                <p className="flex items-center gap-2 text-lg font-medium"><Flag country={player.nationality} width={24} named />{player.nationality}</p>
              )}
              <p>{roleLabel(player.role)}<span className="hidden sm:inline">. {playingStyle(player.batting_style, player.bowling_style)}</span></p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 bg-night/40 px-4 py-5 sm:px-7 md:px-9">
          {latest && (
            <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
              <p className="font-display text-5xl font-extrabold leading-none text-money sm:text-6xl"><Price inr={latestPrice} /></p>
              <div className="pb-1">
                <PriceChangeChip player={{ price: latestPrice, previous }} />
                <p className="mt-1 text-chalk/80">
                  IPL {latest.year}{latest.acquisition_type && `, ${latest.acquisition_type.toLowerCase()}`}
                  {team && <>, <Link href={`/teams/${teamSlug(team)}?season=${latest.year}`} className="font-semibold text-chalk underline-offset-4 hover:underline">{team}</Link></>}
                </p>
              </div>
            </div>
          )}
          <div className="w-full sm:w-auto sm:min-w-48">{draftControl}</div>
          {error && <p role="alert" className="w-full text-down">{error}</p>}
        </div>
      </header>
      {credit && <p className="-mt-5 text-xs text-haze"><a href={credit} className="underline underline-offset-2 hover:text-chalk">Photo from Wikimedia Commons</a></p>}

      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section>{player.valuations.length > 0 && <PriceHistory valuations={player.valuations} />}</section>
        <section><StatsTable stats={player.player_stats} role={player.role} /></section>
      </div>

      <AIScoutingReport slug={player.slug} signedIn={!!user} />
    </div>
  );
}
