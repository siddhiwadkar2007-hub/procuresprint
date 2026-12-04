import React, { useEffect, useState } from 'react';
import { AlertTriangle, CreditCard, ClipboardCheck, FlaskConical } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../api/client';

function formatINR(val) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(val || 0)
  );
}

export default function AdminPilotsPage() {
  const [tab, setTab] = useState('pilots');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/monitoring')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="Platform & Pilot Monitoring"
      subtitle="Monitor ongoing and completed pilots, milestone progress, expert evaluations, delayed activities, and payment authorizations."
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          { id: 'pilots', label: `Pilots (${data?.pilots?.length || 0})`, icon: FlaskConical },
          {
            id: 'delayed',
            label: `Delayed / Pending (${data?.delayedOrPendingMilestones?.length || 0})`,
            icon: AlertTriangle,
          },
          {
            id: 'evaluations',
            label: `Expert Reports (${
              (data?.milestoneExpertReviews?.length || 0) + (data?.expertEvaluations?.length || 0)
            })`,
            icon: ClipboardCheck,
          },
          { id: 'payments', label: `Payment Records (${data?.paymentRecords?.length || 0})`, icon: CreditCard },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-[#102B4E] text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading || !data ? (
        <LoadingSpinner label="Loading platform monitoring data..." />
      ) : tab === 'pilots' ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F2F5F9] text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Pilot / Problem</th>
                  <th className="px-4 py-3">Startup</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Expert</th>
                  <th className="px-4 py-3">Milestone Progress</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.pilots.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#102B4E]">{p.pilot_title}</p>
                      <p className="text-xs text-slate-500">{p.challenge_title}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{p.startup_name}</td>
                    <td className="px-4 py-3.5 text-slate-600">{p.department_name}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{p.expert_name || 'Expert Panel'}</td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="font-bold text-[#16A6A0]">
                        {p.completed_milestones}/{p.total_milestones || p.total_milestones_planned || 0} completed
                      </span>
                      <p className="text-slate-500">Plan: {p.milestone_plan_status || 'Approved'}</p>
                      {p.delayed_milestones > 0 && (
                        <p className="font-semibold text-rose-600">{p.delayed_milestones} overdue</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={p.scale_up_decision || p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'delayed' ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F2F5F9] text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Milestone</th>
                  <th className="px-4 py-3">Pilot / Startup</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Delay Flag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.delayedOrPendingMilestones.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      No delayed or pending milestone actions right now.
                    </td>
                  </tr>
                ) : (
                  data.delayedOrPendingMilestones.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3.5 font-semibold text-[#102B4E]">
                        M{m.sequence_order}: {m.title}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {m.pilot_title} • <strong>{m.startup_name}</strong>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{String(m.due_date).slice(0, 10)}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={m.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {m.is_overdue ? (
                          <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 font-bold text-rose-700">
                            Overdue
                          </span>
                        ) : (
                          <span className="text-amber-700 font-semibold">Pending Action</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'evaluations' ? (
        <div className="space-y-4">
          {data.milestoneExpertReviews.map((r) => (
            <div key={`mr-${r.id}`} className="card p-5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#102B4E]">
                  Milestone #{r.sequence_order}: {r.title} ({r.pilot_title})
                </span>
                <StatusBadge status={r.status} />
              </div>
              <p className="mt-1 text-xs text-[#16A6A0]">
                Startup: {r.startup_name} • Reviewed by: {r.reviewer_name || 'Expert'}
              </p>
              <p className="mt-2 text-xs text-slate-700">
                <strong>Expert Remarks:</strong> {r.expert_remarks}
              </p>
            </div>
          ))}
          {data.expertEvaluations.map((ev) => (
            <div key={`ee-${ev.id}`} className="card p-5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#102B4E]">
                  {ev.proposal_title} — {ev.startup_name}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#16A6A0]">Score: {ev.overall_score}/10</span>
                  <StatusBadge status={ev.recommendation} />
                </div>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Expert: {ev.expert_name} ({ev.expertise_domain}) • Problem: {ev.challenge_title}
              </p>
              <p className="mt-2 text-xs text-slate-700">{ev.remarks}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F2F5F9] text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Milestone / Pilot</th>
                  <th className="px-4 py-3">Startup / Dept</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Authorized Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.paymentRecords.map((pay) => (
                  <tr key={pay.id}>
                    <td className="px-4 py-3.5 text-xs font-bold text-[#102B4E]">
                      <code>{pay.payment_reference}</code>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-semibold text-[#102B4E]">
                        M{pay.sequence_order}: {pay.milestone_title}
                      </p>
                      <p className="text-slate-500">{pay.pilot_title}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {pay.startup_name} • {pay.department_name}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#102B4E]">{formatINR(pay.amount)}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={pay.payment_status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {pay.authorized_at ? new Date(pay.authorized_at).toLocaleString() : 'Pending'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
