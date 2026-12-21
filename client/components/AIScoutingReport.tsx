'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { generateScoutingReport } from '@/app/actions/ai';
import type { AiResult, ScoutingReport } from '@/types';

function Points({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="font-semibold text-zinc-100">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-300">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  );
}

export default function AIScoutingReport({ slug, signedIn }: { slug: string; signedIn: boolean }) {
  const [result, setResult] = useState<AiResult<ScoutingReport> | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/20 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-zinc-100">AI scouting notes</h2>
          <p className="mt-1 text-sm text-zinc-500">Written by Gemini from the stats above. It can be wrong.</p>
        </div>
        {signedIn ? (
          <button
            onClick={() => startTransition(async () => setResult(await generateScoutingReport(slug)))}
            disabled={pending}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-100 hover:bg-zinc-800 disabled:opacity-50"
          >
            {pending ? 'Writing...' : 'Generate notes'}
          </button>
        ) : (
          <Link href="/login" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-100 hover:bg-zinc-800">
            Sign in to generate
          </Link>
        )}
      </div>
      <div aria-live="polite">
        {result && !result.ok && <p className="mt-4 text-sm text-rose-400">{result.error}</p>}
        {result?.ok && (
          <div className="mt-6 space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <Points title="Strengths" items={result.data.strengths} />
              <Points title="Weaknesses" items={result.data.weaknesses} />
            </div>
            <p className="border-t border-zinc-800 pt-4 text-sm text-zinc-200">{result.data.verdict}</p>
          </div>
        )}
      </div>
    </section>
  );
}
