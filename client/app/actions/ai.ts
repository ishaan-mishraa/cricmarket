'use server';

import { getPlayerBySlug, getSeasons } from '@/lib/api';
import { askGemini, describeStats } from '@/lib/ai';
import { formatShort } from '@/lib/format';
import { getSquad, MAX_SQUAD, totalSpent } from '@/lib/squad';
import { createClient } from '@/utils/supabase/server';
import type { AiResult, ScoutingReport } from '@/types';

function parseReport(text: string): ScoutingReport {
  const report = JSON.parse(text);
  const isList = (value: unknown) => Array.isArray(value) && value.every((item) => typeof item === 'string');
  if (!isList(report.strengths) || !isList(report.weaknesses) || typeof report.verdict !== 'string') {
    throw new Error('Unexpected report format');
  }
  return report;
}

export async function generateScoutingReport(slug: string): Promise<AiResult<ScoutingReport>> {
  const player = typeof slug === 'string' ? await getPlayerBySlug(slug) : null;
  if (!player) return { ok: false, error: 'Player not found.' };

  return askGemini(`
You are a T20 cricket scout. Write a short, fair report on ${player.name} (${player.role ?? 'unknown role'}).
Use only the numbers below. Do not invent facts. If there is little data, say so.

${describeStats(player.player_stats)}

Return JSON only: {"strengths": ["2-3 points"], "weaknesses": ["2-3 points"], "verdict": "two sentences"}`,
  parseReport, { responseMimeType: 'application/json' });
}

export async function generateSquadReview(): Promise<AiResult<string>> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to use the AI assistant.' };

  const [squad, [season]] = await Promise.all([getSquad(supabase, user.id), getSeasons()]);
  if (squad.length === 0) return { ok: false, error: 'Draft some players first.' };

  const remaining = formatShort(season.purse - totalSpent(squad), 'INR');
  const players = squad.map((slot) =>
    `- ${slot.players.name} (${slot.players.role}), ${formatShort(Number(slot.draft_price_usd), 'INR')}\n` +
    describeStats(slot.players.player_stats)
  ).join('\n');
  const task = squad.length < MAX_SQUAD
    ? `The squad has ${squad.length} of ${MAX_SQUAD} players. Cover: balance so far, two types of player to target next, and how to spend the remaining purse.`
    : 'The squad is complete. Cover: how well it fits together, the key player, the main weakness, and a realistic finish.';

  return askGemini(`
You are a T20 franchise analyst. Purse remaining: ${remaining}.

${players}

${task}
Use only these numbers. Write at most 200 words as short paragraphs. Use **bold** for headings and no other markdown.`,
  (text) => {
    if (!text.trim()) throw new Error('Empty response');
    return text;
  });
}
