import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Price from '@/components/Price';
import PurseBar from '@/components/PurseBar';
import PurseLegend from '@/components/PurseLegend';
import SeasonTabs from '@/components/SeasonTabs';
import SquadBoard from '@/components/SquadBoard';
import TeamLogo from '@/components/TeamLogo';
import { getPlayers, getSeasons, getTeams } from '@/lib/api';
import { pickSeason } from '@/lib/params';
import { isOverseas } from '@/lib/players';
import { purseSegments, toPurse } from '@/lib/purse';
import { teamFromSlug, teamTint } from '@/lib/teams';

export async function generateMetadata({ params }: PageProps<'/teams/[slug]'>): Promise<Metadata> {
  return { title: teamFromSlug((await params).slug) ?? 'Team not found' };
}

export default async function TeamPage({ params, searchParams }: PageProps<'/teams/[slug]'>) {
  const name = teamFromSlug((await params).slug);
  if (!name) notFound();

  const seasons = await getSeasons();
  const season = pickSeason((await searchParams).season, seasons);
  const [teams, players] = await Promise.all([getTeams(season.year), getPlayers(season.year)]);
  const team = teams.find((entry) => entry.name === name);
  const purse = team ? toPurse(team) : null;
  const squad = players.filter((player) => player.team === name);
  const overseas = squad.filter(isOverseas).length;

  return (
    <div className="space-y-6">
      <Link href={`/teams?season=${season.year}`} className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-zinc-100">
        <ArrowLeft aria-hidden className="h-4 w-4" />All teams
      </Link>

      <header className="flex items-center gap-5 rounded-2xl p-5 sm:gap-7 sm:p-8" style={{ backgroundColor: teamTint(name) }}>
        <TeamLogo name={name} size={88} />
        <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-5xl">{name}</h1>
      </header>

      <SeasonTabs years={seasons.map(({ year }) => year)} current={season.year} />

      {purse ? (
        <>
          <section className="space-y-3 pb-6">
            <p className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <span className="text-lg"><span className="text-3xl font-bold text-emerald-400"><Price inr={purse.left} /></span> left of <Price inr={purse.total} /></span>
              <span className="text-zinc-400"><span className="font-semibold text-zinc-100">{squad.length}</span> players, <span className="font-semibold text-zinc-100">{overseas}</span> overseas</span>
            </p>
            <PurseBar segments={purseSegments(purse)} className="h-3" />
            <PurseLegend segments={purseSegments(purse)} withAmounts />
          </section>
          <SquadBoard players={squad} />
        </>
      ) : (
        <p className="py-16 text-center text-zinc-400">{name} did not play in IPL {season.year}.</p>
      )}
    </div>
  );
}
