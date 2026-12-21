import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Mynerve } from 'next/font/google';
import { createClient } from '@/utils/supabase/server';
import CurrencySelector from './CurrencySelector';
import MobileMenu from './MobileMenu';
import NavLinks from './NavLinks';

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
    { href: '/', label: 'Home' },
    { href: '/players', label: 'Players' },
    { href: '/teams', label: 'Teams' },
    ...(user ? [{ href: '/draft', label: 'Draft Room' }] : []),
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-950">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-10">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.svg" alt="" width={32} height={32} className="rounded-md" />
            <span className={`${logoFont.className} text-2xl tracking-tighter text-zinc-100`}>CricMarket</span>
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-7 md:flex"><NavLinks links={links} /></nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:block"><CurrencySelector /></div>
          {user ? (
            <form action={signOut}>
              <button type="submit" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100">
                <LogOut aria-hidden className="h-4 w-4" />Sign out
              </button>
            </form>
          ) : (
            <Link href="/login" className="rounded-lg bg-zinc-100 px-3.5 py-1.5 text-sm font-semibold text-zinc-900 transition-colors hover:bg-white">Sign in</Link>
          )}
          <MobileMenu links={links} />
        </div>
      </div>
    </header>
  );
}
