import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-500">
      <Loader2 className="h-8 w-8 animate-spin text-[#16A6A0]" />
      <p className="mt-2.5 text-sm font-medium">{label}</p>
    </div>
  );
}
