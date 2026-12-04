import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, CreditCard } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { KpiAchievementChart } from '../../components/charts/DashboardCharts';
import api from '../../api/client';

export default function ExpertPilotReviewPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadPilot = () => {
    api
      .get(`/pilots/${id}`)
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPilot();
  }, [id]);

  const handleValidateKpi = async (kpiId, validation_status) => {
    const expert_remarks = window.prompt(
      `KPI Validation remarks (${validation_status}):`,
      validation_status === 'Verified' ? 'KPI target verified from submitted test logs.' : 'KPI result rejected.'
    );
    if (expert_remarks === null) return;

    await api.patch(`/kpi-decisions/kpis/${kpiId}/validate`, { validation_status, expert_remarks });
    setMessage(`KPI result marked as ${validation_status}.`);
    loadPilot();
  };

  return (
    <DashboardLayout title="Expert Pilot KPI & Evidence Inspection" subtitle="Validate KPI outcomes and inspect sequential pilot progress">
      <Link to="/expert/pilots" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#102B4E] hover:text-[#16A6A0]">
        <ArrowLeft className="h-4 w-4" /> Back to Assigned Pilots
      </Link>

      {loading || !data ? (
        <LoadingSpinner label="Loading pilot review..." />
      ) : (
        <div className="space-y-6">
          {message && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
              {message}
            </div>
          )}

          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <StatusBadge status={data.pilot.status} />
                <h2 className="mt-2 font-display text-xl font-bold text-[#102B4E]">{data.pilot.pilot_title}</h2>
                <p className="text-sm font-medium text-[#16A6A0]">
                  {data.pilot.startup_name} • {data.pilot.department_name}
                </p>
              </div>
              {data.scaleUpDecision && <StatusBadge status={data.scaleUpDecision.decision} />}
            </div>
            <p className="mt-3 text-sm text-slate-600"><strong>Scope:</strong> {data.pilot.scope}</p>
          </div>

          <div className="card p-6">
            <h3 className="font-display text-base font-bold text-[#102B4E]">Sequential Milestone & Evidence Log</h3>
            <p className="text-xs text-slate-500">Milestones are verified by Admin and authorized for payment by Government.</p>
            <div className="mt-4 space-y-4">
              {data.milestones.map((m) => {
                const mEvidence = data.evidence.filter((ev) => ev.milestone_id === m.id);
                return (
                  <div key={m.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-[#16A6A0]">Milestone {m.sequence_order}</span>
                        <h4 className="font-semibold text-[#102B4E]">{m.title}</h4>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={m.status} />
                        {m.payment_status && (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                            <CreditCard className="h-3.5 w-3.5" /> {m.payment_status}
                          </span>
                        )}
                      </div>
                    </div>

                    {mEvidence.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-400">No evidence submitted yet.</p>
                    ) : (
                      <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                        {mEvidence.map((ev) => (
                          <div key={ev.id} className="rounded-lg bg-[#F2F5F9] p-3 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#102B4E]">{ev.title}</span>
                              <StatusBadge status={ev.verification_status} />
                            </div>
                            <p className="mt-1 text-slate-700">{ev.summary}</p>
                            {ev.test_methodology && <p className="mt-0.5 text-slate-500">Method: {ev.test_methodology}</p>}
                            {ev.observations && <p className="mt-0.5 text-slate-500">Observations: {ev.observations}</p>}
                            {ev.artifact_url && (
                              <a href={ev.artifact_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 font-semibold text-[#16A6A0] hover:underline">
                                Artifact Link <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {ev.attachment_path && (
                              <a href={ev.attachment_path} target="_blank" rel="noreferrer" className="ml-3 mt-1 inline-flex items-center gap-1 font-semibold text-[#102B4E] hover:underline">
                                Uploaded File <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card p-6 lg:col-span-7">
              <h3 className="font-display text-base font-bold text-[#102B4E]">KPI Validation</h3>
              <div className="mt-4 space-y-3">
                {data.kpiResults.map((k) => (
                  <div key={k.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
                    <div className="text-xs sm:text-sm">
                      <p className="font-semibold text-[#102B4E]">{k.kpi_name}</p>
                      <p className="text-xs text-slate-500">
                        Target: {k.target_value} {k.metric_unit} • Achieved:{' '}
                        <strong className="text-[#16A6A0]">
                          {k.achieved_value ? `${k.achieved_value} ${k.metric_unit} (${k.achievement_percentage}%)` : 'Not submitted'}
                        </strong>
                      </p>
                      {k.evidence_notes && <p className="mt-1 text-xs text-slate-600">{k.evidence_notes}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={k.validation_status} />
                      {k.validation_status === 'Submitted' && (
                        <>
                          <button onClick={() => handleValidateKpi(k.id, 'Verified')} className="btn-teal py-1.5 px-2.5 text-xs">
                            Verify
                          </button>
                          <button onClick={() => handleValidateKpi(k.id, 'Rejected')} className="btn-outline py-1.5 px-2.5 text-xs text-rose-700 border-rose-200">
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card p-6 lg:col-span-5">
              <h3 className="font-display text-base font-bold text-[#102B4E]">KPI Achievement Chart</h3>
              <KpiAchievementChart kpiResults={data.kpiResults} />
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
