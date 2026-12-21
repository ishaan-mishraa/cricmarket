const link = 'text-zinc-200 underline underline-offset-4 hover:text-emerald-400';

export default function Footer() {
  return (
    <footer className="border-t border-zinc-800">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-zinc-400 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <p className="max-w-prose">
          Auction prices, squads and stats are from Cricbuzz and refresh every day. Other currencies use{' '}
          <a href="https://www.exchangerate-api.com" className={link}>rates by Exchange Rate API</a>.
        </p>
        <p>
          Built by <a href="https://ishaanm.dev" className={link}>Ishaan Mishra</a>. The{' '}
          <a href="https://github.com/ishaan-mishraa/cricmarket" className={link}>code is on GitHub</a>.
        </p>
      </div>
    </footer>
  );
}
