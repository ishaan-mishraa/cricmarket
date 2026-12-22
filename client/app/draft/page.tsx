import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { dropPlayer } from '@/app/actions/draft';
import AISquadReview from '@/components/AISquadReview';
import Price from '@/components/Price';
import PurseBar from '@/components/PurseBar';
import SquadBoard from '@/components/SquadBoard';
import SubmitButton from '@/components/SubmitButton';
import { getPlayers, getSeasons } from '@/lib/api';
import { getSquad, MAX_SQUAD, totalSpent } from '@/lib/squad';
import { teamStyle } from '@/lib/teams';
import { createClient } from '@/utils/supabase/server';

// The AI notes run here. Gemini gets at most a few attempts, so a minute is plenty.
export const maxDuration = 60;

export const metadata: Metadata = { title: 'Draft Room' };

export default async function DraftRoom() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [squad, [season], everyone] = await Promise.all([getSquad(supabase, user.id), getSeasons(), getPlayers()]);
  const spent = totalSpent(squad);
  const left = season.purse - spent;

  const known = new Map(everyone.map((player) => [player.slug, player]));
  const ids = new Map(squad.map((slot) => [slot.players.slug, slot.player_id]));
  const players = squad.map(({ players: player, draft_price_usd }) => ({
    slug: player.slug, name: player.name, role: player.role, imageUrl: player.image_url,
    nationality: known.get(player.slug)?.nationality ?? null, team: known.get(player.slug)?.team ?? null,
    type: teamStyle(known.get(player.slug)?.team).short || null, price: Number(draft_price_usd),
  }));

  return (
    <div className="space-y-10">
      <header className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Draft Room</h1>
            <p className="mt-2 text-zinc-400">Build a squad of {MAX_SQUAD} at IPL {season.year} prices, within one team&apos;s purse of <Price inr={season.purse} />.</p>
          </div>
          <Link href="/players" className="rounded-lg bg-zinc-100 px-5 py-2.5 font-semibold text-zinc-900 transition-colors hover:bg-white">Find players</Link>
        </div>
        <div className="space-y-3">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-lg"><span className={`text-3xl font-bold ${left < 0 ? 'text-rose-400' : 'text-emerald-400'}`}><Price inr={left} /></span> left</p>
            <p className="text-zinc-400"><span className="font-semibold text-zinc-100">{squad.length}</span> of {MAX_SQUAD} players</p>
          </div>
          <PurseBar className="h-3" segments={[
            { label: 'Spent', amount: spent, tone: 'auction' },
            { label: 'Left', amount: Math.max(left, 0), tone: 'left' },
          ]} />
        </div>
      </header>

      {squad.length === 0 ? (
        <div className="border-y border-zinc-800 py-16 text-center">
          <p className="font-semibold">Your squad is empty</p>
          <p className="mt-1 text-zinc-400">Open a player&apos;s page and choose Draft player to add them here.</p>
        </div>
      ) : (
        <>
          <SquadBoard players={players} action={(player) => (
            <form action={dropPlayer.bind(null, ids.get(player.slug)!, player.slug)}>
              <SubmitButton pendingText="..." aria-label={`Drop ${player.name}`} title="Drop from squad" className="w-10 rounded-lg p-2.5 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300">
                <Trash2 aria-hidden className="mx-auto h-4 w-4" />
              </SubmitButton>
            </form>
          )} />
          <AISquadReview />
        </>
      )}
    </div>
  );
}
