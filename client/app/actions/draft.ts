'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  return { supabase, user };
}

/** The database sets the price and enforces the purse and squad size. */
export async function draftPlayer(playerId: string, slug: string) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from('user_squads').insert({ user_id: user.id, player_id: playerId });
  if (error) {
    // P0001 is a rule raised by enforce_draft_rules(), so its message is safe to show.
    const message = error.code === 'P0001' ? error.message
      : error.code === '23505' ? 'This player is already in your squad.'
      : 'Could not draft this player. Please try again.';
    redirect(`/players/${encodeURIComponent(slug)}?error=${encodeURIComponent(message)}`);
  }
  revalidatePath('/draft');
  redirect('/draft');
}

export async function dropPlayer(playerId: string, slug: string) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from('user_squads').delete().match({ user_id: user.id, player_id: playerId });
  if (error) console.error('Drop failed:', error.message);
  revalidatePath('/draft');
  revalidatePath(`/players/${slug}`);
}
