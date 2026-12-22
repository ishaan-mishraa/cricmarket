import type { ReactNode } from 'react';
import Link from 'next/link';
import { groupByRole } from '@/lib/roles';
import type { PlayerRow } from '@/types';
import Flag from './Flag';
import LinkPending from './LinkPending';
import PlayerPhoto from './PlayerPhoto';
import Price from './Price';

export type SquadPlayer = Pick<PlayerRow, 'slug' | 'name' | 'role' | 'nationality' | 'imageUrl' | 'team' | 'price' | 'type'>;

interface Props {
  players: SquadPlayer[];
  /** Extra control at the end of each row, such as a drop button. */
  action?: (player: SquadPlayer) => ReactNode;
}

/** A squad split into columns by role, most expensive first. */
export default function SquadBoard({ players, action }: Props) {
  const groups = groupByRole(players.toSorted((a, b) => (b.price ?? -1) - (a.price ?? -1)));
  return (
    <div className="grid items-start gap-x-8 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
      {groups.map(({ title, players: group }) => (
        <section key={title}>
          <h2 className="flex items-baseline justify-between border-b border-zinc-800 pb-2 text-lg font-semibold text-zinc-100">
            {title}<span className="text-sm font-normal text-zinc-400">{group.length}</span>
          </h2>
          <ul className="mt-1">
            {group.map((player) => (
              <li key={player.slug} className="flex items-center gap-1">
                <Link prefetch={false} href={`/players/${player.slug}`} className="relative -mx-2 flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-2 hover:bg-zinc-900">
                  <span className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-md">
                    <PlayerPhoto name={player.name} src={player.imageUrl} team={player.team} sizes="44px" textClass="text-sm" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-balance text-sm font-semibold leading-5 text-zinc-100">{player.name}</span>
                    <span className="flex items-center gap-1.5 text-xs text-zinc-400"><Flag country={player.nationality} />{player.type}</span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-emerald-400"><Price inr={player.price} /></span>
                  <LinkPending />
                </Link>
                {action?.(player)}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
