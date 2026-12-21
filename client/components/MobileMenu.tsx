'use client';

import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import CurrencySelector from './CurrencySelector';
import NavLinks, { type NavLink } from './NavLinks';

export default function MobileMenu({ links }: { links: NavLink[] }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="md:hidden">
      <button onClick={() => setIsOpen(!isOpen)} aria-label={isOpen ? 'Close menu' : 'Open menu'} aria-expanded={isOpen} className="-mr-2 rounded-lg p-2 text-zinc-300 hover:bg-zinc-800">
        {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
      {isOpen && (
        <div className="absolute left-0 top-16 w-full border-b border-zinc-800 bg-zinc-950 p-4">
          <div className="flex flex-col"><NavLinks links={links} vertical onNavigate={() => setIsOpen(false)} /></div>
          <div className="mt-3 flex items-center justify-between border-t border-zinc-800 px-3 pt-4 text-zinc-400">
            Show prices in<div className="w-28"><CurrencySelector /></div>
          </div>
        </div>
      )}
    </div>
  );
}
