import { teamStyle } from '@/lib/teams';
import type { Player } from '@/types';
import Price from './Price';
import TeamLogo from './TeamLogo';

/** One row per season, newest first. Bars use the colour of the team that paid. */
export default function PriceHistory({ valuations }: { valuations: Player['valuations'] }) {
  const rows = valuations.toSorted((a, b) => b.year - a.year);
  const highest = Math.max(...rows.map((row) => row.actual_price_local ?? 0), 1);
  return (
    <table className="w-full border-collapse">
      <caption className="pb-3 text-left text-xl font-semibold text-zinc-100">Price by season</caption>
      <thead className="sr-only">
        <tr><th>Season</th><th>Team</th><th>Price</th></tr>
      </thead>
      <tbody>
        {rows.map(({ year, teams: team, actual_price_local: price, acquisition_type: type }) => (
          <tr key={year} className="border-t border-zinc-800">
            <th scope="row" className="w-14 py-3 text-left font-semibold tabular-nums text-zinc-100">{year}</th>
            <td className="w-28 py-3 sm:w-40">
              {team && (
                <span className="flex items-center gap-3">
                  <TeamLogo name={team.name} size={32} />
                  <span>
                    <span className="block font-semibold leading-tight text-zinc-100"><abbr title={team.name} className="no-underline">{teamStyle(team.name).short}</abbr></span>
                    <span className="block text-xs text-zinc-400">{type}</span>
                  </span>
                </span>
              )}
            </td>
            <td className="py-3">
              <span className="flex items-center gap-3">
                {price !== null && (
                  <span aria-hidden className="block h-4 min-w-1 rounded-r" style={{ width: `calc((100% - 6rem) * ${Number(price) / highest})`, backgroundColor: teamStyle(team?.name).color }} />
                )}
                <span className="whitespace-nowrap font-semibold tabular-nums text-zinc-100"><Price inr={price === null ? null : Number(price)} /></span>
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
