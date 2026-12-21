import Link from 'next/link';
import PlayerPhoto from './PlayerPhoto';
import Price from './Price';

interface Props {
  slug: string;
  name: string;
  role: string | null;
  imageUrl: string | null;
  price: number | null;
  detail?: string;
}

export default function PlayerCard({ slug, name, role, imageUrl, price, detail }: Props) {
  return (
    <Link href={`/players/${slug}`} className="block overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40 transition-colors hover:border-zinc-600">
      <div className="relative aspect-square w-full bg-zinc-950">
        <PlayerPhoto name={name} src={imageUrl} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 200px" />
      </div>
      <div className="p-3">
        <p className="truncate font-semibold text-zinc-100">{name}</p>
        <p className="truncate text-xs text-zinc-400">{role ?? 'Role unknown'}</p>
        <p className="mt-2 text-sm font-semibold text-emerald-400"><Price inr={price} /></p>
        {detail && <p className="truncate text-xs text-zinc-500">{detail}</p>}
      </div>
    </Link>
  );
}
