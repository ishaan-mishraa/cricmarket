import Link from 'next/link';
import { purseSegments, type Purse } from '@/lib/purse';
import { teamSlug } from '@/lib/teams';
import LinkPending from './LinkPending';
import Price from './Price';
import PurseBar from './PurseBar';
import PurseLegend from './PurseLegend';
import TeamLogo from './TeamLogo';

export interface BoardRow {
  name: string;
  purse: Purse;
  squad?: { players: number; overseas: number; top: { name: string; price: number | null } | null };
}

/** Every team's purse on one scale, most money left first. */
export default function PurseBoard({ rows, season }: { rows: BoardRow[]; season: number }) {
  if (rows.length === 0) return null;
  const sorted = rows.toSorted((a, b) => b.purse.left - a.purse.left);
  const detailed = rows.some((row) => row.squad);
  const columns = `md:grid-cols-[2.5rem_14.5rem_minmax(0,1fr)_5.5rem] md:gap-x-5 ${
    detailed ? 'xl:grid-cols-[2.5rem_14.5rem_minmax(0,1fr)_5.5rem_7rem_11rem] xl:gap-x-8' : ''
  }`;

  return (
    <div>
      <PurseLegend segments={purseSegments(sorted[0].purse)} />
      <div aria-hidden className={`mt-5 hidden pb-2 text-sm text-zinc-400 md:grid ${columns}`}>
        <span className="col-span-2">Team</span>
        <span>Purse</span>
        <span className="text-right">Left</span>
        {detailed && <><span className="hidden xl:block">Squad</span><span className="hidden xl:block">Highest paid</span></>}
      </div>
      <ul className="mt-4 divide-y divide-zinc-800 border-y border-zinc-800 md:mt-0">
        {sorted.map(({ name, purse, squad }) => (
          <li key={name}>
            <Link
              prefetch={false}
              href={`/teams/${teamSlug(name)}?season=${season}`}
              className={`relative grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-3.5 transition-colors hover:bg-zinc-900 ${columns}`}
            >
              <TeamLogo name={name} size={40} />
              <span className="font-semibold text-zinc-100">{name}</span>
              <span className="text-right font-semibold tabular-nums text-zinc-100 md:order-1">
                <Price inr={purse.left} /><span className="font-normal text-zinc-400 md:sr-only"> left</span>
              </span>
              <span className="col-span-3 md:col-span-1"><PurseBar segments={purseSegments(purse)} /></span>
              {squad && (
                <>
                  <span className="hidden text-sm text-zinc-400 xl:order-2 xl:block">
                    <span className="block text-zinc-200">{squad.players} players</span>{squad.overseas} overseas
                  </span>
                  <span className="hidden min-w-0 text-sm text-zinc-400 xl:order-3 xl:block">
                    {squad.top && <><span className="block truncate text-zinc-200">{squad.top.name}</span><Price inr={squad.top.price} /></>}
                  </span>
                </>
              )}
              <LinkPending />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
