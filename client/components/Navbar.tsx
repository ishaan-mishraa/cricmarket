import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { Mynerve } from 'next/font/google';
import { createClient } from '@/utils/supabase/server';
import AccountMenu from './AccountMenu';
import CurrencySelector from './CurrencySelector';
import MobileMenu from './MobileMenu';
import NavLinks from './NavLinks';
import SearchButton from './SearchButton';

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
    { href: '/players', label: 'Players' },
    { href: '/teams', label: 'Teams' },
    ...(user ? [{ href: '/draft', label: 'Draft Room' }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-night/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <Image src="/logo.svg" alt="" width={32} height={32} className="rounded-md" />
          <span className={`${logoFont.className} text-2xl tracking-tighter text-chalk`}>CricMarket</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-6 md:flex"><NavLinks links={links} /></nav>

        <div className="ml-auto flex items-center gap-3">
          <div className="hidden lg:block"><SearchButton /></div>
          <div className="lg:hidden"><SearchButton compact /></div>
          <div className="hidden md:block"><CurrencySelector /></div>
          {user?.email ? (
            <AccountMenu email={user.email} signOut={signOut} />
          ) : (
            <Link href="/login" className="rounded-full bg-chalk px-4 py-1.5 text-sm font-semibold text-night transition-colors hover:bg-white">Sign in</Link>
          )}
          <MobileMenu links={links} />
        </div>
      </div>
    </header>
  );
}
