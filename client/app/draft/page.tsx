import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { dropPlayer } from '@/app/actions/draft';
import AISquadReview from '@/components/AISquadReview';
import PlayerPhoto from '@/components/PlayerPhoto';
import Price from '@/components/Price';
import { getSeasons } from '@/lib/api';
import { getSquad, MAX_SQUAD, totalSpent } from '@/lib/squad';
import { createClient } from '@/utils/supabase/server';

export const metadata: Metadata = { title: 'Draft Room' };

export default async function DraftRoom() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [{ data: profile }, squad, [season]] = await Promise.all([
    supabase.from('manager_profiles').select('display_name').eq('id', user.id).maybeSingle(),
    getSquad(supabase, user.id),
    getSeasons(),
  ]);
  const remaining = season.purse - totalSpent(squad);

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4 pt-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-50">Draft Room</h1>
          <p className="mt-1 text-zinc-400">{profile?.display_name ? `${profile.display_name}'s squad` : 'Your squad'}, IPL {season.year} prices</p>
        </div>
        <Link href="/players" className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-300">Add players</Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <p className="text-sm text-zinc-400">Purse left</p>
          <p className={`mt-1 text-3xl font-bold ${remaining >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}><Price inr={remaining} /></p>
          <p className="mt-1 text-sm text-zinc-500">of <Price inr={season.purse} /></p>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <p className="text-sm text-zinc-400">Players</p>
          <p className="mt-1 text-3xl font-bold text-zinc-100">{squad.length} of {MAX_SQUAD}</p>
        </div>
      </section>

      {squad.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-zinc-800 p-12 text-center text-zinc-500">No players yet. Open a player&apos;s page to draft them.</p>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {squad.map(({ player_id, draft_price_usd, players: player }) => (
              <li key={player_id} className="flex items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-900/20 p-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-950">
                  <PlayerPhoto name={player.name} src={player.image_url} sizes="64px" textClass="text-lg" />
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/players/${player.slug}`} className="block truncate font-semibold text-zinc-100 hover:underline">{player.name}</Link>
                  <p className="truncate text-xs text-zinc-400">{player.role}</p>
                  <p className="mt-1 text-sm font-semibold text-emerald-400"><Price inr={Number(draft_price_usd)} /></p>
                </div>
                <form action={dropPlayer.bind(null, player_id, player.slug)}>
                  <button type="submit" aria-label={`Drop ${player.name}`} title="Drop from squad" className="rounded-lg p-3 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </form>
              </li>
            ))}
          </ul>
          <AISquadReview />
        </>
      )}
    </div>
  );
}
