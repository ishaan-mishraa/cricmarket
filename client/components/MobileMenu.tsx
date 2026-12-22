'use client';

import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import CurrencySelector from './CurrencySelector';
import NavLinks, { type NavLink } from './NavLinks';

export default function MobileMenu({ links }: { links: NavLink[] }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="md:hidden">
      <button onClick={() => setIsOpen(!isOpen)} aria-label={isOpen ? 'Close menu' : 'Open menu'} aria-expanded={isOpen} className="-mr-2 rounded-full p-2 text-haze hover:bg-high hover:text-chalk">
        {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
      {isOpen && (
        <div className="absolute inset-x-0 top-16 border-b border-line bg-night p-4 shadow-2xl shadow-black/60">
          <nav aria-label="Main" className="flex flex-col"><NavLinks links={[{ href: '/', label: 'Home' }, ...links]} vertical onNavigate={() => setIsOpen(false)} /></nav>
          <div className="mt-3 flex items-center justify-between border-t border-line px-3 pt-4 text-haze">
            Show prices in<CurrencySelector />
          </div>
        </div>
      )}
    </div>
  );
}
