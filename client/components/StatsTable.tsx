import type { PlayerStats } from '@/types';

type Column = { label: string; row: PlayerStats };
type Stat = [label: string, value: (row: PlayerStats) => string];

const whole = (value: number) => Number(value).toLocaleString('en-IN');
// A rate of zero means there is nothing to measure, such as a bowling average with no wickets.
const rate = (value: number) => (Number(value) > 0 ? Number(value).toFixed(2) : '–');

const BATTING: Stat[] = [
  ['Runs', (row) => whole(row.runs)],
  ['Average', (row) => rate(row.batting_avg)],
  ['Strike rate', (row) => rate(row.batting_strike_rate)],
  ['Highest score', (row) => row.highest_score ?? '–'],
  ['Hundreds', (row) => whole(row.hundreds)],
  ['Fifties', (row) => whole(row.fifties)],
  ['Sixes', (row) => whole(row.sixes)],
];

const BOWLING: Stat[] = [
  ['Wickets', (row) => whole(row.wickets)],
  ['Economy', (row) => rate(row.economy)],
  ['Average', (row) => rate(row.bowling_avg)],
  ['Strike rate', (row) => rate(row.bowling_strike_rate)],
  ['Best figures', (row) => row.best_bowling ?? '–'],
  ['Four-wicket hauls', (row) => whole(row.four_wicket_hauls)],
  ['Five-wicket hauls', (row) => whole(row.five_wicket_hauls)],
];

function Table({ title, stats, columns }: { title: string; stats: Stat[]; columns: Column[] }) {
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr>
          <th scope="col" className="pb-3 text-left text-xl font-semibold text-zinc-100">{title}</th>
          {columns.map(({ label }) => <th key={label} scope="col" className="w-20 pb-3 text-right text-sm font-medium text-zinc-400">{label}</th>)}
        </tr>
      </thead>
      <tbody>
        {stats.map(([label, value]) => (
          <tr key={label} className="border-t border-zinc-800">
            <th scope="row" className="py-2.5 text-left font-normal text-zinc-400">{label}</th>
            {columns.map((column) => (
              <td key={column.label} className="py-2.5 text-right font-semibold tabular-nums text-zinc-100">{value(column.row)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Puts the player's main skill first and hides bowling for players who have never taken a wicket. */
export default function StatsTable({ stats, role }: { stats: PlayerStats[]; role: string | null }) {
  const columns = [{ key: 'IPL', label: 'IPL' }, { key: 'T20I', label: 'T20I' }].flatMap(({ key, label }) => {
    const row = stats.find((entry) => entry.format_or_league === key);
    return row ? [{ label, row }] : [];
  });
  if (columns.length === 0) return <p className="text-zinc-400">No IPL or T20 international matches yet.</p>;

  const matches: Stat = ['Matches', (row) => whole(row.matches)];
  const batting = { title: 'Batting', stats: BATTING };
  const bowling = { title: 'Bowling', stats: BOWLING };
  const bowlsFirst = role === 'Bowler' || role === 'Bowling Allrounder';
  const hasBowled = columns.some(({ row }) => row.wickets > 0);
  const tables = bowlsFirst ? [bowling, batting] : hasBowled ? [batting, bowling] : [batting];

  return (
    <div className="grid items-start gap-x-12 gap-y-8 md:grid-cols-2">
      {tables.map((table, i) => (
        <Table key={table.title} title={table.title} stats={i === 0 ? [matches, ...table.stats] : table.stats} columns={columns} />
      ))}
    </div>
  );
}
