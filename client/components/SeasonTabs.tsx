'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import LinkPending from './LinkPending';

interface Props {
  years: number[];
  current: number | 'all';
  /** Adds a tab for every season together. */
  withAll?: boolean;
}

/** Switches season on the same page and keeps any filters. */
export default function SeasonTabs({ years, current, withAll = false }: Props) {
  const pathname = usePathname();
  const params = useSearchParams();

  const hrefFor = (season: number | 'all') => {
    const next = new URLSearchParams(params);
    next.set('season', String(season));
    next.delete('show');
    return `${pathname}?${next}`;
  };

  return (
    <nav aria-label="Season" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 border-b border-zinc-800 sm:w-auto">
        {[...years, ...(withAll ? ['all' as const] : [])].map((season) => (
          <li key={season}>
            <Link
              prefetch={false}
              href={hrefFor(season)}
              scroll={false}
              aria-current={season === current ? 'page' : undefined}
              className={`relative -mb-px block border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${
                season === current ? 'border-emerald-500 text-zinc-50' : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {season === 'all' ? 'All seasons' : season}
              <LinkPending />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
