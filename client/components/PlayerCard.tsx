import Link from 'next/link';
import { shortRoleLabel } from '@/lib/roles';
import { teamStyle } from '@/lib/teams';
import type { PlayerRow } from '@/types';
import Flag from './Flag';
import LinkPending from './LinkPending';
import PlayerPhoto from './PlayerPhoto';
import Price from './Price';
import TeamLogo from './TeamLogo';

interface Props {
  player: PlayerRow;
  /** Fills the height of its grid area. Used for the top buy on the home page. */
  large?: boolean;
  showYear?: boolean;
}

export default function PlayerCard({ player, large = false, showYear = false }: Props) {
  const { color, ink } = teamStyle(player.team);
  return (
    // One list can show dozens of links, so load a page only when it is chosen.
    <Link prefetch={false} href={`/players/${player.slug}`} className="relative flex h-full flex-col overflow-hidden rounded-lg bg-zinc-900 transition-colors hover:bg-zinc-800">
      <span className={`relative block w-full ${large ? 'aspect-[4/3] sm:aspect-auto sm:min-h-0 sm:flex-1' : 'aspect-square'}`}>
        <PlayerPhoto
          name={player.name} src={player.imageUrl} team={player.team} preload={large}
          sizes={large ? '512px' : '(max-width: 640px) 50vw, 200px'}
          textClass={large ? 'text-8xl' : 'text-4xl'}
        />
      </span>
      <span className={`truncate font-semibold ${large ? 'px-5 py-3 text-2xl' : 'px-3 py-1.5 text-sm'}`} style={{ backgroundColor: color, color: ink }}>
        {player.name}
      </span>
      <span className={`flex items-center justify-between gap-2 ${large ? 'px-5 py-4' : 'px-3 py-2.5'}`}>
        <span className="min-w-0">
          <span className={`block font-bold text-emerald-400 ${large ? 'text-4xl' : 'text-lg leading-6'}`}><Price inr={player.price} /></span>
          <span className={`flex items-center gap-1.5 text-zinc-400 ${large ? 'mt-1' : 'text-xs'}`}>
            <Flag country={player.nationality} width={large ? 20 : 16} />
            <span className="truncate">{shortRoleLabel(player.role)}{showYear && player.year && `, ${player.year}`}</span>
          </span>
        </span>
        {player.team && <TeamLogo name={player.team} size={large ? 64 : 36} />}
      </span>
      <LinkPending />
    </Link>
  );
}
