import Link from 'next/link';

interface Props {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
}

export default function Pagination({ page, pageCount, hrefFor }: Props) {
  if (pageCount <= 1) return null;
  const style = 'rounded-lg border border-zinc-800 px-4 py-2 text-sm font-medium';
  const link = (target: number, label: string) =>
    target >= 1 && target <= pageCount
      ? <Link href={hrefFor(target)} className={`${style} text-zinc-200 hover:border-zinc-600`}>{label}</Link>
      : <span aria-disabled="true" className={`${style} text-zinc-600`}>{label}</span>;

  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-4">
      {link(page - 1, 'Previous')}
      <span className="text-sm text-zinc-400">Page {page} of {pageCount}</span>
      {link(page + 1, 'Next')}
    </nav>
  );
}
