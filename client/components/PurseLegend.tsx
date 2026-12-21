import { PURSE_TONES, type PurseSegment } from '@/lib/purse';
import Price from './Price';

/** Names the colours in a purse bar, with the amounts for a single team. */
export default function PurseLegend({ segments, withAmounts = false }: { segments: PurseSegment[]; withAmounts?: boolean }) {
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-400">
      {segments.map(({ label, tone, amount }) => (
        <li key={label} className="flex items-center gap-2">
          <span aria-hidden className={`h-2.5 w-2.5 rounded-sm ${PURSE_TONES[tone]}`} />
          {label}
          {withAmounts && <span className="font-semibold text-zinc-100"><Price inr={amount} /></span>}
        </li>
      ))}
    </ul>
  );
}
