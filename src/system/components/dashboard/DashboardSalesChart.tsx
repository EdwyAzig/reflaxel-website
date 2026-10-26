import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart2 } from 'lucide-react';
import type { DashboardStats } from '@cms/types/dashboard';
import { formatEuro, formatMonthLabel } from './dashboardUtils';

interface Props {
  sales: DashboardStats['sales'];
}

function useChartContainerReady() {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      setReady(width > 0 && height > 0);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, ready };
}

export function DashboardSalesChart({ sales }: Props) {
  const { ref, ready } = useChartContainerReady();
  const data = sales.revenueByMonth.map((m) => ({
    name: formatMonthLabel(m.month),
    fatturato: m.revenue,
    ordini: m.orders,
  }));

  return (
    <div className="card p-5 md:p-6">
      <div className="flex items-center gap-2 mb-5">
        <BarChart2 size={18} className="text-blue-500" />
        <h3 className="font-bold text-slate-800 text-base">Fatturato — ultimi 6 mesi</h3>
      </div>
      <div ref={ref} className="h-56 md:h-64 min-w-0 w-full">
        {ready ? (
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={224}>
            <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
                width={48}
              />
              <Tooltip
                formatter={(value: number, name: string) => [
                  name === 'fatturato' ? formatEuro(value) : value,
                  name === 'fatturato' ? 'Fatturato' : 'Ordini',
                ]}
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid #e2e8f0',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              />
              <Bar dataKey="fatturato" fill="var(--brand-primary)" radius={[6, 6, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full skeleton rounded-xl" aria-hidden />
        )}
      </div>
    </div>
  );
}
