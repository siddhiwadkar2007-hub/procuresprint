import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Plus,
  ExternalLink,
  Lock,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Clock,
  MessageSquareWarning,
  History,
  Edit3,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import GovPilotBuilderModal from './GovPilotBuilderModal';
import { KpiAchievementChart } from '../../components/charts/DashboardCharts';
import api from '../../api/client';

function formatINR(val) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(val || 0)
  );
}

export default function GovPilotDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Edit Manual Pilot & Milestones Modal
  const [editPlanOpen, setEditPlanOpen] = useState(false);

  // Milestone Plan review modals
  const [planActionModal, setPlanActionModal] = useState(null); // 'approve' | 'request_changes' | null
  const [planRemarks, setPlanRemarks] = useState('');
  const [reviewingPlan, setReviewingPlan] = useState(false);

  // Payment authorization confirmation dialog
  const [payModalMilestone, setPayModalMilestone] = useState(null);
  const [payStatusChoice, setPayStatusChoice] = useState('Payment Generated');
  const [payRemarks, setPayRemarks] = useState('');
  const [authorizingPay, setAuthorizingPay] = useState(false);

  // Scale-up decision form
  const [decision, setDecision] = useState('Approved for Scale-up');
  const [remarks, setRemarks] = useState('');
  const [savingDecision, setSavingDecision] = useState(false);

  // Add KPI form
  const [newKpi, setNewKpi] = useState({ kpi_name: '', metric_unit: '%', target_value: '' });

  const loadPilot = () => {
    api
      .get(`/pilots/${id}`)
      .then((res) => {
        setData(res.data);
        if (res.data.scaleUpDecision) {
          setDecision(res.data.scaleUpDecision.decision);
          setRemarks(res.data.scaleUpDecision.remarks);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPilot();
  }, [id]);

  const openPlanReviewModal = (mode) => {
    setPlanActionModal(mode);
    setPlanRemarks(
      mode === 'approve' ? 'Complete milestone plan, deliverables, and timelines approved. Pilot is ready to start.' : ''
    );
    setError('');
  };

  const handlePlanReviewSubmit = async (e) => {
    e.preventDefault();
    if (!planActionModal) return;
    setReviewingPlan(true);
    setError('');
    try {
      const res = await api.patch(`/pilots/${id}/milestone-plan/review`, {
        decision: planActionModal,
        remarks: planRemarks,
      });
      setMessage(res.data.message);
      setPlanActionModal(null);
      loadPilot();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record milestone plan review.');
    } finally {
      setReviewingPlan(false);
    }
  };

  const openPaymentConfirm = (m) => {
    setPayModalMilestone(m);
    const hasAmount = Number(m.payment_amount || 0) > 0;
    setPayStatusChoice(hasAmount ? 'Payment Generated' : 'No Payment Applicable');
    setPayRemarks(
      hasAmount
        ? `Authorized payment record for Milestone ${m.sequence_order} after Expert evaluation.`
        : `No payment applicable for Milestone ${m.sequence_order}; authorized progression after Expert evaluation.`
    );
    setError('');
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!payModalMilestone) return;
    setAuthorizingPay(true);
    setError('');
    try {
      const res = await api.post(`/pilots/milestones/${payModalMilestone.id}/payment`, {
        payment_status: payStatusChoice,
        no_payment_applicable: payStatusChoice === 'No Payment Applicable',
        remarks: payRemarks,
      });
      setMessage(res.data.message);
      setPayModalMilestone(null);
      loadPilot();
    } catch (err) {
      setError(err.response?.data?.message || 'Payment authorization failed.');
    } finally {
      setAuthorizingPay(false);
    }
  };

  const handleUpdatePaymentStatus = async (paymentId, nextStatus) => {
    await api.patch(`/pilots/payments/${paymentId}/status`, { payment_status: nextStatus });
    setMessage(`Payment status updated to "${nextStatus}".`);
    loadPilot();
  };

  const handleValidateKpi = async (kpiId, validation_status) => {
    const expert_remarks = window.prompt(
      `Validation remarks (${validation_status}):`,
      validation_status === 'Verified' ? 'KPI threshold verified.' : 'Measured output below required target.'
    );
    if (expert_remarks === null) return;

    await api.patch(`/kpi-decisions/kpis/${kpiId}/validate`, { validation_status, expert_remarks });
    setMessage(`KPI marked as ${validation_status}.`);
    loadPilot();
  };

  const handleAddKpi = async (e) => {
    e.preventDefault();
    if (!newKpi.kpi_name || !newKpi.target_value) return;
    await api.post(`/kpi-decisions/pilot/${id}/kpis`, newKpi);
    setNewKpi({ kpi_name: '', metric_unit: '%', target_value: '' });
    setMessage('New pilot KPI added.');
    loadPilot();
  };

  const handleRecordDecision = async (e) => {
    e.preventDefault();
    setSavingDecision(true);
    try {
      await api.post(`/kpi-decisions/pilot/${id}/decision`, { decision, remarks });
      setMessage(`Final scale-up decision "${decision}" recorded.`);
      loadPilot();
    } finally {
      setSavingDecision(false);
    }
  };

  const pendingAuthMilestones = (data?.milestones || []).filter((m) =>
    ['Approved by Expert', 'Approved by Admin'].includes(m.status)
  );
  const totalPlannedPayment = (data?.milestones || []).reduce((s, m) => s + Number(m.payment_amount || 0), 0);

  return (
    <DashboardLayout
      title="Pilot Plan Review, Milestones & Payment Authorization"
      subtitle="Review Expert milestone plans, monitor sequential startup progress, and record payment authorizations."
    >
      <Link
        to="/government/pilots"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#102B4E] hover:text-[#16A6A0]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Pilots
      </Link>

      {loading || !data ? (
        <LoadingSpinner label="Loading pilot workspace..." />
      ) : (
        <div className="space-y-6">
          {message && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
              {message}
            </div>
          )}

          {/* Plan Workflow Banners */}
          {data.pilot.status === 'Awaiting Expert Review' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 shrink-0 text-amber-600" />
                <span>
                  <strong>Awaiting Expert Review:</strong> Your pilot configuration and {data.milestones.length}{' '}
                  manually created milestone(s) have been submitted to{' '}
                  <strong>{data.pilot.expert_name || 'the assigned Expert'}</strong>. You can still edit or reorder milestones.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditPlanOpen(true)}
                className="btn-primary py-2 px-3.5 text-xs shrink-0"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit Pilot & Milestones
              </button>
            </div>
          )}

          {['Awaiting Expert Milestone Planning', 'Awaiting Expert Milestone Plan'].includes(data.pilot.status) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 shrink-0 text-amber-600" />
                <span>
                  <strong>Awaiting Expert Milestone Planning:</strong> Your pilot configuration ({data.pilot.duration_days} days,{' '}
                  {data.pilot.total_milestones_planned} milestones, {String(data.pilot.start_date).slice(0, 10)} → {String(data.pilot.end_date).slice(0, 10)}) has been saved and{' '}
                  <strong>{data.pilot.expert_name || 'the assigned Expert'}</strong> will define what work is completed in each milestone.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditPlanOpen(true)}
                className="btn-primary py-2 px-3.5 text-xs shrink-0"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit Configuration
              </button>
            </div>
          )}

          {data.pilot.status === 'Changes Requested' && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-900">
              <MessageSquareWarning className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <strong>Changes Requested — Sent Back to Expert:</strong>{' '}
                {data.pilot.plan_review_remarks || 'Revision requested by Government.'}
              </div>
            </div>
          )}

          {data.pilot.status === 'Awaiting Government Plan Approval' && (
            <div className="flex flex-col justify-between gap-4 rounded-xl border-2 border-[#16A6A0] bg-[#16A6A0]/5 px-5 py-4 lg:flex-row lg:items-center">
              <div className="text-sm text-[#102B4E]">
                <p className="font-bold">Expert Submitted Milestone Plan — Government Approval Required</p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Review all {data.milestones.length} technical milestones, work descriptions, deliverables, and deadlines below before approving or requesting revisions.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button onClick={() => openPlanReviewModal('approve')} className="btn-teal py-2 px-4 text-xs">
                  <CheckCircle2 className="h-4 w-4" />
                  Approve Milestone Plan
                </button>
                <button
                  onClick={() => openPlanReviewModal('request_changes')}
                  className="btn-outline border-rose-200 py-2 px-4 text-xs text-rose-700 hover:bg-rose-50"
                >
                  <MessageSquareWarning className="h-4 w-4" />
                  Request Changes
                </button>
              </div>
            </div>
          )}

          {pendingAuthMilestones.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-sm text-amber-900">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
                <span>
                  <strong>Authorization Pending:</strong> Milestone {pendingAuthMilestones[0].sequence_order} (
                  "{pendingAuthMilestones[0].title}") was approved by Expert. Record payment authorization or No Payment Applicable to unlock the next milestone.
                </span>
              </div>
              <button onClick={() => openPaymentConfirm(pendingAuthMilestones[0])} className="btn-primary py-2 px-3.5 text-xs">
                <CreditCard className="h-4 w-4" /> Generate Payment Record
              </button>
            </div>
          )}

          {/* Overview Card */}
          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={data.pilot.status} />
                  {data.pilot.milestone_plan_status && (
                    <StatusBadge status={`Plan: ${data.pilot.milestone_plan_status}`} />
                  )}
                  {data.scaleUpDecision && <StatusBadge status={data.scaleUpDecision.decision} />}
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-[#102B4E]">{data.pilot.pilot_title}</h2>
                <p className="text-sm font-medium text-[#16A6A0]">
                  Startup: {data.pilot.startup_name} • Challenge: {data.pilot.challenge_title}
                </p>
              </div>
              <div className="text-right text-xs text-slate-600 space-y-0.5">
                <p><strong>Duration:</strong> {data.pilot.pilot_duration_label || `${data.pilot.duration_days} days`}</p>
                <p><strong>Window:</strong> {String(data.pilot.start_date).slice(0, 10)} to {String(data.pilot.end_date).slice(0, 10)}</p>
                <p><strong>Planned Milestones:</strong> {data.pilot.total_milestones_planned || data.milestones.length}</p>
                <p><strong>Approved Budget:</strong> {formatINR(data.pilot.approved_budget || totalPlannedPayment)}</p>
                <p><strong>Assigned Expert:</strong> {data.pilot.expert_name || 'Unassigned'}</p>
              </div>
            </div>
            <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">Scope & Parameters</p>
                <p className="mt-1 text-slate-700">{data.pilot.scope}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">Overall Expected Outcome</p>
                <p className="mt-1 text-slate-700">{data.pilot.expected_outcomes}</p>
              </div>
            </div>
          </div>

          {/* Sequential Milestones & Payment Authorization */}
          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#102B4E]">
                  Pilot Milestones ({data.milestones.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Manually configured pilot milestones in order, with dates, tasks, deliverables, and evaluation criteria.
                </p>
              </div>
              {['Awaiting Expert Review', 'Awaiting Expert Milestone Planning', 'Awaiting Expert Milestone Plan', 'Changes Requested', 'Pending'].includes(data.pilot.status) && (
                <button
                  type="button"
                  onClick={() => setEditPlanOpen(true)}
                  className="btn-outline py-1.5 px-3 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit Pilot Configuration
                </button>
              )}
            </div>

            {data.milestones.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Government has configured <strong>{data.pilot.total_milestones_planned} milestone(s)</strong> for this pilot. The assigned Expert will define what work, deliverables, and evaluation criteria go into each milestone.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {data.milestones.map((m) => {
                  const mEvidence = data.evidence.filter((ev) => ev.milestone_id === m.id);
                  const isLocked = m.status === 'Locked' && data.pilot.milestone_plan_status === 'Approved';
                  const canAuthorizePayment = ['Approved by Expert', 'Approved by Admin'].includes(m.status);

                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-5 transition ${
                        isLocked
                          ? 'border-slate-200 bg-slate-50/80 opacity-85'
                          : canAuthorizePayment
                          ? 'border-[#16A6A0] bg-[#16A6A0]/5'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 lg:flex-row lg:items-start">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#102B4E] text-xs font-bold text-white">
                              {m.sequence_order}
                            </span>
                            <h4 className="font-display text-base font-bold text-[#102B4E]">{m.title}</h4>
                            <StatusBadge status={m.status} />
                            {isLocked && (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                                <Lock className="h-3.5 w-3.5" /> Locked until previous milestone is approved & authorized
                              </span>
                            )}
                          </div>
                          <p className="mt-2 text-sm text-slate-600">{m.description}</p>
                        </div>

                        <div className="flex shrink-0 flex-col items-start lg:items-end gap-1.5">
                          <span className="rounded-lg bg-[#102B4E]/5 px-3 py-1 text-xs font-bold text-[#102B4E]">
                            Allocated Amount: {formatINR(m.payment_amount)}
                          </span>
                          <span className="text-xs text-slate-500">
                            {m.start_date ? `${String(m.start_date).slice(0, 10)} → ` : 'Due: '}
                            {String(m.due_date || '').slice(0, 10)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                        {(m.tasks_activities || m.technical_requirements) && (
                          <div className="rounded-lg bg-[#F2F5F9] p-3">
                            <p className="font-bold uppercase text-slate-500">Tasks / Activities</p>
                            <p className="mt-1 text-slate-700">{m.tasks_activities || m.technical_requirements}</p>
                          </div>
                        )}
                        <div className="rounded-lg bg-[#F2F5F9] p-3">
                          <p className="font-bold uppercase text-slate-500">Expected Deliverables</p>
                          <p className="mt-1 text-slate-700">{m.expected_deliverables}</p>
                        </div>
                        <div className="rounded-lg bg-[#F2F5F9] p-3">
                          <p className="font-bold uppercase text-slate-500">Evaluation Criteria</p>
                          <p className="mt-1 text-slate-700">{m.evaluation_criteria || m.completion_requirements}</p>
                        </div>
                      </div>

                      {m.expert_instructions && (
                        <p className="mt-2.5 text-xs text-slate-600">
                          <strong>Additional Instructions:</strong> {m.expert_instructions}
                        </p>
                      )}

                      {/* Expert Review Details */}
                      {m.admin_remarks && (
                        <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs text-slate-700">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-bold text-[#102B4E]">
                              <ShieldCheck className="h-4 w-4 text-[#16A6A0]" />
                              Expert Evaluation ({m.admin_reviewer_name || 'Expert'})
                            </span>
                            {m.admin_reviewed_at && (
                              <span className="text-slate-500">{new Date(m.admin_reviewed_at).toLocaleString()}</span>
                            )}
                          </div>
                          <p className="mt-1">{m.admin_remarks}</p>
                        </div>
                      )}

                      {/* Submitted Evidence List */}
                      {mEvidence.length > 0 && (
                        <div className="mt-3 space-y-2">
                          <p className="text-xs font-bold uppercase text-slate-500">Startup Submissions ({mEvidence.length})</p>
                          {mEvidence.map((ev) => (
                            <div key={ev.id} className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-[#102B4E]">{ev.title}</span>
                                <StatusBadge status={ev.verification_status} />
                              </div>
                              <p className="mt-1 text-slate-700">{ev.summary}</p>
                              {ev.completion_remarks && (
                                <p className="mt-1 text-slate-600"><strong>Completion Remarks:</strong> {ev.completion_remarks}</p>
                              )}
                              <div className="mt-1.5 flex flex-wrap gap-3">
                                {ev.artifact_url && (
                                  <a href={ev.artifact_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#16A6A0] hover:underline">
                                    Evidence URL <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                                {ev.attachment_path && (
                                  <a href={ev.attachment_path} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#102B4E] hover:underline">
                                    Uploaded Attachment <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Payment Authorization Box */}
                      {(canAuthorizePayment || m.payment_id) && (
                        <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-[#F2F5F9] p-4 sm:flex-row sm:items-center">
                          <div className="text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-[#102B4E]">Authorization Record:</span>
                              <StatusBadge status={m.payment_status || 'Pending Authorization'} />
                              {m.payment_reference && (
                                <code className="rounded bg-white px-2 py-0.5 font-semibold text-[#102B4E] border border-slate-200">
                                  {m.payment_reference}
                                </code>
                              )}
                            </div>
                            <p className="mt-1 text-slate-600">
                              Amount: <strong>{formatINR(m.paid_amount ?? m.payment_amount)}</strong>
                              {m.authorized_at && ` • Recorded on ${new Date(m.authorized_at).toLocaleString()}`}
                            </p>
                            {m.payment_remarks && <p className="mt-0.5 text-slate-500">{m.payment_remarks}</p>}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {canAuthorizePayment && (
                              <button onClick={() => openPaymentConfirm(m)} className="btn-teal py-2 px-4 text-xs">
                                <CreditCard className="h-4 w-4" />
                                Generate Payment Record
                              </button>
                            )}
                            {m.payment_status === 'Payment Generated' && (
                              <button
                                onClick={() => handleUpdatePaymentStatus(m.payment_id, 'Payment Released')}
                                className="btn-primary py-1.5 px-3 text-xs"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Mark Payment Released
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Plan Revision & Approval History */}
          {data.planRevisions?.length > 0 && (
            <div className="card p-6">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#16A6A0]" />
                <h3 className="font-display text-base font-bold text-[#102B4E]">
                  Milestone Plan Revisions & Approval History
                </h3>
              </div>
              <div className="mt-4 space-y-2.5">
                {data.planRevisions.map((rev) => (
                  <div key={rev.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-slate-100 bg-[#F2F5F9] px-4 py-2.5 text-xs">
                    <div>
                      <span className="font-bold text-[#102B4E]">{rev.action_type}</span>{' '}
                      <span className="text-slate-500">by {rev.actor_name} ({rev.actor_role})</span>
                      {rev.remarks && <p className="mt-0.5 text-slate-700">{rev.remarks}</p>}
                    </div>
                    <span className="text-slate-400">{new Date(rev.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* KPI Performance & Chart */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card p-6 lg:col-span-7">
              <h3 className="font-display text-base font-bold text-[#102B4E]">KPI Results & Validation</h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-3">KPI</th>
                      <th className="py-2 pr-3">Target</th>
                      <th className="py-2 pr-3">Achieved</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.kpiResults.map((k) => (
                      <tr key={k.id}>
                        <td className="py-3 pr-3 font-semibold text-[#102B4E]">
                          {k.kpi_name}
                          {k.evidence_notes && <p className="text-[11px] font-normal text-slate-500">{k.evidence_notes}</p>}
                        </td>
                        <td className="py-3 pr-3">{k.target_value} {k.metric_unit}</td>
                        <td className="py-3 pr-3 font-semibold text-[#16A6A0]">
                          {k.achieved_value ? `${k.achieved_value} ${k.metric_unit} (${k.achievement_percentage}%)` : '—'}
                        </td>
                        <td className="py-3 pr-3"><StatusBadge status={k.validation_status} /></td>
                        <td className="py-3">
                          {k.validation_status === 'Submitted' && (
                            <div className="flex gap-1.5">
                              <button onClick={() => handleValidateKpi(k.id, 'Verified')} className="rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white">
                                Verify
                              </button>
                              <button onClick={() => handleValidateKpi(k.id, 'Rejected')} className="rounded bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white">
                                Reject
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form onSubmit={handleAddKpi} className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <input
                  type="text"
                  placeholder="Add KPI name..."
                  value={newKpi.kpi_name}
                  onChange={(e) => setNewKpi({ ...newKpi, kpi_name: e.target.value })}
                  className="input-field py-1.5 text-xs flex-1 min-w-[160px]"
                />
                <input
                  type="text"
                  placeholder="Unit"
                  value={newKpi.metric_unit}
                  onChange={(e) => setNewKpi({ ...newKpi, metric_unit: e.target.value })}
                  className="input-field py-1.5 text-xs w-20"
                />
                <input
                  type="text"
                  placeholder="Target"
                  value={newKpi.target_value}
                  onChange={(e) => setNewKpi({ ...newKpi, target_value: e.target.value })}
                  className="input-field py-1.5 text-xs w-24"
                />
                <button type="submit" className="btn-outline py-1.5 px-3 text-xs">
                  <Plus className="h-3.5 w-3.5" /> Add KPI
                </button>
              </form>
            </div>

            <div className="card p-6 lg:col-span-5">
              <h3 className="font-display text-base font-bold text-[#102B4E]">Target vs Achieved (%)</h3>
              <p className="mb-3 text-xs text-slate-500">100% represents meeting the defined target</p>
              <KpiAchievementChart kpiResults={data.kpiResults} />
            </div>
          </div>

          {/* Final Scale-up Decision */}
          <div className="card p-6">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#16A6A0]" />
              <h3 className="font-display text-lg font-bold text-[#102B4E]">Final Scale-Up Decision</h3>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Note: Successful pilot validation supports departmental decision-making and does not automatically
              guarantee a government procurement contract or financial sanction.
            </p>

            <form onSubmit={handleRecordDecision} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                {['Approved for Scale-up', 'Requires Further Improvement', 'Not Approved'].map((opt) => (
                  <label
                    key={opt}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3.5 text-sm font-semibold transition ${
                      decision === opt
                        ? 'border-[#16A6A0] bg-[#16A6A0]/10 text-[#102B4E]'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="decision"
                      checked={decision === opt}
                      onChange={() => setDecision(opt)}
                      className="accent-[#16A6A0]"
                    />
                    {opt}
                  </label>
                ))}
              </div>
              <div>
                <label className="label-text">Decision Remarks *</label>
                <textarea
                  required
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="input-field"
                  placeholder="Explain how KPI validation and milestone evidence informed this scale-up decision..."
                />
              </div>
              <button type="submit" disabled={savingDecision} className="btn-primary">
                {savingDecision ? 'Recording...' : data.scaleUpDecision ? 'Update Scale-up Decision' : 'Record Final Scale-up Decision'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Plan Approval / Request Changes Modal */}
      <Modal
        isOpen={Boolean(planActionModal)}
        onClose={() => setPlanActionModal(null)}
        title={
          planActionModal === 'approve'
            ? 'Approve Complete Milestone Plan'
            : 'Request Changes on Milestone Plan'
        }
        subtitle={data?.pilot?.pilot_title}
        size="md"
      >
        <form onSubmit={handlePlanReviewSubmit} className="space-y-4">
          <div className="rounded-lg bg-[#F2F5F9] p-3 text-xs text-slate-700">
            {planActionModal === 'approve' ? (
              <p>
                Approving sets the pilot status to <strong>"Approved - Ready to Start"</strong>, unlocks Milestone 1 for{' '}
                <strong>{data?.pilot?.startup_name}</strong>, and notifies Startup, Expert, and Admin.
              </p>
            ) : (
              <p>
                Requesting changes returns the plan to <strong>{data?.pilot?.expert_name || 'the assigned Expert'}</strong>{' '}
                with your remarks for revision.
              </p>
            )}
          </div>
          <div>
            <label className="label-text">
              {planActionModal === 'approve' ? 'Approval Remarks (Optional)' : 'Requested Changes / Remarks *'}
            </label>
            <textarea
              required={planActionModal === 'request_changes'}
              rows={3}
              value={planRemarks}
              onChange={(e) => setPlanRemarks(e.target.value)}
              className="input-field"
              placeholder={
                planActionModal === 'request_changes'
                  ? 'Describe modifications required to deliverables, deadlines, or technical requirements...'
                  : 'Optional approval remarks...'
              }
            />
          </div>
          {error && <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPlanActionModal(null)} className="btn-outline">
              Cancel
            </button>
            <button
              type="submit"
              disabled={reviewingPlan}
              className={planActionModal === 'approve' ? 'btn-teal' : 'btn-primary'}
            >
              {reviewingPlan
                ? 'Saving...'
                : planActionModal === 'approve'
                ? 'Confirm Approval & Unlock Milestone 1'
                : 'Send Revision Request to Expert'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Payment Authorization Confirmation Dialog */}
      <Modal
        isOpen={Boolean(payModalMilestone)}
        onClose={() => setPayModalMilestone(null)}
        title="Record Milestone Payment Authorization"
        subtitle={`Milestone ${payModalMilestone?.sequence_order}: ${payModalMilestone?.title}`}
        size="md"
      >
        <form onSubmit={handleConfirmPayment} className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-[#F2F5F9] p-4 text-xs space-y-1.5">
            <p><strong>Startup:</strong> {data?.pilot?.startup_name}</p>
            <p><strong>Allocated Milestone Amount:</strong> {formatINR(payModalMilestone?.payment_amount)}</p>
            <p><strong>Expert Evaluation Remarks:</strong> {payModalMilestone?.admin_remarks}</p>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <strong>Prototype Authorization Notice:</strong> This records payment authorization or No Payment Applicable
            inside ProcureSprint only. No live payment gateway or external money transfer is connected.
          </div>

          <div>
            <label className="label-text">Authorization Action</label>
            <select
              value={payStatusChoice}
              onChange={(e) => setPayStatusChoice(e.target.value)}
              className="input-field"
            >
              <option value="Payment Generated">Payment Generated (Marks Completed & Unlocks Next Milestone)</option>
              <option value="Payment Released">Payment Released (Marks Completed & Unlocks Next Milestone)</option>
              <option value="No Payment Applicable">No Payment Applicable (Authorize Progression & Unlock Next Milestone)</option>
              <option value="Payment Failed">Payment Failed (Keeps Next Milestone Locked)</option>
            </select>
          </div>

          <div>
            <label className="label-text">Authorization Remarks</label>
            <textarea
              rows={2}
              value={payRemarks}
              onChange={(e) => setPayRemarks(e.target.value)}
              className="input-field"
            />
          </div>

          {error && <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPayModalMilestone(null)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={authorizingPay} className="btn-teal">
              <CreditCard className="h-4 w-4" />
              {authorizingPay ? 'Recording...' : 'Confirm & Record Authorization'}
            </button>
          </div>
        </form>
      </Modal>

      <GovPilotBuilderModal
        isOpen={editPlanOpen}
        onClose={() => setEditPlanOpen(false)}
        initialPilot={data?.pilot}
        initialMilestones={data?.milestones || []}
        onSaved={(resData) => {
          setMessage(resData.message || 'Pilot and milestones updated.');
          loadPilot();
        }}
      />
    </DashboardLayout>
  );
}
