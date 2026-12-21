'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

export default function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={isOpen}
        className="rounded-lg p-2 text-zinc-300 hover:bg-zinc-800"
      >
        {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
      {isOpen && (
        <div className="absolute left-0 top-16 flex w-full flex-col border-b border-zinc-800 bg-zinc-950 p-4">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} onClick={() => setIsOpen(false)} className="rounded-lg p-3 font-medium text-zinc-200 hover:bg-zinc-900">
              {label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
