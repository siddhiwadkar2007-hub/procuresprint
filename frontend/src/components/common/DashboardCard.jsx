import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function DashboardCard({ title, description, badge, icon: Icon, to, actionLabel = 'Open' }) {
  return (
    <Link
      to={to}
      className="card group flex flex-col justify-between p-6 sm:p-7 transition duration-200 hover:-translate-y-0.5 hover:border-[#16A6A0]/60 hover:shadow-elevated"
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#102B4E] text-white transition group-hover:bg-[#16A6A0]">
            {Icon && <Icon className="h-6 w-6" />}
          </div>
          {badge && (
            <span className="rounded-full border border-[#16A6A0]/30 bg-[#16A6A0]/10 px-3 py-1 text-xs font-semibold text-[#11837E]">
              {badge}
            </span>
          )}
        </div>

        <h2 className="mt-5 font-display text-lg font-bold text-[#102B4E] group-hover:text-[#16A6A0] transition">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
      </div>

      <div className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-[#102B4E] group-hover:text-[#16A6A0] transition">
        <span>{actionLabel}</span>
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </div>
    </Link>
  );
}
