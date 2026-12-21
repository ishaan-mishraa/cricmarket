'use client';

import { useState, useTransition } from 'react';
import { generateSquadReview } from '@/app/actions/ai';
import type { AiResult } from '@/types';

export default function AISquadReview() {
  const [result, setResult] = useState<AiResult<string> | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/20 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-zinc-100">AI squad review</h2>
          <p className="mt-1 text-sm text-zinc-500">Written by Gemini from your squad&apos;s stats. It can be wrong.</p>
        </div>
        <button
          onClick={() => startTransition(async () => setResult(await generateSquadReview()))}
          disabled={pending}
          className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-100 hover:bg-zinc-800 disabled:opacity-50"
        >
          {pending ? 'Writing...' : 'Review my squad'}
        </button>
      </div>
      <div aria-live="polite">
        {result && !result.ok && <p className="mt-4 text-sm text-rose-400">{result.error}</p>}
        {result?.ok && (
          <div className="mt-5 space-y-3 text-sm leading-relaxed text-zinc-300">
            {result.data.split('\n').filter((line) => line.trim()).map((line, i) => (
              <p key={i}>
                {line.split('**').map((text, j) => (j % 2 ? <strong key={j} className="text-zinc-100">{text}</strong> : text))}
              </p>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
