'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import Price from './Price';
import TeamLogo from './TeamLogo';

export interface TeamSummary {
  name: string;
  purse: number;
  remaining: number;
  roster: { name: string; role: string | null; slug: string; price: number | null }[];
}

export default function TeamCard({ team }: { team: TeamSummary }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const used = team.purse - team.remaining;

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/20">
      <button onClick={() => setIsExpanded(!isExpanded)} aria-expanded={isExpanded} className="block w-full p-6 text-left hover:bg-zinc-900/50">
        <span className="flex items-center gap-4">
          <TeamLogo name={team.name} />
          <span className="flex-1 font-bold text-zinc-100">{team.name}</span>
          <ChevronDown className={`h-5 w-5 shrink-0 text-zinc-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
        </span>
        <span className="mt-6 flex items-end justify-between gap-4">
          <span>
            <span className="block text-sm text-zinc-500">Purse left</span>
            <span className="block text-3xl font-bold text-zinc-100"><Price inr={team.remaining} /></span>
          </span>
          <span className="text-right text-sm text-zinc-500">
            <Price inr={used} /> of <Price inr={team.purse} /> used
          </span>
        </span>
        <span className="mt-4 block h-2 overflow-hidden rounded-full bg-zinc-800">
          <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${Math.min((used / team.purse) * 100, 100)}%` }} />
        </span>
      </button>

      {isExpanded && (
        <div className="border-t border-zinc-800 p-4">
          <h3 className="px-2 text-sm font-semibold text-zinc-400">Squad ({team.roster.length})</h3>
          <ul className="mt-2 max-h-72 overflow-y-auto">
            {team.roster.map((player) => (
              <li key={player.slug}>
                <Link href={`/players/${player.slug}`} className="flex items-center justify-between gap-3 rounded-lg p-2 hover:bg-zinc-800">
                  <span>
                    <span className="block text-sm font-semibold text-zinc-200">{player.name}</span>
                    <span className="block text-xs text-zinc-500">{player.role}</span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-zinc-200"><Price inr={player.price} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
