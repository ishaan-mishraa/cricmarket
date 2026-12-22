import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { draftPlayer, dropPlayer } from '@/app/actions/draft';
import AIScoutingReport from '@/components/AIScoutingReport';
import Flag from '@/components/Flag';
import PlayerPhoto from '@/components/PlayerPhoto';
import Price from '@/components/Price';
import PriceHistory from '@/components/PriceHistory';
import StatsTable from '@/components/StatsTable';
import SubmitButton from '@/components/SubmitButton';
import TeamLogo from '@/components/TeamLogo';
import { getPlayerBySlug, getSeasons } from '@/lib/api';
import { wikimediaCredit } from '@/lib/format';
import { readText } from '@/lib/params';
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
    draftControl = <p className="text-zinc-300">Not in an IPL {season.year} squad</p>;
  } else if (!user) {
    draftControl = <Link href="/login" className={`${button} bg-zinc-100 text-zinc-900 hover:bg-white`}>Sign in to draft</Link>;
  } else if (squad.length >= MAX_SQUAD) {
    draftControl = <p className="text-zinc-300">Your squad is full ({MAX_SQUAD} players)</p>;
  } else if (seasonPrice > season.purse - totalSpent(squad)) {
    draftControl = <p className="text-zinc-300">Not enough left in your purse</p>;
  } else {
    draftControl = (
      <form action={draftPlayer.bind(null, player.id, player.slug)}>
        <SubmitButton pendingText="Drafting..." className={`${button} bg-emerald-500 text-zinc-950 hover:bg-emerald-400`}>Draft player</SubmitButton>
      </form>
    );
  }

  return (
    <div className="space-y-8">
      <Link href="/players" className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-zinc-100">
        <ArrowLeft aria-hidden className="h-4 w-4" />All players
      </Link>

      <header className="grid grid-cols-[7.5rem_minmax(0,1fr)] overflow-hidden rounded-2xl sm:grid-cols-[12rem_minmax(0,1fr)] md:grid-cols-[18rem_minmax(0,1fr)]" style={{ backgroundColor: teamTint(team) }}>
        <div className="relative aspect-square">
          <PlayerPhoto name={player.name} src={player.image_url} team={team} alt={player.name} preload
            sizes="(max-width: 640px) 120px, 288px" textClass="text-4xl md:text-7xl" />
        </div>
        <div className="flex flex-col justify-center gap-5 p-4 sm:p-6 md:justify-between md:p-8">
          <div>
            <h1 className="text-balance text-2xl font-bold tracking-tight sm:text-3xl md:text-5xl">{player.name}</h1>
            {player.nationality && (
              <p className="mt-2 flex items-center gap-2 font-medium text-zinc-100 md:mt-4 md:text-lg">
                <Flag country={player.nationality} width={24} named />{player.nationality}
              </p>
            )}
            <p className="mt-1 text-zinc-200">{roleLabel(player.role)}</p>
            <p className="hidden text-zinc-300 sm:block">{playingStyle(player.batting_style, player.bowling_style)}</p>
          </div>
          {team && (
            <Link href={`/teams/${teamSlug(team)}?season=${latest.year}`} className="hidden items-center gap-3 self-start font-semibold hover:underline md:flex">
              <TeamLogo name={team} size={48} />{team}
            </Link>
          )}
        </div>
        <div className="col-span-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 bg-black/25 p-4 sm:px-6 md:px-8 md:py-6">
          {latest && (
            <div>
              <p className="text-3xl font-bold text-emerald-400 md:text-4xl"><Price inr={latest.actual_price_local === null ? null : Number(latest.actual_price_local)} /></p>
              <p className="mt-0.5 text-zinc-300">
                IPL {latest.year}{latest.acquisition_type && `, ${latest.acquisition_type.toLowerCase()}`}
                {team && <Link href={`/teams/${teamSlug(team)}?season=${latest.year}`} className="hover:underline md:hidden">, {team}</Link>}
              </p>
            </div>
          )}
          <div className="w-full sm:w-auto sm:min-w-44">{draftControl}</div>
          {error && <p role="alert" className="w-full text-rose-300">{error}</p>}
        </div>
      </header>
      {credit && <p className="-mt-5 text-xs text-zinc-400"><a href={credit} className="underline underline-offset-2 hover:text-zinc-100">Photo from Wikimedia Commons</a></p>}

      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section>{player.valuations.length > 0 && <PriceHistory valuations={player.valuations} />}</section>
        <section><StatsTable stats={player.player_stats} role={player.role} /></section>
      </div>

      <AIScoutingReport slug={player.slug} signedIn={!!user} />
    </div>
  );
}
