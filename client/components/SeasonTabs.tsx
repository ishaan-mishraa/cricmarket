import Link from 'next/link';
import type { Season } from '@/types';

export default function SeasonTabs({ seasons, current }: { seasons: Season[]; current: number }) {
  return (
    <nav aria-label="Season" className="flex flex-wrap gap-2">
      {seasons.map(({ year }) => (
        <Link
          key={year}
          href={`/teams?season=${year}`}
          aria-current={year === current ? 'page' : undefined}
          className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
            year === current ? 'border-zinc-100 bg-zinc-100 text-zinc-900' : 'border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100'
          }`}
        >
          {year}
        </Link>
      ))}
    </nav>
  );
}
