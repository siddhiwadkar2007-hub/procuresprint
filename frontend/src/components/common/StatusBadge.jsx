import React from 'react';

const STYLE_MAP = {
  // Challenge statuses
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  'Pending Approval': 'bg-amber-50 text-amber-800 border-amber-200',
  Open: 'bg-teal/10 text-[#11837E] border-[#16A6A0]/30',
  'Under Evaluation': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Startup Approved': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Published: 'bg-teal/10 text-[#11837E] border-[#16A6A0]/30',
  Closed: 'bg-amber-50 text-amber-800 border-amber-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  // Pilot configuration & plan approval statuses
  'Not Started': 'bg-slate-100 text-slate-700 border-slate-200',
  'Awaiting Expert Review': 'bg-amber-50 text-amber-800 border-amber-200',
  'Awaiting Expert Milestone Planning': 'bg-amber-50 text-amber-800 border-amber-200',
  'Awaiting Expert Milestone Plan': 'bg-amber-50 text-amber-800 border-amber-200',
  'Submitted for Government Approval': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Awaiting Government Plan Approval': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Changes Requested': 'bg-rose-50 text-rose-700 border-rose-200',
  'Approved - Ready to Start': 'bg-teal/10 text-[#11837E] border-[#16A6A0]/40',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  // Sequential Milestone statuses
  Locked: 'bg-slate-100 text-slate-500 border-slate-200',
  Active: 'bg-[#16A6A0]/15 text-[#11837E] border-[#16A6A0]/40',
  'Submitted for Expert Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Submitted for Admin Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Approved by Expert': 'bg-sky-50 text-sky-700 border-sky-200',
  'Approved by Admin': 'bg-sky-50 text-sky-700 border-sky-200',

  // Selection Invitation statuses
  Accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Invitation: Accepted': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Invitation: Pending': 'bg-amber-50 text-amber-800 border-amber-200',
  'Invitation: Rejected': 'bg-rose-50 text-rose-700 border-rose-200',
  'Pilot Active': 'bg-[#102B4E]/10 text-[#102B4E] border-[#102B4E]/20',

  // Payment statuses
  'Pending Authorization': 'bg-amber-50 text-amber-800 border-amber-200',
  'Payment Generated': 'bg-sky-50 text-sky-700 border-sky-200',
  'Payment Released': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Payment Failed': 'bg-rose-50 text-rose-700 border-rose-200',
  'No Payment Applicable': 'bg-slate-100 text-slate-700 border-slate-300',

  // Proposal & Pilot & Verification statuses
  Submitted: 'bg-sky-50 text-sky-700 border-sky-200',
  'Under Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Evaluated: 'bg-purple-50 text-purple-700 border-purple-200',
  Selected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Pending: 'bg-slate-100 text-slate-700 border-slate-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  'Under Validation': 'bg-amber-50 text-amber-800 border-amber-200',
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Halted: 'bg-rose-50 text-rose-700 border-rose-200',

  // User statuses
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  suspended: 'bg-slate-200 text-slate-700 border-slate-300',

  // Scale-up decisions
  'Approved for Scale-up': 'bg-emerald-50 text-emerald-800 border-emerald-300',
  'Requires Further Improvement': 'bg-amber-50 text-amber-800 border-amber-300',
  'Not Approved': 'bg-rose-50 text-rose-800 border-rose-300',

  // Expert recommendations
  'Strongly Recommend': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Recommend: 'bg-teal/10 text-[#11837E] border-[#16A6A0]/30',
  Conditional: 'bg-amber-50 text-amber-800 border-amber-200',
  'Do Not Recommend': 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function StatusBadge({ status, className = '' }) {
  const style = STYLE_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${style} ${className}`}
    >
      {status}
    </span>
  );
}
