import type { ComponentProps } from 'react';
import { ChevronDown } from 'lucide-react';

export default function Select({ label, compact = false, ...props }: Omit<ComponentProps<'select'>, 'className'> & { label: string; compact?: boolean }) {
  return (
    <span className="relative block">
      <select
        aria-label={label}
        className={`w-full cursor-pointer appearance-none truncate rounded-lg border border-zinc-800 bg-zinc-900 pl-3 pr-8 text-zinc-100 transition-colors hover:border-zinc-600 ${compact ? 'py-1.5 text-sm font-medium' : 'py-2.5'}`}
        {...props}
      />
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
    </span>
  );
}
