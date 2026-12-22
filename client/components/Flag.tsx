import Image from 'next/image';
import { flagPath } from '@/lib/countries';

interface Props {
  country: string | null;
  width?: number;
  /** Set when the country's name is written next to the flag. */
  named?: boolean;
}

export default function Flag({ country, width = 16, named = false }: Props) {
  const src = flagPath(country);
  if (!src || !country) return null;
  return (
    <Image src={src} alt={named ? '' : country} title={named ? undefined : country} width={width} height={width * 0.75} className="inline-block shrink-0 rounded-[2px] ring-1 ring-white/15" />
  );
}
