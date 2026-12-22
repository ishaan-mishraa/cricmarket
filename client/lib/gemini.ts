import { GoogleGenAI } from '@google/genai';

/** Tried in order. Google's newest model is sometimes overloaded, so older ones are kept as backups. */
export const GEMINI_MODELS = [process.env.GEMINI_MODEL, 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-2.5-flash']
  .filter((model, i, all): model is string => Boolean(model) && all.indexOf(model) === i);

const ATTEMPT_TIMEOUT_MS = 12_000;

/** A busy, missing, rate-limited or slow model is worth trying again with the next one. A bad request is not. */
export function isWorthRetrying(error: unknown): boolean {
  const status = (error as { status?: unknown })?.status;
  return typeof status !== 'number' || status === 404 || status === 408 || status === 429 || status >= 500;
}

/** True when Google says it is overloaded or rate limited, so the visitor should simply try again later. */
export const isBusy = (error: unknown) => [429, 503].includes((error as { status?: number })?.status ?? 0);

interface Options {
  apiKey: string;
  prompt: string;
  config?: { responseMimeType: string };
  models?: string[];
  timeoutMs?: number;
  /** For tests. */
  baseUrl?: string;
}

/** Ask Gemini, moving to the next model when one fails. Throws the last error if every model fails. */
export async function generateText({ apiKey, prompt, config, models = GEMINI_MODELS, timeoutMs = ATTEMPT_TIMEOUT_MS, baseUrl }: Options): Promise<string> {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: timeoutMs, ...(baseUrl && { baseUrl }) } });
  let lastError: unknown = new Error('No Gemini models are configured');
  for (const model of models) {
    try {
      const response = await ai.models.generateContent({ model, contents: prompt, config });
      return response.text ?? '';
    } catch (error) {
      lastError = error;
      console.warn(`Gemini model ${model} failed:`, error instanceof Error ? error.message.slice(0, 200) : error);
      if (!isWorthRetrying(error)) break;
    }
  }
  throw lastError;
}
