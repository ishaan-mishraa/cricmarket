'use client';

import Image from 'next/image';
import { useState } from 'react';
import { initials } from '@/lib/format';
import { teamTint } from '@/lib/teams';

interface Props {
  name: string;
  src: string | null;
  sizes: string;
  team?: string | null;
  /** Leave empty where the name is already written next to the photo. */
  alt?: string;
  preload?: boolean;
  textClass?: string;
  /** Where to anchor the photo when it is cropped. Faces sit about a third of the way down. */
  focus?: string;
}

/** Fills its parent, which must be positioned. Shows initials on the team colour when there is no photo. */
export default function PlayerPhoto({ name, src, sizes, team, alt = '', preload, textClass = 'text-4xl', focus = 'top' }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || src === failedSrc) {
    return (
      <span aria-hidden className={`absolute inset-0 flex items-center justify-center font-bold text-white/75 ${textClass}`} style={{ backgroundColor: teamTint(team, 34) }}>
        {initials(name)}
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      onError={() => setFailedSrc(src)}
      // Wikimedia throttles server-side fetches, so let the browser load those directly.
      unoptimized={src.includes('.wikimedia.org/')}
      className="object-cover"
      style={{ objectPosition: focus === 'top' ? '50% 0%' : focus }}
    />
  );
}
