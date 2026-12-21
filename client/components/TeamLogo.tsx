import Image from 'next/image';
import { teamLogo } from '@/lib/format';

export default function TeamLogo({ name }: { name: string }) {
  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 p-1.5">
      <Image src={teamLogo(name)} alt="" width={44} height={44} className="h-full w-full object-contain" />
    </div>
  );
}
