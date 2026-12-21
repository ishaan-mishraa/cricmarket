'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCurrency } from './CurrencyProvider';

export interface PricePoint {
  year: number;
  price: number;
  team: string;
  type: string;
}

function PriceTooltip({ active, payload }: { active?: boolean; payload?: { payload: PricePoint }[] }) {
  const { formatPrice } = useCurrency();
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="rounded-lg border border-zinc-700 bg-zinc-950 p-3 text-sm">
      <p className="font-semibold text-zinc-100">{point.year}: {formatPrice(point.price)}</p>
      <p className="text-zinc-400">{point.team}</p>
      <p className="text-zinc-500">{point.type}</p>
    </div>
  );
}

export default function ValuationChart({ data }: { data: PricePoint[] }) {
  const { formatPrice } = useCurrency();
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 256 }}>
        <BarChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#27272a" vertical={false} />
          <XAxis dataKey="year" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} width={72} tickFormatter={(value: number) => formatPrice(value)} />
          <Tooltip content={<PriceTooltip />} cursor={{ fill: '#27272a', opacity: 0.4 }} />
          <Bar dataKey="price" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={56} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
