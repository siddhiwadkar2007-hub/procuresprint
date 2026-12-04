import React from 'react';
import { ShieldCheck } from 'lucide-react';

export default function Logo({ light = false, compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-lg shadow-sm ${
          light ? 'bg-[#16A6A0] text-white' : 'bg-[#102B4E] text-white'
        }`}
      >
        <ShieldCheck className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <span
            className={`font-display text-lg font-bold tracking-tight ${
              light ? 'text-white' : 'text-[#102B4E]'
            }`}
          >
            Procure<span className="text-[#16A6A0]">Sprint</span>
          </span>
          <p className={`text-[10px] font-medium uppercase tracking-wider ${light ? 'text-slate-300' : 'text-slate-500'}`}>
            GovTech Innovation Portal
          </p>
        </div>
      )}
    </div>
  );
}
