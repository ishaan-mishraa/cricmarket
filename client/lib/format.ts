export const CURRENCIES = ['INR', 'USD', 'GBP', 'AUD'] as const;
export type Currency = (typeof CURRENCIES)[number];

const trim = (value: number) => value.toLocaleString('en-IN', { maximumFractionDigits: 2 });

/** Short form, the way auction prices are quoted: ₹9.4 Cr, ₹30 L, $1.1M. */
export function formatShort(amount: number, currency: Currency): string {
  if (currency !== 'INR') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency', currency, notation: 'compact', maximumFractionDigits: 2,
    }).format(amount);
  }
  if (Math.abs(amount) >= 10_000_000) return `₹${trim(amount / 10_000_000)} Cr`;
  if (Math.abs(amount) >= 100_000) return `₹${trim(amount / 100_000)} L`;
  return `₹${trim(amount)}`;
}

export function formatFull(amount: number, currency: Currency): string {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency', currency, maximumFractionDigits: 0,
  }).format(amount);
}

export function initials(name: string): string {
  const words = name.split(/[\s-]+/).filter(Boolean);
  if (words.length === 0) return '?';
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return (words[0][0] + last).toUpperCase();
}

/** Wikimedia photos need a credit, so link back to the file's page. */
export function wikimediaCredit(url: string | null): string | null {
  if (!url?.includes('.wikimedia.org/wikipedia/commons/')) return null;
  const parts = new URL(url).pathname.split('/');
  const file = parts.includes('thumb') ? parts[parts.length - 2] : parts[parts.length - 1];
  return `https://commons.wikimedia.org/wiki/File:${file}`;
}

export function teamLogo(teamName: string): string {
  return `/teams/${teamName.toLowerCase().replace(/ /g, '-')}.png`;
}
