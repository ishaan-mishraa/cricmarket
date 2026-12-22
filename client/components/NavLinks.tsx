'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LinkPending from './LinkPending';

export interface NavLink {
  href: string;
  label: string;
}

const isActive = (pathname: string, href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

export default function NavLinks({ links, vertical = false, onNavigate }: { links: NavLink[]; vertical?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return links.map(({ href, label }) => {
    const active = isActive(pathname, href);
    return (
      <Link
        key={href} href={href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
        className={`relative font-medium transition-colors ${active ? 'text-zinc-50' : 'text-zinc-400 hover:text-zinc-100'} ${
          vertical
            ? `rounded-lg p-3 ${active ? 'bg-zinc-900' : ''}`
            : `flex h-16 items-center border-b-2 text-sm ${active ? 'border-emerald-500' : 'border-transparent'}`
        }`}
      >
        {label}
        <LinkPending />
      </Link>
    );
  });
}
