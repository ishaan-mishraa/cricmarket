import 'server-only';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@/utils/supabase/server';
import type { AiResult, PlayerStats } from '@/types';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash';

/** Check sign-in and the daily limit, then ask Gemini. */
export async function askGemini<T>(
  prompt: string,
  parse: (text: string) => T,
  config?: { responseMimeType: string },
): Promise<AiResult<T>> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { ok: false, error: 'The AI assistant is not configured.' };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to use the AI assistant.' };

  const { data: allowed, error } = await supabase.rpc('consume_ai_credit');
  if (error) {
    console.error('AI limit check failed:', error.message);
    return { ok: false, error: 'The AI assistant is unavailable. Please try again later.' };
  }
  if (!allowed) return { ok: false, error: 'Daily AI limit reached. Please try again tomorrow.' };

  try {
    const response = await new GoogleGenAI({ apiKey }).models.generateContent({ model: MODEL, contents: prompt, config });
    return { ok: true, data: parse(response.text ?? '') };
  } catch (cause) {
    console.error('Gemini request failed:', cause);
    return { ok: false, error: 'The AI assistant could not answer. Please try again.' };
  }
}

export function describeStats(stats: PlayerStats[]): string {
  const rows = stats.filter((row) => row.format_or_league === 'IPL' || row.format_or_league === 'T20I');
  if (rows.length === 0) return 'No IPL or T20 international record.';
  return rows.map((row) =>
    `${row.format_or_league}: ${row.matches} matches, ${row.runs} runs, average ${row.batting_avg}, ` +
    `strike rate ${row.batting_strike_rate}, ${row.wickets} wickets, economy ${row.economy}, ` +
    `best bowling ${row.best_bowling ?? 'none'}`
  ).join('\n');
}
