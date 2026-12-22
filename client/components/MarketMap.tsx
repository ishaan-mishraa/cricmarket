'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { priceChange, splitName, type PriceChange } from '@/lib/players';
import { roleLabel } from '@/lib/roles';
import { teamStyle } from '@/lib/teams';
import { squarify, type Box } from '@/lib/treemap';
import type { PlayerRow } from '@/types';
import { useCurrency } from './CurrencyProvider';
import PlayerPhoto from './PlayerPhoto';

const FILL: Record<PriceChange, string> = { up: 'bg-up text-night', down: 'bg-down text-night', same: 'bg-same text-chalk', new: 'bg-new text-white' };
const MARK: Record<PriceChange, string> = { up: '▲', down: '▼', same: '', new: 'New' };

interface Tile extends Box { player: PlayerRow; change: PriceChange }
interface Group extends Box { team: string; total: number; header: Box; tiles: Tile[] }

/** Teams by money spent, then each team's players by price. Sizes are in layout units, shown as percentages. */
function layout(players: PlayerRow[], width: number, height: number, header: number): Group[] {
  // A single team needs no team strip of its own.
  if (new Set(players.map((player) => player.team)).size === 1) header = 0;
  const teams = new Map<string, PlayerRow[]>();
  for (const player of players) {
    if (player.team && player.price) teams.set(player.team, [...(teams.get(player.team) ?? []), player]);
  }
  const totals = [...teams].map(([team, squad]) => ({ team, squad, total: squad.reduce((sum, p) => sum + (p.price ?? 0), 0) }));
  return squarify(totals, (team) => team.total, { x: 0, y: 0, w: width, h: height }).map(({ item, ...box }) => ({
    ...box,
    team: item.team,
    total: item.total,
    header: { x: box.x, y: box.y, w: box.w, h: header },
    tiles: squarify(item.squad, (player) => player.price ?? 0, { x: box.x, y: box.y + header, w: box.w, h: Math.max(box.h - header, 0) })
      .map(({ item: player, ...tile }) => ({ ...tile, player, change: priceChange(player) ?? 'same' })),
  }));
}

const place = ({ x, y, w, h }: Box, width: number, height: number) => ({
  left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%`, width: `${(w / width) * 100}%`, height: `${(h / height) * 100}%`,
});

interface Props {
  players: PlayerRow[];
  season: number;
}

/** Every player in a season's squads as a tile: size is price, colour is the change from the season before. */
export default function MarketMap({ players, season }: Props) {
  const { formatPrice } = useCurrency();
  const [tip, setTip] = useState<{ tile: Tile; x: number; y: number } | null>(null);
  const wide = useMemo(() => ({ width: 1200, height: 660, groups: layout(players, 1200, 660, 24) }), [players]);
  const tall = useMemo(() => ({ width: 360, height: 820, groups: layout(players, 360, 820, 20) }), [players]);

  const describe = ({ player, change }: Tile) => {
    const before = player.previous;
    const was = before && before.price !== null ? `${formatPrice(before.price)}${before.team && before.team !== player.team ? ` with ${teamStyle(before.team).short}` : ''}` : '';
    const line = {
      up: `Up from ${was} in ${season - 1}`,
      down: `Down from ${was} in ${season - 1}`,
      same: before ? `Same price as ${season - 1}` : '',
      new: `Not in an IPL ${season - 1} squad`,
    }[change];
    return { price: formatPrice(player.price ?? 0), line };
  };

  const show = (tile: Tile, x: number, y: number) => setTip({ tile, x, y });

  const render = ({ width, height, groups }: typeof wide, className: string) => (
    <div className={`relative w-full ${className}`}>
      {groups.map((group) => {
        const { short, color, ink } = teamStyle(group.team);
        if (group.header.h === 0) return null;
        return (
          <p key={group.team} className="map-team absolute p-px" style={place(group.header, width, height)}>
            <span className="flex h-full items-center overflow-hidden whitespace-nowrap rounded-t-[3px] px-1.5 font-display text-sm tracking-wide" style={{ backgroundColor: color, color: ink }}>
              <span className="map-team-name">{short}</span>
            </span>
          </p>
        );
      })}
      {groups.flatMap((group) => group.tiles.map((tile) => {
        const [first, last] = splitName(tile.player.name);
        const { price } = describe(tile);
        // Tall and square tiles show the photo above the name. Wide ones show it at the side, so faces stay whole.
        const wideTile = tile.w > tile.h * 1.35;
        const big = tile.w >= 92 && tile.h >= 100;
        return (
          <Link
            key={tile.player.slug} prefetch={false} href={`/players/${tile.player.slug}`}
            onPointerEnter={(event) => show(tile, event.clientX, event.clientY)}
            onPointerMove={(event) => show(tile, event.clientX, event.clientY)}
            onFocus={(event) => { const r = event.currentTarget.getBoundingClientRect(); show(tile, r.left + r.width / 2, r.top); }}
            onBlur={() => setTip(null)}
            className="map-tile group absolute p-px focus-visible:z-10"
            style={place(tile, width, height)}
          >
            <span className={`flex h-full overflow-hidden rounded-[2px] transition-[filter] group-hover:brightness-125 ${wideTile ? 'flex-row' : 'flex-col'} ${FILL[tile.change]}`}>
              {big && (
                <span className={`map-photo relative ${wideTile ? 'aspect-square h-full shrink-0' : 'min-h-0 flex-1'}`}>
                  <PlayerPhoto name={tile.player.name} src={tile.player.imageUrl} team={tile.player.team} sizes="240px" focus="50% 30%" />
                </span>
              )}
              {/* Screen readers get the full name and details. The short label is for the eye only. */}
              <span className="sr-only">{`${tile.player.name}, ${tile.player.team}, ${price}. ${describe(tile).line}`}</span>
              <span aria-hidden className={`map-label min-w-0 px-1.5 pb-1 pt-0.5 leading-tight ${wideTile ? 'mt-auto flex-1' : 'mt-auto shrink-0'}`}>
                {/* Scorecard style, so the many Sharmas and Singhs can be told apart. */}
                <span className="block truncate font-display text-[15px] tracking-wide">{first && `${first.charAt(0)} `}{last}</span>
                <span className="map-price truncate text-xs font-semibold">
                  {price} {MARK[tile.change]}
                </span>
              </span>
            </span>
          </Link>
        );
      }))}
    </div>
  );

  const tipStyle = tip && {
    left: Math.min(Math.max(tip.x, 140), (typeof window === 'undefined' ? 1200 : window.innerWidth) - 140),
    top: tip.y,
  };

  return (
    <div onPointerLeave={() => setTip(null)} className="relative">
      {render(wide, 'hidden aspect-[1200/660] md:block')}
      {render(tall, 'aspect-[360/820] md:hidden')}
      {tip && tipStyle && (
        <div role="tooltip" className="pointer-events-none fixed z-50 w-64 -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-xl border border-line bg-raised p-3 text-sm shadow-2xl shadow-black/60" style={tipStyle}>
          <p className="font-semibold text-chalk">{tip.tile.player.name}</p>
          <p className="text-haze">{roleLabel(tip.tile.player.role)}, {tip.tile.player.team}</p>
          <p className="mt-2 font-display text-2xl text-money">{describe(tip.tile).price}</p>
          {describe(tip.tile).line && <p className="text-haze">{describe(tip.tile).line}</p>}
        </div>
      )}
    </div>
  );
}

export function MarketLegend({ players, season }: Props) {
  const counts = players.reduce<Record<PriceChange, number>>((all, player) => {
    const change = priceChange(player);
    if (change && player.price) all[change] += 1;
    return all;
  }, { up: 0, down: 0, same: 0, new: 0 });
  const items: [PriceChange, string][] = [
    ['up', `paid more than in ${season - 1}`], ['down', 'paid less'], ['same', 'same price'], ['new', `not in a ${season - 1} squad`],
  ];
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-haze">
      {items.map(([change, label]) => (
        <li key={change} className="flex items-center gap-2">
          <span aria-hidden className={`h-3 w-3 rounded-sm ${FILL[change].split(' ')[0]}`} />
          <span><span className="font-semibold text-chalk">{counts[change]}</span> {label}</span>
        </li>
      ))}
    </ul>
  );
}
