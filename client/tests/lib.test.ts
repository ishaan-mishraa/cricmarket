import { describe, expect, it } from 'vitest';
import { formatFull, formatShort, initials, teamLogo, wikimediaCredit } from '../lib/format';
import { pickSeason, readPage, readText } from '../lib/params';

describe('formatShort', () => {
  it('uses crore and lakh for rupees', () => {
    expect(formatShort(94_000_000, 'INR')).toBe('₹9.4 Cr');
    expect(formatShort(13_000_000_000, 'INR')).toBe('₹1,300 Cr');
    expect(formatShort(3_000_000, 'INR')).toBe('₹30 L');
    expect(formatShort(0, 'INR')).toBe('₹0');
    expect(formatShort(-25_000_000, 'INR')).toBe('₹-2.5 Cr');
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

it('teamLogo matches the file names in public/teams', () => {
  expect(teamLogo('Royal Challengers Bengaluru')).toBe('/teams/royal-challengers-bengaluru.png');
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
  expect(['3', '0', '-1', '1.5', 'abc', undefined].map(readPage)).toEqual([3, 1, 1, 1, 1, 1]);
  expect(readText('  ')).toBeUndefined();
});
