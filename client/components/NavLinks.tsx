'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LinkPending from './LinkPending';

export interface NavLink {
  href: string;
  label: string;
}

export default function NavLinks({ links, vertical = false, onNavigate }: { links: NavLink[]; vertical?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return links.map(({ href, label }) => {
    const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
    return (
      <Link
        key={href} href={href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
        className={`relative font-medium transition-colors ${active ? 'text-chalk' : 'text-haze hover:text-chalk'} ${
          vertical
            ? `rounded-lg px-3 py-3 text-lg ${active ? 'bg-high' : ''}`
            : `flex h-16 items-center text-[15px] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full ${active ? 'after:bg-money' : 'after:bg-transparent'}`
        }`}
      >
        {label}
        <LinkPending />
      </Link>
    );
  });
}
