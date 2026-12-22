'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { generateScoutingReport } from '@/app/actions/ai';
import type { AiResult, ScoutingReport } from '@/types';

function Points({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="font-semibold text-chalk">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-haze">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  );
}

export default function AIScoutingReport({ slug, signedIn }: { slug: string; signedIn: boolean }) {
  const [result, setResult] = useState<AiResult<ScoutingReport> | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <section className="border-t border-line pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-chalk">AI scouting notes</h2>
          <p className="mt-1 text-haze">Strengths, weaknesses and a verdict, written by Gemini from the stats above. It can be wrong.</p>
        </div>
        {signedIn ? (
          <button
            onClick={() => startTransition(async () => setResult(await generateScoutingReport(slug)))}
            disabled={pending}
            className="rounded-lg border border-line px-5 py-2.5 font-semibold text-chalk transition-colors hover:bg-raised disabled:opacity-60"
          >
            {pending ? 'Writing...' : 'Generate notes'}
          </button>
        ) : (
          <Link href="/login" className="rounded-lg border border-line px-5 py-2.5 font-semibold text-chalk transition-colors hover:bg-raised">
            Sign in to generate
          </Link>
        )}
      </div>
      <div aria-live="polite">
        {result && !result.ok && <p className="mt-4 text-sm text-down">{result.error}</p>}
        {result?.ok && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Points title="Strengths" items={result.data.strengths} />
              <Points title="Weaknesses" items={result.data.weaknesses} />
            </div>
            <div><h3 className="font-semibold text-chalk">Verdict</h3><p className="mt-2 max-w-prose text-haze">{result.data.verdict}</p></div>
          </div>
        )}
      </div>
    </section>
  );
}
