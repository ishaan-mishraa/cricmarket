'use client';

import Image from 'next/image';
import { useState } from 'react';
import { initials } from '@/lib/format';

interface Props {
  name: string;
  src: string | null;
  sizes: string;
  preload?: boolean;
  textClass?: string;
}

/** Fills its parent, which must be positioned. Shows initials when there is no photo or it fails to load. */
export default function PlayerPhoto({ name, src, sizes, preload, textClass = 'text-3xl' }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || src === failedSrc) {
    return (
      <div role="img" aria-label={name} className={`absolute inset-0 flex items-center justify-center bg-zinc-800 font-semibold text-zinc-400 ${textClass}`}>
        {initials(name)}
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={name}
      fill
      sizes={sizes}
      preload={preload}
      onError={() => setFailedSrc(src)}
      // Wikimedia throttles server-side fetches, so let the browser load those directly.
      unoptimized={src.includes('.wikimedia.org/')}
      className="object-cover object-top"
    />
  );
}
