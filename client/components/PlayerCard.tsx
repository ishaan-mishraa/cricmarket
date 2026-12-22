import Link from 'next/link';
import { splitName } from '@/lib/players';
import { shortRoleLabel } from '@/lib/roles';
import { teamStyle } from '@/lib/teams';
import type { PlayerRow } from '@/types';
import Flag from './Flag';
import LinkPending from './LinkPending';
import PlayerPhoto from './PlayerPhoto';
import Price from './Price';
import PriceChangeChip from './PriceChangeChip';
import TeamLogo from './TeamLogo';

export default function PlayerCard({ player, showYear = false }: { player: PlayerRow; showYear?: boolean }) {
  const [first, last] = splitName(player.name);
  const { color } = teamStyle(player.team);
  return (
    // One list can show dozens of links, so load a page only when it is chosen.
    <Link prefetch={false} href={`/players/${player.slug}`} className="group relative flex h-full flex-col overflow-hidden rounded-xl bg-raised ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-dim motion-reduce:hover:translate-y-0">
      <span className="relative block aspect-square w-full">
        <PlayerPhoto name={player.name} src={player.imageUrl} team={player.team} sizes="(max-width: 640px) 50vw, 200px" />
        {player.team && (
          <span className="absolute left-2 top-2 rounded-full bg-night/80 p-1 backdrop-blur-sm">
            <TeamLogo name={player.team} size={26} />
          </span>
        )}
      </span>
      <span aria-hidden className="h-1 w-full" style={{ backgroundColor: color }} />
      <span className="flex flex-1 flex-col px-3 pb-3 pt-2">
        <span className="truncate text-xs text-haze">{first || '\u00a0'}</span>
        <span className="display truncate text-[1.65rem] leading-[1.05] tracking-wide">{last}</span>
        <span className="mt-auto flex items-end justify-between gap-2 pt-2">
          <span className="font-display text-xl font-bold leading-none text-money"><Price inr={player.price} /></span>
          <PriceChangeChip player={player} />
        </span>
        <span className="mt-2 flex items-center gap-1.5 text-xs text-haze">
          <Flag country={player.nationality} />
          <span className="truncate">{shortRoleLabel(player.role)}{showYear && player.year && `, ${player.year}`}</span>
        </span>
      </span>
      <LinkPending />
    </Link>
  );
}
