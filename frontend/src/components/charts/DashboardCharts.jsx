import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

const PALETTE = ['#102B4E', '#16A6A0', '#3B82F6', '#F59E0B', '#64748B', '#10B981'];

export function SimpleBarChart({ data, dataKey = 'value', nameKey = 'name', height = 250, barColor = '#16A6A0' }) {
  if (!data || data.length === 0) {
    return <p className="py-10 text-center text-sm text-slate-400">No chart data available yet.</p>;
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey={nameKey} tick={{ fontSize: 11, fill: '#475569' }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              fontSize: '12px',
            }}
          />
          <Bar dataKey={dataKey} fill={barColor} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SimplePieChart({ data, height = 250 }) {
  if (!data || data.length === 0) {
    return <p className="py-10 text-center text-sm text-slate-400">No distribution data available yet.</p>;
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={3}
          >
            {data.map((_, idx) => (
              <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function KpiAchievementChart({ kpiResults, height = 260 }) {
  const chartData = (kpiResults || []).map((k) => ({
    name: k.kpi_name.length > 22 ? `${k.kpi_name.slice(0, 20)}...` : k.kpi_name,
    Achievement: Number(k.achievement_percentage || 0),
    TargetBaseline: 100,
  }));

  if (chartData.length === 0) {
    return <p className="py-8 text-center text-sm text-slate-400">No KPI metrics defined yet.</p>;
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
          <YAxis unit="%" domain={[0, 140]} tick={{ fontSize: 11, fill: '#475569' }} />
          <Tooltip
            formatter={(value) => [`${value}%`, '']}
            contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Bar dataKey="TargetBaseline" name="Target Benchmark (100%)" fill="#102B4E" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Achievement" name="Achieved (%)" fill="#16A6A0" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
