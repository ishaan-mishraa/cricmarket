'use client';

import { useLinkStatus } from 'next/link';
import { createPortal } from 'react-dom';

/**
 * Place inside a positioned <Link>. While the next page loads it dims the link and shows a bar
 * at the top of the window. Both wait a moment, so fast pages don't flicker.
 */
export default function LinkPending() {
  const { pending } = useLinkStatus();
  return (
    <>
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-0 bg-zinc-950/60 transition-opacity ${pending ? 'opacity-100 delay-150' : 'opacity-0'}`}
      />
      {pending && createPortal(<span role="progressbar" aria-label="Loading page" className="loading-bar" />, document.body)}
    </>
  );
}
