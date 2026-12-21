'use client';

import { useEffect } from 'react';

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg py-20 text-center">
      <h1 className="text-3xl font-bold tracking-tight">This page could not load</h1>
      <p className="mt-3 text-zinc-400">The auction data did not arrive. Try again, or come back in a few minutes.</p>
      <button onClick={() => retry()} className="mt-8 rounded-lg bg-zinc-100 px-5 py-2.5 font-semibold text-zinc-900 hover:bg-white">Try again</button>
    </div>
  );
}
