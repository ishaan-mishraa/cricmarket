import Image from 'next/image';
import { teamLogo } from '@/lib/teams';

/** Decorative: always show the team name, or its short form, next to it. */
export default function TeamLogo({ name, size }: { name: string; size: number }) {
  return (
    <Image src={teamLogo(name)} alt="" width={size} height={size} className="shrink-0 object-contain" style={{ width: size, height: size }} />
  );
}
