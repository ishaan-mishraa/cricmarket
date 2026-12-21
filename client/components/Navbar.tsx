import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Mynerve } from 'next/font/google';
import { createClient } from '@/utils/supabase/server';
import MobileMenu from './MobileMenu';
import CurrencySelector from './CurrencySelector';

const logoFont = Mynerve({ subsets: ['latin'], weight: ['400'] });

async function signOut() {
  'use server';
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/');
}

export default async function Navbar() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const links = [
    { href: '/', label: 'Dashboard' },
    { href: '/players', label: 'Players' },
    { href: '/teams', label: 'Teams' },
    ...(user ? [{ href: '/draft', label: 'Draft Room' }] : []),
  ];

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-zinc-800 bg-zinc-950">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.svg" alt="" width={32} height={32} className="rounded-md" />
            <span className={`${logoFont.className} text-2xl tracking-tighter text-zinc-100`}>CricMarket</span>
          </Link>
          <div className="hidden items-center gap-6 text-sm font-medium text-zinc-400 md:flex">
            {links.map(({ href, label }) => (
              <Link key={href} href={href} className="transition-colors hover:text-zinc-100">{label}</Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <CurrencySelector />
          {user ? (
            <form action={signOut}>
              <button type="submit" aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100">
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <Link href="/login" className="rounded-lg bg-zinc-100 px-3 py-1.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-300">
              Sign in
            </Link>
          )}
          <MobileMenu links={links} />
        </div>
      </div>
    </nav>
  );
}
