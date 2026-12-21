import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { COUNTRIES_WITH_FLAGS, flagPath } from '../lib/countries';
import { formatFull, formatShort, initials, wikimediaCredit } from '../lib/format';
import { pickSeason, readText } from '../lib/params';
import { filterPlayers, toPlayerRow } from '../lib/players';
import { purseSegments, toPurse } from '../lib/purse';
import { groupByRole, playingStyle, roleLabel, shortRoleLabel } from '../lib/roles';
import { searchByName } from '../lib/search';
import { TEAM_NAMES, teamFromSlug, teamLogo, teamSlug, teamStyle } from '../lib/teams';
import type { PlayerRow } from '../types';

const row = (name: string, extra: Partial<PlayerRow> = {}): PlayerRow => ({
  slug: name.toLowerCase().replace(/ /g, '-'), name, role: 'Bowler', nationality: 'India',
  imageUrl: null, team: 'Mumbai Indians', year: 2027, price: 3_000_000, type: 'Auction', ...extra,
});
const names = (rows: { name: string }[]) => rows.map(({ name }) => name);

describe('formatShort', () => {
  it('uses crore and lakh for rupees', () => {
    expect(formatShort(94_000_000, 'INR')).toBe('₹9.4\u00a0Cr');
    expect(formatShort(13_000_000_000, 'INR')).toBe('₹1,300\u00a0Cr');
    expect(formatShort(3_000_000, 'INR')).toBe('₹30\u00a0L');
    expect(formatShort(0, 'INR')).toBe('₹0');
    expect(formatShort(-25_000_000, 'INR')).toBe('₹-2.5\u00a0Cr');
  });
  it('uses compact notation for other currencies', () => {
    expect(formatShort(1_128_000, 'USD')).toBe('$1.13M');
  });
});

it('formatFull groups rupees the Indian way', () => {
  expect(formatFull(180_000_000, 'INR')).toBe('₹18,00,00,000');
});

it('initials handles one name, several names and hyphens', () => {
  expect(initials('Vaibhav Sooryavanshi')).toBe('VS');
  expect(initials('Lhuan-dre Pretorius')).toBe('LP');
  expect(initials('Pele')).toBe('P');
  expect(initials('')).toBe('?');
});

it('every team has a logo file and a slug that leads back to it', () => {
  expect(TEAM_NAMES).toHaveLength(10);
  for (const name of TEAM_NAMES) {
    expect(existsSync(`public${teamLogo(name)}`)).toBe(true);
    expect(teamFromSlug(teamSlug(name))).toBe(name);
  }
  expect(teamFromSlug('nobody')).toBeUndefined();
  expect(teamStyle('A future team').ink).toBe('#ffffff');
});

describe('searchByName', () => {
  const players = ['Vaibhav Sooryavanshi', 'Suryakumar Yadav', 'Varun Chakaravarthy', 'Virat Kohli', 'Rashid Khan'].map((name) => row(name));
  it('finds exact text anywhere in the name', () => {
    expect(names(searchByName(players, 'KOHLI'))).toEqual(['Virat Kohli']);
    expect(searchByName(players, ' ')).toHaveLength(5);
  });
  it('allows other spellings when nothing matches exactly', () => {
    expect(names(searchByName(players, 'Suryavanshi'))).toEqual(['Vaibhav Sooryavanshi']);
    expect(names(searchByName(players, 'vaibhav suryavanshi'))).toEqual(['Vaibhav Sooryavanshi']);
    expect(names(searchByName(players, 'Chakravarthy'))).toEqual(['Varun Chakaravarthy']);
    expect(names(searchByName(players, 'kholi'))).toEqual([]);
    expect(names(searchByName(players, 'xyz'))).toEqual([]);
  });
});

it('filterPlayers filters, sorts and keeps unpublished prices last', () => {
  const players = [
    row('Cheap', { price: 1 }), row('Unknown', { price: null, nationality: 'Australia' }), row('Dear', { price: 9 }),
    row('Keeper', { price: 5, role: 'WK-Batsman', team: 'Delhi Capitals' }),
  ];
  const all = { search: '', role: '', team: '', country: '', sort: 'price' };
  expect(names(filterPlayers(players, all))).toEqual(['Dear', 'Keeper', 'Cheap', 'Unknown']);
  expect(names(filterPlayers(players, { ...all, sort: 'lowest' }))).toEqual(['Cheap', 'Keeper', 'Dear', 'Unknown']);
  expect(names(filterPlayers(players, { ...all, sort: 'name' }))).toEqual(['Cheap', 'Dear', 'Keeper', 'Unknown']);
  expect(names(filterPlayers(players, { ...all, team: 'Delhi Capitals' }))).toEqual(['Keeper']);
  expect(names(filterPlayers(players, { ...all, role: 'Bowler', search: 'dea' }))).toEqual(['Dear']);
  expect(names(filterPlayers(players, { ...all, country: 'Australia' }))).toEqual(['Unknown']);
});

it('every listed country has a flag file, and others fall back to no flag', () => {
  for (const country of COUNTRIES_WITH_FLAGS) expect(existsSync(`public${flagPath(country)}`)).toBe(true);
  expect(flagPath('Portugal')).toBeNull();
  expect(flagPath(null)).toBeNull();
});

it('toPlayerRow uses the latest season', () => {
  const price = (year: number, name: string) => ({ year, actual_price_local: year, acquisition_type: 'Auction', teams: { name } });
  const result = toPlayerRow({
    id: '1', slug: 'mitchell-starc', name: 'Mitchell Starc', role: 'Bowler', nationality: 'Australia', image_url: null,
    valuations: [price(2025, 'Delhi Capitals'), price(2026, 'Delhi Capitals'), price(2024, 'Kolkata Knight Riders')],
  });
  expect(result).toMatchObject({ year: 2026, team: 'Delhi Capitals', price: 2026 });
});

it('groupByRole keeps everyone, including players without a role', () => {
  const squad = [row('A'), row('B', { role: 'Batsman' }), row('C', { role: null }), row('D', { role: 'Batting Allrounder' })];
  expect(groupByRole(squad).map(({ title, players }) => [title, names(players)])).toEqual([
    ['Batters', ['B']], ['All-rounders', ['D']], ['Bowlers', ['A']], ['Role not listed', ['C']],
  ]);
  expect(roleLabel('WK-Batsman')).toBe('Wicketkeeper');
  expect(shortRoleLabel('Bowling Allrounder')).toBe('All-rounder');
  expect(shortRoleLabel('Bowler')).toBe('Bowler');
});

it('playingStyle reads as one phrase', () => {
  expect(playingStyle('Right Handed Bat', 'Right-arm medium')).toBe('Right-handed bat, right-arm medium');
  expect(playingStyle(null, 'Left-arm orthodox')).toBe('Left-arm orthodox');
  expect(playingStyle(null, null)).toBe('');
});

it('purse segments always add up to the whole purse', () => {
  const team = (purse: object) => ({ id: '1', name: 'X', league: 'IPL', primary_color: null, team_seasons: [{ year: 2022, ...purse }] }) as Parameters<typeof toPurse>[0];
  const purse = toPurse(team({ total_purse: 900, remaining_purse: null, retention_spend: 310, auction_spend: 590 }))!;
  expect(purse).toEqual({ total: 900, before: 310, auction: 590, left: 0 });
  expect(purseSegments(purse).reduce((sum, { amount }) => sum + amount, 0)).toBe(900);
  expect(toPurse({ ...team({}), team_seasons: [] })).toBeNull();
});

it('wikimediaCredit links to the file page for full and thumbnail URLs', () => {
  expect(wikimediaCredit('https://upload.wikimedia.org/wikipedia/commons/a/ae/Suyash_Sharma.png'))
    .toBe('https://commons.wikimedia.org/wiki/File:Suyash_Sharma.png');
  expect(wikimediaCredit('https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Sachin_baby.jpg/500px-Sachin_baby.jpg'))
    .toBe('https://commons.wikimedia.org/wiki/File:Sachin_baby.jpg');
  expect(wikimediaCredit('https://static.cricbuzz.com/a/img/v1/500x500/i1/c1/x.jpg')).toBeNull();
  expect(wikimediaCredit(null)).toBeNull();
});

it('reads query parameters safely', () => {
  const seasons = [{ year: 2027, purse: 2 }, { year: 2026, purse: 1 }];
  expect(pickSeason('2026', seasons).year).toBe(2026);
  expect(pickSeason('1999', seasons).year).toBe(2027);
  expect(pickSeason(['2026', '2027'], seasons).year).toBe(2027);
  expect(readText('  ')).toBeUndefined();
});
