import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-20 text-center">
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-3 text-zinc-400">There is no player, team or page at this address. The link may be old or misspelt.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/players" className="rounded-lg bg-zinc-100 px-5 py-2.5 font-semibold text-zinc-900 hover:bg-white">Find a player</Link>
        <Link href="/teams" className="rounded-lg border border-zinc-700 px-5 py-2.5 font-semibold hover:bg-zinc-900">See all teams</Link>
      </div>
    </div>
  );
}
