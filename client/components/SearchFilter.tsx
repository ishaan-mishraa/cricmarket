'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { useTransition } from 'react';

const ROLES = [
  ['Batsman', 'Batter'], ['Bowler', 'Bowler'], ['WK-Batsman', 'Wicketkeeper'],
  ['Batting Allrounder', 'Batting all-rounder'], ['Bowling Allrounder', 'Bowling all-rounder'],
];

const field = 'rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-zinc-100';

export default function SearchFilter({ years, season }: { years: number[]; season: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Any change starts again from page 1.
  const submit = (form: HTMLFormElement) => {
    const next = new URLSearchParams();
    for (const [key, value] of new FormData(form)) {
      if (typeof value === 'string' && value.trim()) next.set(key, value.trim());
    }
    startTransition(() => router.push(`/players?${next}`));
  };

  return (
    <form
      key={params.toString()}
      onSubmit={(event) => { event.preventDefault(); submit(event.currentTarget); }}
      className="flex flex-col gap-3 sm:flex-row"
    >
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
        <input
          type="search" name="search" aria-label="Search by name" placeholder="Search by name"
          defaultValue={params.get('search') ?? ''}
          className={`${field} w-full pl-10 placeholder-zinc-500`}
        />
      </div>
      <select name="role" aria-label="Role" defaultValue={params.get('role') ?? ''} onChange={(event) => submit(event.currentTarget.form!)} className={field}>
        <option value="">All roles</option>
        {ROLES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <select name="season" aria-label="Season" defaultValue={season} onChange={(event) => submit(event.currentTarget.form!)} className={field}>
        {years.map((year) => <option key={year} value={year}>IPL {year}</option>)}
        <option value="all">All seasons</option>
      </select>
      <button type="submit" disabled={isPending} className="rounded-lg bg-zinc-100 px-6 py-2.5 font-medium text-zinc-900 hover:bg-zinc-300 disabled:opacity-50">
        {isPending ? 'Searching...' : 'Search'}
      </button>
    </form>
  );
}
