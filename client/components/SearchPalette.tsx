'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import type { SearchEntry } from '@/app/search-index/route';
import { searchByName } from '@/lib/search';
import PlayerPhoto from './PlayerPhoto';
import Price from './Price';

const OPEN_EVENT = 'open-player-search';

/** Opens the search box from anywhere, for example a button in the menu. */
export const openPlayerSearch = () => window.dispatchEvent(new Event(OPEN_EVENT));

let index: Promise<SearchEntry[]> | null = null;
const loadIndex = () => (index ??= fetch('/search-index').then((res) => (res.ok ? res.json() : Promise.reject(res))).catch((error) => {
  index = null;
  throw error;
}));

/** Ctrl+K or / opens it. Results come from a list loaded once, so they appear as you type. */
export default function SearchPalette() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [players, setPlayers] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    if (!players || !query.trim()) return [];
    // Current players first, then by price.
    return searchByName(players, query)
      .toSorted((a, b) => (b.year ?? 0) - (a.year ?? 0) || (b.price ?? 0) - (a.price ?? 0))
      .slice(0, 8);
  }, [players, query]);

  useEffect(() => {
    const open = () => {
      if (dialog.current?.open) return;
      setQuery('');
      setActive(0);
      dialog.current?.showModal();
      loadIndex().then(setPlayers, () => setFailed(true));
    };
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]');
      if ((event.key === 'k' && (event.ctrlKey || event.metaKey)) || (event.key === '/' && !typing)) {
        event.preventDefault();
        open();
      }
    };
    window.addEventListener(OPEN_EVENT, open);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, open);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const go = (slug: string) => {
    dialog.current?.close();
    router.push(`/players/${slug}`);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.current?.close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => (results.length ? (current + step + results.length) % results.length : 0));
    } else if (event.key === 'Enter' && results[active]) {
      event.preventDefault();
      go(results[active].slug);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Search players"
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-night/80 backdrop:backdrop-blur-sm open:flex open:items-start open:justify-center sm:pt-[12vh]"
    >
      <div className="flex h-full w-full flex-col overflow-hidden border border-line bg-raised shadow-2xl shadow-black/50 sm:h-auto sm:max-w-xl sm:rounded-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search aria-hidden className="h-5 w-5 shrink-0 text-haze" />
          <input
            // A plain text box, because a search box spends the first Escape on clearing itself.
            autoFocus type="text" enterKeyHint="go" value={query} placeholder="Search any player since 2021"
            role="combobox" aria-expanded={results.length > 0} aria-controls="search-results" aria-autocomplete="list"
            aria-activedescendant={results[active] ? `result-${results[active].slug}` : undefined}
            onChange={(event) => { setQuery(event.target.value); setActive(0); }} onKeyDown={onKeyDown}
            autoComplete="off" spellCheck={false}
            className="h-14 w-full bg-transparent text-lg text-chalk placeholder-dim outline-none"
          />
          <button type="button" onClick={() => dialog.current?.close()} className="rounded-md border border-line px-2 py-1 text-xs font-medium text-haze hover:text-chalk">Esc</button>
        </div>
        <ul id="search-results" role="listbox" aria-label="Players" className="max-h-[60vh] overflow-y-auto p-2">
          {results.map((player, i) => (
            <li
              key={player.slug} id={`result-${player.slug}`} role="option" aria-selected={i === active}
              onMouseEnter={() => setActive(i)} onClick={() => go(player.slug)}
              className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${i === active ? 'bg-high' : ''}`}
            >
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md">
                <PlayerPhoto name={player.name} src={player.imageUrl} team={player.team} sizes="40px" textClass="text-sm" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-chalk">{player.name}</span>
                <span className="block text-sm text-haze">{player.short || 'No team'}{player.year && `, ${player.year}`}</span>
              </span>
              <span className="shrink-0 font-semibold text-money"><Price inr={player.price} /></span>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-4 py-3 text-sm text-haze" aria-live="polite">
          {failed ? 'The player list did not load. Close this and try again.'
            : !players ? 'Loading players...'
            : query.trim() && results.length === 0 ? 'No player by that name.'
            : 'Use the arrow keys and Enter to open a player.'}
        </p>
      </div>
    </dialog>
  );
}
