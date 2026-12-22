'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef } from 'react';
import { Search } from 'lucide-react';
import { filterPlayers, SORT_OPTIONS } from '@/lib/players';
import { ROLE_OPTIONS } from '@/lib/roles';
import type { PlayerRow } from '@/types';
import PlayerCard from './PlayerCard';
import Select from './Select';

const PAGE_SIZE = 48;

/** The different values in a list, in alphabetical order. */
const choices = (values: (string | null)[]) =>
  [...new Set(values.flatMap((value) => value ?? []))].sort((a, b) => a.localeCompare(b));

/** Search, filter and sort happen in the browser, so results change as you type. The address holds every choice. */
export default function PlayerBrowser({ players, season }: { players: PlayerRow[]; season?: number }) {
  const params = useSearchParams();
  const searchBox = useRef<HTMLInputElement>(null);

  const search = params.get('search') ?? '';
  const role = params.get('role') ?? '';
  const team = params.get('team') ?? '';
  const country = params.get('country') ?? '';
  const sort = params.get('sort') ?? 'price';
  const shown = Math.max(Number(params.get('show')) || 0, PAGE_SIZE);

  const results = useMemo(() => filterPlayers(players, { search, role, team, country, sort }), [players, search, role, team, country, sort]);
  const teams = useMemo(() => choices(players.map((player) => player.team)), [players]);
  const countries = useMemo(() => choices(players.map((player) => player.nationality)), [players]);

  // When the address changes some other way, such as the Players link in the menu, update the search box too.
  useEffect(() => {
    if (searchBox.current && document.activeElement !== searchBox.current) searchBox.current.value = search;
  }, [search]);

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(window.location.search);
    next.delete('show');
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    try {
      window.history.replaceState(null, '', `${window.location.pathname}?${next}`);
    } catch {
      // Safari refuses more than 100 address changes in 30 seconds. The next key press will catch up.
    }
  };

  const clear = () => {
    if (searchBox.current) searchBox.current.value = '';
    update({ search: '', role: '', team: '', country: '' });
  };

  return (
    <div className="space-y-5">
      <form role="search" onSubmit={(event) => event.preventDefault()} className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3 xl:grid-cols-[minmax(0,1fr)_repeat(4,11.5rem)]">
        <div className="relative col-span-2 md:col-span-4 xl:col-span-1">
          <Search aria-hidden className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
          <input
            ref={searchBox} type="search" name="search" aria-label="Search players by name" placeholder="Search by name"
            defaultValue={search} onChange={(event) => update({ search: event.target.value })}
            autoComplete="off" spellCheck={false}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2.5 pl-10 pr-3 text-zinc-100 placeholder-zinc-400 transition-colors hover:border-zinc-600"
          />
        </div>
        <Select label="Role" value={role} onChange={(event) => update({ role: event.target.value })}>
          <option value="">All roles</option>
          {ROLE_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Select label="Team" value={team} onChange={(event) => update({ team: event.target.value })}>
          <option value="">All teams</option>
          {teams.map((name) => <option key={name} value={name}>{name}</option>)}
        </Select>
        <Select label="Country" value={country} onChange={(event) => update({ country: event.target.value })}>
          <option value="">All countries</option>
          {countries.map((name) => <option key={name} value={name}>{name}</option>)}
        </Select>
        <Select label="Sort by" value={sort} onChange={(event) => update({ sort: event.target.value === 'price' ? '' : event.target.value })}>
          {SORT_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </Select>
      </form>

      <div className="flex items-center justify-between gap-4 text-sm text-zinc-400">
        <p aria-live="polite">
          <span className="font-semibold text-zinc-100">{results.length}</span> {results.length === 1 ? 'player' : 'players'}
          {season ? ` in IPL ${season}` : ' since 2021, at their latest price'}
        </p>
        {(search || role || team || country) && (
          <button type="button" onClick={clear} className="font-medium text-zinc-100 underline underline-offset-4 hover:text-emerald-400">Clear filters</button>
        )}
      </div>

      {results.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-semibold text-zinc-100">No players match</p>
          <p className="mt-1 text-zinc-400">{season ? 'Check the spelling, or choose All seasons above to include past players.' : 'Check the spelling or clear the filters.'}</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {results.slice(0, shown).map((player) => (
            <li key={player.slug}><PlayerCard player={player} showYear={!season} /></li>
          ))}
        </ul>
      )}

      {results.length > shown && (
        <div className="pt-3 text-center">
          <button type="button" onClick={() => update({ show: String(shown + PAGE_SIZE) })} className="rounded-lg border border-zinc-700 px-6 py-2.5 font-semibold text-zinc-100 transition-colors hover:border-zinc-500 hover:bg-zinc-900">
            Show {Math.min(PAGE_SIZE, results.length - shown)} more
          </button>
        </div>
      )}
    </div>
  );
}
