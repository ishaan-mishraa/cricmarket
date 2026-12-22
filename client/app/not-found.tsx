import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-20 text-center">
      <h1 className="display text-6xl">Page not found</h1>
      <p className="mt-3 text-haze">There is no player, team or page at this address. The link may be old or misspelt.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/players" className="rounded-lg bg-chalk px-5 py-2.5 font-semibold text-night hover:bg-white">Find a player</Link>
        <Link href="/teams" className="rounded-lg border border-line px-5 py-2.5 font-semibold hover:bg-raised">See all teams</Link>
      </div>
    </div>
  );
}
