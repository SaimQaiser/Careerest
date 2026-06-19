import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { tokens } from '../../theme/theme.js';

const fmt = (n) => (n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`);

/**
 * Salary trajectory area chart.
 * @param {{ data: {label:string, amount:number}[], height?: number }} props
 */
export default function SalaryChart({ data = [], height = 200 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 6, right: 8, left: -8, bottom: 0 }}>
        <defs>
          <linearGradient id="salaryFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tokens.buttonPrimary} stopOpacity={0.35} />
            <stop offset="100%" stopColor={tokens.accent} stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={tokens.border} vertical={false} />
        <XAxis dataKey="label" tick={{ fill: '#52606D', fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={fmt} tick={{ fill: '#52606D', fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
        <Tooltip
          formatter={(v) => [fmt(v), 'Salary']}
          contentStyle={{ borderRadius: 12, border: `1px solid ${tokens.border}`, fontWeight: 600 }}
        />
        <Area type="monotone" dataKey="amount" stroke={tokens.buttonPrimary} strokeWidth={2.5} fill="url(#salaryFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
