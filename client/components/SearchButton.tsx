'use client';

import { Search } from 'lucide-react';
import { openPlayerSearch } from './SearchPalette';

export default function SearchButton({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <button type="button" onClick={openPlayerSearch} aria-label="Search players" className="rounded-full p-2 text-haze hover:bg-high hover:text-chalk">
        <Search aria-hidden className="h-5 w-5" />
      </button>
    );
  }
  return (
    <button type="button" onClick={openPlayerSearch} className="flex w-60 items-center gap-2 rounded-full border border-line bg-raised py-1.5 pl-3 pr-2 text-sm text-dim transition-colors hover:border-dim hover:text-haze">
      <Search aria-hidden className="h-4 w-4" />
      <span className="flex-1 text-left">Search players</span>
      <kbd className="rounded border border-line px-1.5 font-sans text-xs">Ctrl K</kbd>
    </button>
  );
}
