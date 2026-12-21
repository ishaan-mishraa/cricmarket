import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { SquadSlot } from '@/types';

export const MAX_SQUAD = 15;

export async function getSquad(supabase: SupabaseClient, userId: string): Promise<SquadSlot[]> {
  const { data, error } = await supabase
    .from('user_squads')
    .select('player_id, draft_price_usd, players (id, name, slug, role, image_url, player_stats (*))')
    .eq('user_id', userId)
    .order('drafted_at')
    .overrideTypes<SquadSlot[], { merge: false }>();
  if (error) throw new Error(`Could not load squad: ${error.message}`);
  return data;
}

/** The column is called draft_price_usd for historical reasons, but it holds INR. */
export const totalSpent = (squad: SquadSlot[]) =>
  squad.reduce((sum, slot) => sum + Number(slot.draft_price_usd), 0);
