import type { PlayerStats } from '@/types';

const FORMATS = [
  { key: 'IPL', title: 'IPL career' },
  { key: 'T20I', title: 'T20 internationals' },
];

const rate = (value: number) => (Number(value) > 0 ? Number(value).toFixed(2) : '–');

export default function StatsTable({ stats }: { stats: PlayerStats[] }) {
  const sections = FORMATS.flatMap(({ key, title }) => {
    const row = stats.find((entry) => entry.format_or_league === key);
    return row ? [{ title, row }] : [];
  });

  if (sections.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-800 p-8 text-center text-zinc-500">
        No IPL or T20 international matches yet.
      </div>
    );
  }

  return sections.map(({ title, row }) => (
    <section key={title} className="rounded-2xl border border-zinc-800 bg-zinc-900/20 p-6">
      <h2 className="text-xl font-semibold text-zinc-100">{title}</h2>
      <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-zinc-800 bg-zinc-800 sm:grid-cols-4">
        {[
          ['Matches', row.matches], ['Runs', row.runs],
          ['Strike rate', rate(row.batting_strike_rate)], ['Average', rate(row.batting_avg)],
          ['Wickets', row.wickets], ['Economy', rate(row.economy)],
          ['Best bowling', row.best_bowling ?? '–'], ['Five-wicket hauls', row.five_wicket_hauls],
        ].map(([label, value]) => (
          <div key={label} className="bg-zinc-950 p-4">
            <dt className="text-sm text-zinc-500">{label}</dt>
            <dd className="mt-1 text-xl font-bold text-zinc-100">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  ));
}
