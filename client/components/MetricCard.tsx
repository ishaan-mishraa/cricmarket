import Price from './Price';

export default function MetricCard({ title, inr, note }: { title: string; inr: number; note?: string }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
      <p className="text-sm font-medium text-zinc-400">{title}</p>
      <p className="mt-2 text-3xl font-bold text-zinc-100"><Price inr={inr} /></p>
      {note && <p className="mt-1 text-sm text-zinc-500">{note}</p>}
    </div>
  );
}
