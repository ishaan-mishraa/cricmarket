import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import MarketMap from '@/components/MarketMap';
import Price from '@/components/Price';
import PurseBar from '@/components/PurseBar';
import PurseLegend from '@/components/PurseLegend';
import SeasonTabs from '@/components/SeasonTabs';
import SquadBoard from '@/components/SquadBoard';
import TeamLogo from '@/components/TeamLogo';
import { getPlayers, getSeasons, getTeams } from '@/lib/api';
import { pickSeason } from '@/lib/params';
import { isOverseas, withPrevious } from '@/lib/players';
import { purseSegments, toPurse } from '@/lib/purse';
import { teamFromSlug, teamStyle } from '@/lib/teams';

export async function generateMetadata({ params }: PageProps<'/teams/[slug]'>): Promise<Metadata> {
  return { title: teamFromSlug((await params).slug) ?? 'Team not found' };
}

export default async function TeamPage({ params, searchParams }: PageProps<'/teams/[slug]'>) {
  const name = teamFromSlug((await params).slug);
  if (!name) notFound();

  const seasons = await getSeasons();
  const season = pickSeason((await searchParams).season, seasons);
  const hasPrevious = seasons.some(({ year }) => year === season.year - 1);
  const [teams, current, previous] = await Promise.all([
    getTeams(season.year), getPlayers(season.year), hasPrevious ? getPlayers(season.year - 1) : null,
  ]);
  const players = withPrevious(current, previous);
  const { color, ink } = teamStyle(name);
  const team = teams.find((entry) => entry.name === name);
  const purse = team ? toPurse(team) : null;
  const squad = players.filter((player) => player.team === name);
  const overseas = squad.filter(isOverseas).length;

  return (
    <div className="space-y-6">
      <Link href={`/teams?season=${season.year}`} className="inline-flex items-center gap-2 text-sm font-medium text-haze hover:text-chalk">
        <ArrowLeft aria-hidden className="h-4 w-4" />All teams
      </Link>

      <header className="flex items-center gap-5 rounded-2xl p-5 sm:gap-8 sm:p-10" style={{ backgroundColor: color, color: ink }}>
        <span className="shrink-0 rounded-full bg-night/85 p-3 sm:p-4"><TeamLogo name={name} size={88} /></span>
        <h1 className="display text-balance text-5xl sm:text-7xl lg:text-8xl">{name}</h1>
      </header>

      <SeasonTabs years={seasons.map(({ year }) => year)} current={season.year} />

      {purse ? (
        <>
          <section className="space-y-3 pb-6">
            <p className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <span className="text-lg"><span className="text-3xl font-bold text-money"><Price inr={purse.left} /></span> left of <Price inr={purse.total} /></span>
              <span className="text-haze"><span className="font-semibold text-chalk">{squad.length}</span> players, <span className="font-semibold text-chalk">{overseas}</span> overseas</span>
            </p>
            <PurseBar segments={purseSegments(purse)} className="h-3" />
            <PurseLegend segments={purseSegments(purse)} withAmounts />
          </section>
          <section className="space-y-3">
            <h2 className="display text-3xl">Where the money went</h2>
            <MarketMap players={squad} season={season.year} />
          </section>
          <SquadBoard players={squad} />
        </>
      ) : (
        <p className="py-16 text-center text-haze">{name} did not play in IPL {season.year}.</p>
      )}
    </div>
  );
}
