'use client';

import { LogOut, Wallet } from 'lucide-react';
import Link from 'next/link';

/** The signed-in person's initial, opening a small menu. Uses the browser's popover, so Esc and clicking away close it. */
export default function AccountMenu({ email, signOut }: { email: string; signOut: () => Promise<void> }) {
  return (
    <>
      <button
        type="button" popoverTarget="account-menu" aria-label="Account"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-violet font-display text-lg text-night hover:brightness-110"
      >
        {email.charAt(0).toUpperCase()}
      </button>
      <div id="account-menu" popover="auto" className="fixed inset-auto right-4 top-16 m-0 w-64 rounded-xl border border-line bg-raised p-2 text-chalk shadow-2xl shadow-black/50">
        <p className="truncate px-3 py-2 text-sm text-haze">{email}</p>
        <Link href="/draft" className="flex items-center gap-3 rounded-lg px-3 py-2 font-medium hover:bg-high"><Wallet aria-hidden className="h-4 w-4 text-money" />Draft Room</Link>
        <form action={signOut}>
          <button type="submit" className="flex w-full items-center gap-3 rounded-lg px-3 py-2 font-medium hover:bg-high"><LogOut aria-hidden className="h-4 w-4 text-haze" />Sign out</button>
        </form>
      </div>
    </>
  );
}
