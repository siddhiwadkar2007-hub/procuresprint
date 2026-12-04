import React from 'react';

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'navy' }) {
  const iconBg =
    accent === 'teal'
      ? 'bg-[#16A6A0]/10 text-[#16A6A0]'
      : accent === 'amber'
      ? 'bg-amber-50 text-amber-600'
      : accent === 'emerald'
      ? 'bg-emerald-50 text-emerald-600'
      : 'bg-[#102B4E]/10 text-[#102B4E]';

  return (
    <div className="card p-5 transition hover:shadow-elevated">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#102B4E]">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
