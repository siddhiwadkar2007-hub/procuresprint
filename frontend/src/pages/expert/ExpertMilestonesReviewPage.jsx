import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  ExternalLink,
  CreditCard,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  Lock,
  Building2,
  Rocket,
  ListChecks,
  ClipboardList,
  Calendar,
  AlertTriangle,
  History,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import api from '../../api/client';

function formatINR(val) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(val || 0)
  );
}

function addDaysStr(dateStr, days) {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + Math.max(0, Math.round(days)));
  return dt.toISOString().slice(0, 10);
}

function buildInitialPlanRows(pilot, existingMilestones = []) {
  const count = Math.max(1, Number(pilot.total_milestones_planned || existingMilestones.length || 4));
  const pStart = String(pilot.start_date).slice(0, 10);
  const pEnd = String(pilot.end_date).slice(0, 10);
  const totalDays = Math.max(1, Number(pilot.duration_days || 60));

  if (existingMilestones.length === count) {
    return existingMilestones.map((m) => ({
      title: m.title || '',
      description: m.description || '',
      technical_requirements: m.technical_requirements || '',
      expected_deliverables: m.expected_deliverables || '',
      start_date: m.start_date ? String(m.start_date).slice(0, 10) : pStart,
      due_date: m.due_date ? String(m.due_date).slice(0, 10) : pEnd,
      evaluation_criteria: m.evaluation_criteria || m.completion_requirements || '',
      expert_instructions: m.expert_instructions || '',
      payment_amount: String(Number(m.payment_amount || 0)),
    }));
  }

  return Array.from({ length: count }, (_, idx) => {
    const startOffset = Math.floor((idx * totalDays) / count);
    const endOffset = idx === count - 1 ? totalDays : Math.floor(((idx + 1) * totalDays) / count);
    const mStart = addDaysStr(pStart, startOffset);
    let mDue = addDaysStr(pStart, endOffset);
    if (mDue > pEnd) mDue = pEnd;
    if (mDue < mStart) mDue = mStart;
    return {
      title: '',
      description: '',
      technical_requirements: '',
      expected_deliverables: '',
      start_date: mStart,
      due_date: mDue,
      evaluation_criteria: '',
      expert_instructions: '',
      payment_amount: '0',
    };
  });
}

export default function ExpertMilestonesReviewPage({ defaultTab = 'evaluation' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || defaultTab;

  const [activeTab, setActiveTab] = useState(initialTab);
  const [pilots, setPilots] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  const [selectedPilotId, setSelectedPilotId] = useState(searchParams.get('pilotId') || '');
  const [pilotDetail, setPilotDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Milestone planning state
  const [planRows, setPlanRows] = useState([]);
  const [planNotes, setPlanNotes] = useState('');
  const [submittingPlan, setSubmittingPlan] = useState(false);

  // Milestone evaluation review modal state
  const [reviewModal, setReviewModal] = useState(null);
  const [expertRemarks, setExpertRemarks] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadPilots = () => {
    setLoadingList(true);
    api
      .get('/pilots')
      .then((res) => setPilots(res.data.pilots || []))
      .finally(() => setLoadingList(false));
  };

  const loadPilotDetail = (pilotId) => {
    if (!pilotId) return;
    setLoadingDetail(true);
    api
      .get(`/pilots/${pilotId}`)
      .then((res) => {
        setPilotDetail(res.data);
        setPlanRows(buildInitialPlanRows(res.data.pilot, res.data.milestones || []));
      })
      .finally(() => setLoadingDetail(false));
  };

  useEffect(() => {
    loadPilots();
  }, []);

  useEffect(() => {
    const paramTab = searchParams.get('tab') || defaultTab;
    const paramId = searchParams.get('pilotId') || '';
    setActiveTab(paramTab);
    setSelectedPilotId(paramId);
    if (paramId) {
      loadPilotDetail(paramId);
    } else {
      setPilotDetail(null);
    }
  }, [searchParams, defaultTab]);

  const switchTab = (nextTab) => {
    setMessage('');
    setError('');
    setSearchParams({ tab: nextTab });
  };

  const openPilot = (pilotId, tabOverride) => {
    setMessage('');
    setError('');
    setSearchParams({ tab: tabOverride || activeTab, pilotId: String(pilotId) });
  };

  const backToList = () => {
    setMessage('');
    setError('');
    setSearchParams({ tab: activeTab });
    loadPilots();
  };

  const updatePlanRow = (idx, field, value) => {
    setPlanRows((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));
  };

  const handleSaveMilestonePlan = async (e) => {
    e.preventDefault();
    if (!pilotDetail?.pilot) return;
    setError('');
    setSubmittingPlan(true);
    try {
      const res = await api.post(`/pilots/${pilotDetail.pilot.id}/milestone-plan`, {
        milestones: planRows,
        plan_notes: planNotes,
      });
      setMessage(res.data.message);
      loadPilotDetail(pilotDetail.pilot.id);
      loadPilots();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit milestone plan.');
    } finally {
      setSubmittingPlan(false);
    }
  };

  const openReview = (milestone, decision) => {
    setReviewModal({ milestone, decision });
    setError('');
    setExpertRemarks(
      decision === 'approve'
        ? 'Deliverables, technical criteria, and submitted evidence verified. Approved by Expert.'
        : ''
    );
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    setSubmittingReview(true);
    setError('');
    try {
      const res = await api.patch(`/pilots/milestones/${reviewModal.milestone.id}/expert-review`, {
        decision: reviewModal.decision,
        admin_remarks: expertRemarks,
      });
      setMessage(res.data.message);
      setReviewModal(null);
      loadPilotDetail(selectedPilotId);
      loadPilots();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record evaluation.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const planningPilots = pilots.filter((p) =>
    [
      'Awaiting Expert Milestone Planning',
      'Awaiting Expert Milestone Plan',
      'Changes Requested',
      'Awaiting Government Plan Approval',
    ].includes(p.status)
  );
  const evaluationPilots = pilots.filter(
    (p) =>
      p.milestone_plan_status === 'Approved' ||
      ['Approved - Ready to Start', 'In Progress', 'Under Validation', 'Completed'].includes(p.status)
  );

  const plannedTotalBudget = planRows.reduce((s, r) => s + Number(r.payment_amount || 0), 0);
  const approvedBudget = Number(pilotDetail?.pilot?.approved_budget || 0);
  const canEditPlan =
    pilotDetail?.pilot &&
    ['Awaiting Expert Milestone Planning', 'Awaiting Expert Milestone Plan', 'Changes Requested'].includes(
      pilotDetail.pilot.status
    );

  return (
    <DashboardLayout
      title={activeTab === 'planning' ? 'Milestone Planning' : 'Pilot Milestones — Evaluation'}
      subtitle={
        activeTab === 'planning'
          ? 'Create technical milestones, deliverables, evaluation criteria, and deadlines strictly within Government duration, count, and budget limits.'
          : 'Select an active pilot problem to evaluate startup submissions, compare against deliverables, and approve or request corrections.'
      }
    >
      {/* Section Tabs: Milestone Planning | Milestone Evaluation */}
      <div className="mb-5 flex flex-wrap gap-2">
        <button
          onClick={() => switchTab('planning')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'planning'
              ? 'bg-[#102B4E] text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Milestone Planning ({planningPilots.length})
        </button>
        <button
          onClick={() => switchTab('evaluation')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'evaluation'
              ? 'bg-[#102B4E] text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ListChecks className="h-4 w-4" />
          Milestone Evaluation ({evaluationPilots.length})
        </button>
      </div>

      {message && (
        <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {message}
        </div>
      )}

      {!selectedPilotId ? (
        loadingList ? (
          <LoadingSpinner label="Loading pilot records..." />
        ) : activeTab === 'planning' ? (
          planningPilots.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No Pilots Awaiting Milestone Planning"
              description="When a Government department configures pilot duration, milestone count, expected outcome, and budget, it will appear here for technical milestone planning."
            />
          ) : (
            <div className="space-y-4">
              {planningPilots.map((p) => (
                <button
                  key={p.id}
                  onClick={() => openPilot(p.id, 'planning')}
                  className="card w-full p-6 text-left transition hover:border-[#16A6A0] hover:shadow-elevated"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <StatusBadge status={p.status} />
                        <span className="rounded-full bg-[#102B4E]/10 px-3 py-0.5 text-xs font-bold text-[#102B4E]">
                          {p.total_milestones_planned} Milestones Required
                        </span>
                        <span className="rounded-full bg-[#16A6A0]/15 px-3 py-0.5 text-xs font-bold text-[#11837E]">
                          {p.pilot_duration_label || `${p.duration_days} days`}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#102B4E]">{p.challenge_title}</h3>
                      <p className="text-xs font-medium text-slate-600">
                        Pilot: {p.pilot_title} • {String(p.start_date).slice(0, 10)} → {String(p.end_date).slice(0, 10)}
                      </p>
                      <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#16A6A0]">
                          <Building2 className="h-3.5 w-3.5" /> {p.department_name}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#102B4E]">
                          <Rocket className="h-3.5 w-3.5 text-[#16A6A0]" /> {p.startup_name}
                        </span>
                        <span><strong>Budget Cap:</strong> {formatINR(p.approved_budget)}</span>
                      </div>
                    </div>
                    <span className="btn-teal shrink-0 py-2 px-4 text-xs">
                      {p.status === 'Awaiting Government Plan Approval' ? 'View Submitted Plan' : 'Plan Milestones'}{' '}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )
        ) : evaluationPilots.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No Pilots Under Active Testing Yet"
            description={
              planningPilots.length > 0
                ? 'You have pilot(s) waiting in Milestone Planning. Submit the milestone plan and wait for Government approval to start testing & evaluation.'
                : 'Once Government approves your milestone plan and the startup starts a milestone, active testing & proof submissions will appear here.'
            }
            action={
              planningPilots.length > 0 ? (
                <button type="button" onClick={() => switchTab('planning')} className="btn-teal">
                  <ClipboardList className="h-4 w-4" />
                  Open Milestone Planning ({planningPilots.length})
                </button>
              ) : null
            }
          />
        ) : (
          <div className="space-y-4">
            {evaluationPilots.map((p) => (
              <button
                key={p.id}
                onClick={() => openPilot(p.id, 'evaluation')}
                className="card w-full p-6 text-left transition hover:border-[#16A6A0] hover:shadow-elevated"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StatusBadge status={p.status} />
                      {p.pending_admin_milestones > 0 ? (
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-0.5 text-xs font-bold text-indigo-700">
                          {p.pending_admin_milestones} Proof Uploaded — Evaluate Now
                        </span>
                      ) : (
                        <span className="rounded-full border border-teal/30 bg-[#16A6A0]/10 px-3 py-0.5 text-xs font-semibold text-[#11837E]">
                          Testing Ongoing
                        </span>
                      )}
                      {p.pending_payment_milestones > 0 && <StatusBadge status="Pending Authorization" />}
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#102B4E]">{p.challenge_title}</h3>
                    <p className="text-xs font-medium text-slate-600">
                      Pilot: {p.pilot_title} • {String(p.start_date).slice(0, 10)} → {String(p.end_date).slice(0, 10)}
                    </p>

                    <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#16A6A0]">
                        <Building2 className="h-3.5 w-3.5" /> {p.department_name}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#102B4E]">
                        <Rocket className="h-3.5 w-3.5 text-[#16A6A0]" /> {p.startup_name}
                      </span>
                      <span>
                        <strong>Progress:</strong> {p.completed_milestones} / {p.total_milestones} Milestones Completed
                      </span>
                    </div>
                  </div>

                  <span className="btn-primary shrink-0 py-2 px-4 text-xs">
                    Evaluate Milestones <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        )
      ) : loadingDetail || !pilotDetail ? (
        <LoadingSpinner label="Loading pilot workspace..." />
      ) : activeTab === 'planning' ? (
        /* ==================== EXPERT MILESTONE PLANNING WORKSPACE ==================== */
        <div className="space-y-6">
          <button
            onClick={backToList}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#102B4E] hover:text-[#16A6A0]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Milestone Planning Queue
          </button>

          {pilotDetail.pilot.status === 'Changes Requested' && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <strong>Government Requested Plan Changes:</strong>{' '}
                {pilotDetail.pilot.plan_review_remarks}
              </div>
            </div>
          )}

          {/* Context Grid: Government Problem Details + Startup Profile + Government Limits */}
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="card p-5 space-y-2 text-xs">
              <p className="font-bold uppercase text-[#16A6A0]">Government Problem Details</p>
              <h3 className="font-display text-base font-bold text-[#102B4E]">{pilotDetail.pilot.challenge_title}</h3>
              <p className="text-slate-600">{pilotDetail.pilot.challenge_description}</p>
              <p><strong>Department:</strong> {pilotDetail.pilot.department_name}</p>
              <p><strong>Required Technologies:</strong> {pilotDetail.pilot.required_technologies}</p>
            </div>

            <div className="card p-5 space-y-2 text-xs">
              <p className="font-bold uppercase text-[#16A6A0]">Selected Startup Profile</p>
              <h3 className="font-display text-base font-bold text-[#102B4E]">{pilotDetail.pilot.startup_name}</h3>
              <p className="text-slate-600">{pilotDetail.pilot.startup_description}</p>
              <p><strong>Founder:</strong> {pilotDetail.pilot.founder_name} • {pilotDetail.pilot.city_state}</p>
              <p><strong>Technologies:</strong> {pilotDetail.pilot.startup_technologies}</p>
              <p><strong>Skills:</strong> {pilotDetail.pilot.skills_capabilities}</p>
            </div>

            <div className="card border-[#102B4E]/20 bg-[#102B4E]/[0.03] p-5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-bold uppercase text-[#102B4E]">Government Pilot Limits (Fixed)</p>
                <StatusBadge status={pilotDetail.pilot.status} />
              </div>
              <p><strong>Total Pilot Duration:</strong> {pilotDetail.pilot.pilot_duration_label || `${pilotDetail.pilot.duration_days} days`}</p>
              <p className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[#16A6A0]" />
                {String(pilotDetail.pilot.start_date).slice(0, 10)} → {String(pilotDetail.pilot.end_date).slice(0, 10)}
              </p>
              <p><strong>Total Milestones (Locked):</strong> {pilotDetail.pilot.total_milestones_planned} milestones</p>
              <p><strong>Approved Budget Cap:</strong> {formatINR(approvedBudget)}</p>
              <div className="pt-1">
                <strong>Overall Expected Outcome:</strong>
                <p className="mt-0.5 text-slate-600">{pilotDetail.pilot.expected_outcomes}</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveMilestonePlan} className="card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#102B4E]">
                  Technical Milestone Plan ({planRows.length} Milestones Required)
                </h3>
                <p className="text-xs text-slate-500">
                  Dates must stay within {String(pilotDetail.pilot.start_date).slice(0, 10)} to{' '}
                  {String(pilotDetail.pilot.end_date).slice(0, 10)}. Planned payments cannot exceed {formatINR(approvedBudget)}.
                </p>
              </div>
              <div className={`rounded-lg px-3.5 py-2 text-xs font-bold ${
                plannedTotalBudget > approvedBudget
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-[#F2F5F9] text-[#102B4E]'
              }`}>
                Planned Budget: {formatINR(plannedTotalBudget)} / {formatINR(approvedBudget)}
              </div>
            </div>

            <div className="space-y-5">
              {planRows.map((m, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-[#F2F5F9]/50 p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#102B4E] text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <h4 className="font-display text-sm font-bold text-[#102B4E]">
                      Milestone #{idx + 1} Specification
                    </h4>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="sm:col-span-2">
                      <label className="label-text">1. Milestone Title *</label>
                      <input
                        required
                        disabled={!canEditPlan}
                        type="text"
                        value={m.title}
                        onChange={(e) => updatePlanRow(idx, 'title', e.target.value)}
                        className="input-field py-1.5 text-xs"
                        placeholder="e.g., Baseline Deployment & Telemetry Sync"
                      />
                    </div>
                    <div>
                      <label className="label-text">5. Start Date *</label>
                      <input
                        required
                        disabled={!canEditPlan}
                        type="date"
                        min={String(pilotDetail.pilot.start_date).slice(0, 10)}
                        max={String(pilotDetail.pilot.end_date).slice(0, 10)}
                        value={m.start_date}
                        onChange={(e) => updatePlanRow(idx, 'start_date', e.target.value)}
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="label-text">6. Completion Deadline *</label>
                      <input
                        required
                        disabled={!canEditPlan}
                        type="date"
                        min={String(pilotDetail.pilot.start_date).slice(0, 10)}
                        max={String(pilotDetail.pilot.end_date).slice(0, 10)}
                        value={m.due_date}
                        onChange={(e) => updatePlanRow(idx, 'due_date', e.target.value)}
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label-text">2. Work Description *</label>
                      <textarea
                        required
                        disabled={!canEditPlan}
                        rows={2}
                        value={m.description}
                        onChange={(e) => updatePlanRow(idx, 'description', e.target.value)}
                        className="input-field py-1.5 text-xs"
                        placeholder="What work must the startup complete in this milestone?"
                      />
                    </div>
                    <div>
                      <label className="label-text">3. Technical Requirements *</label>
                      <textarea
                        required
                        disabled={!canEditPlan}
                        rows={2}
                        value={m.technical_requirements}
                        onChange={(e) => updatePlanRow(idx, 'technical_requirements', e.target.value)}
                        className="input-field py-1.5 text-xs"
                        placeholder="Hardware, protocols, SLAs, security, or integration specs..."
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label-text">4. Expected Deliverables *</label>
                      <textarea
                        required
                        disabled={!canEditPlan}
                        rows={2}
                        value={m.expected_deliverables}
                        onChange={(e) => updatePlanRow(idx, 'expected_deliverables', e.target.value)}
                        className="input-field py-1.5 text-xs"
                        placeholder="Specific reports, logs, deployments, or datasets to submit..."
                      />
                    </div>
                    <div>
                      <label className="label-text">7. Testing & Evaluation Criteria *</label>
                      <textarea
                        required
                        disabled={!canEditPlan}
                        rows={2}
                        value={m.evaluation_criteria}
                        onChange={(e) => updatePlanRow(idx, 'evaluation_criteria', e.target.value)}
                        className="input-field py-1.5 text-xs"
                        placeholder="Objective metrics and pass/fail checks used during review..."
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="label-text">8. Remarks or Instructions (Optional)</label>
                      <input
                        disabled={!canEditPlan}
                        type="text"
                        value={m.expert_instructions}
                        onChange={(e) => updatePlanRow(idx, 'expert_instructions', e.target.value)}
                        className="input-field py-1.5 text-xs"
                        placeholder="Optional safety or field execution guidance..."
                      />
                    </div>
                    <div>
                      <label className="label-text">Milestone Payment Allocation (INR)</label>
                      <input
                        disabled={!canEditPlan || approvedBudget <= 0}
                        type="number"
                        min={0}
                        max={approvedBudget}
                        step="0.01"
                        value={m.payment_amount}
                        onChange={(e) => updatePlanRow(idx, 'payment_amount', e.target.value)}
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {canEditPlan && (
              <div>
                <label className="label-text">Plan Submission Summary Note (Optional)</label>
                <input
                  type="text"
                  value={planNotes}
                  onChange={(e) => setPlanNotes(e.target.value)}
                  className="input-field"
                  placeholder="Summary of technical milestone design or revisions addressed..."
                />
              </div>
            )}

            {error && <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}

            {canEditPlan ? (
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={backToList} className="btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={submittingPlan} className="btn-teal">
                  {submittingPlan ? 'Submitting Plan...' : 'Submit Complete Milestone Plan to Government'}
                </button>
              </div>
            ) : (
              <div className="rounded-lg bg-indigo-50 p-3 text-xs font-medium text-indigo-800">
                This plan has been submitted and is currently awaiting Government review and approval.
              </div>
            )}
          </form>

          {pilotDetail.planRevisions?.length > 0 && (
            <div className="card p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#102B4E]">
                <History className="h-4 w-4 text-[#16A6A0]" />
                Revision History
              </div>
              <div className="mt-3 space-y-2">
                {pilotDetail.planRevisions.map((rev) => (
                  <div key={rev.id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-[#F2F5F9] px-3.5 py-2 text-xs">
                    <span><strong>{rev.action_type}</strong> ({rev.actor_name}): {rev.remarks}</span>
                    <span className="text-slate-400">{new Date(rev.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ==================== EXPERT MILESTONE EVALUATION WORKSPACE ==================== */
        <div className="space-y-6">
          <button
            onClick={backToList}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#102B4E] hover:text-[#16A6A0]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Pilot Evaluation Queue
          </button>

          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <StatusBadge status={pilotDetail.pilot.status} />
                <h2 className="mt-2 font-display text-xl font-bold text-[#102B4E]">
                  {pilotDetail.pilot.challenge_title}
                </h2>
                <p className="text-sm font-semibold text-[#16A6A0]">
                  Startup: {pilotDetail.pilot.startup_name} • Dept: {pilotDetail.pilot.department_name}
                </p>
              </div>
              <div className="text-right text-xs text-slate-500">
                <p><strong>Pilot:</strong> {pilotDetail.pilot.pilot_title}</p>
                <p>
                  {String(pilotDetail.pilot.start_date).slice(0, 10)} → {String(pilotDetail.pilot.end_date).slice(0, 10)}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {pilotDetail.milestones.map((m) => {
              const mEvidence = pilotDetail.evidence.filter((ev) => ev.milestone_id === m.id);
              const isLocked = m.status === 'Locked';
              const isAwaitingReview = ['Submitted for Expert Review', 'Submitted for Admin Review'].includes(m.status);

              return (
                <div
                  key={m.id}
                  className={`card p-6 ${
                    isLocked
                      ? 'bg-slate-100/80 opacity-75'
                      : isAwaitingReview
                      ? 'border-2 border-[#16A6A0]'
                      : ''
                  }`}
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-start">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#102B4E] text-xs font-bold text-white">
                          {m.sequence_order}
                        </span>
                        <h3 className="font-display text-base font-bold text-[#102B4E]">
                          Milestone {m.sequence_order}: {m.title}
                        </h3>
                        <StatusBadge status={m.status} />
                        {m.payment_status && <StatusBadge status={m.payment_status} />}
                        {isLocked && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                            <Lock className="h-3.5 w-3.5" /> Locked until previous milestone is approved & authorized
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600">{m.description}</p>
                      <p className="text-xs text-slate-500">
                        Due: {String(m.due_date || '').slice(0, 10)} • Allocated Payment:{' '}
                        <strong>{formatINR(m.payment_amount)}</strong>
                      </p>
                    </div>

                    {isAwaitingReview && (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button onClick={() => openReview(m, 'approve')} className="btn-teal py-2 px-3.5 text-xs">
                          <CheckCircle2 className="h-4 w-4" />
                          Approve
                        </button>
                        <button
                          onClick={() => openReview(m, 'reject')}
                          className="btn-outline py-2 px-3.5 text-xs text-rose-700 border-rose-200 hover:bg-rose-50"
                        >
                          <XCircle className="h-4 w-4" />
                          Not Approved / Request Correction
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Compare Expected Requirements vs Submissions */}
                  <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
                    {m.technical_requirements && (
                      <div className="rounded-lg bg-[#F2F5F9] p-3">
                        <p className="font-bold uppercase text-slate-500">Technical Requirements</p>
                        <p className="mt-1 text-slate-700">{m.technical_requirements}</p>
                      </div>
                    )}
                    {m.expected_deliverables && (
                      <div className="rounded-lg bg-[#F2F5F9] p-3">
                        <p className="font-bold uppercase text-slate-500">Expected Deliverables</p>
                        <p className="mt-1 text-slate-700">{m.expected_deliverables}</p>
                      </div>
                    )}
                    {(m.evaluation_criteria || m.completion_requirements) && (
                      <div className="rounded-lg bg-[#F2F5F9] p-3">
                        <p className="font-bold uppercase text-slate-500">Evaluation Criteria</p>
                        <p className="mt-1 text-slate-700">{m.evaluation_criteria || m.completion_requirements}</p>
                      </div>
                    )}
                  </div>

                  {mEvidence.length === 0 ? (
                    <div className="mt-3 rounded-lg border border-slate-100 bg-[#F2F5F9]/70 px-3.5 py-2.5 text-xs text-slate-600">
                      {isLocked
                        ? 'Locked — startup cannot start or upload proof until the previous milestone is approved & authorized.'
                        : m.status === 'In Progress'
                        ? 'Testing Going On — Startup has started this milestone. Proof upload will appear here once submitted.'
                        : m.status === 'Active'
                        ? 'Unlocked — waiting for startup to click Start Milestone and upload proof.'
                        : 'No proof uploaded yet.'}
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      <p className="text-xs font-bold uppercase text-slate-500">
                        Proof & Reports Uploaded by Startup ({mEvidence.length})
                      </p>
                      {mEvidence.map((ev) => {
                        const isImage = /\.(png|jpe?g|gif|webp)$/i.test(ev.attachment_path || '');
                        return (
                          <div key={ev.id} className="rounded-lg border border-slate-200 bg-[#F2F5F9] p-4 text-xs space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-[#102B4E]">{ev.title}</span>
                              <div className="flex items-center gap-2">
                                {ev.submitted_at && (
                                  <span className="text-[11px] text-slate-500">
                                    {new Date(ev.submitted_at).toLocaleString()}
                                  </span>
                                )}
                                <StatusBadge status={ev.verification_status} />
                              </div>
                            </div>
                            <p className="text-slate-700"><strong>Work Report:</strong> {ev.summary}</p>
                            {ev.completion_remarks && (
                              <p className="text-slate-700"><strong>Completion Remarks:</strong> {ev.completion_remarks}</p>
                            )}
                            {isImage && ev.attachment_path && (
                              <div className="pt-1">
                                <img
                                  src={ev.attachment_path}
                                  alt={ev.title}
                                  className="max-h-56 rounded-lg border border-slate-200 bg-white object-contain"
                                />
                              </div>
                            )}
                            <div className="flex flex-wrap gap-4 pt-1">
                              {ev.artifact_url && (
                                <a
                                  href={ev.artifact_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-[#16A6A0] hover:underline"
                                >
                                  Open Report / Proof Link <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              {ev.attachment_path && (
                                <a
                                  href={ev.attachment_path}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-[#102B4E] hover:underline"
                                >
                                  View / Download Uploaded File <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {(m.admin_remarks || m.payment_reference) && (
                    <div className="mt-4 flex flex-col justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs sm:flex-row sm:items-center">
                      <div>
                        {m.admin_remarks && (
                          <p className="text-slate-700">
                            <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-[#16A6A0]" />
                            <strong>Expert Evaluation ({m.admin_reviewer_name || 'Expert'}):</strong> {m.admin_remarks}
                          </p>
                        )}
                      </div>
                      {m.payment_reference && (
                        <div className="flex items-center gap-2 shrink-0">
                          <CreditCard className="h-3.5 w-3.5 text-[#102B4E]" />
                          <code>{m.payment_reference}</code>
                          <StatusBadge status={m.payment_status} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Expert Milestone Evaluation Modal */}
      <Modal
        isOpen={Boolean(reviewModal)}
        onClose={() => setReviewModal(null)}
        title={
          reviewModal?.decision === 'approve'
            ? 'Approve Milestone & Notify Government & Admin'
            : 'Not Approved — Request Corrections'
        }
        subtitle={`Milestone ${reviewModal?.milestone?.sequence_order}: ${reviewModal?.milestone?.title}`}
        size="md"
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div className="rounded-lg bg-[#F2F5F9] p-3 text-xs text-slate-700">
            {reviewModal?.decision === 'approve' ? (
              <p>
                Approving changes milestone status to <strong>"Approved by Expert"</strong> and notifies{' '}
                <strong>{pilotDetail?.pilot?.department_name}</strong>, Startup, and Admin. The next milestone unlocks
                after Government records payment authorization or No Payment Applicable.
              </p>
            ) : (
              <p>
                Rejecting notifies <strong>{pilotDetail?.pilot?.startup_name}</strong>, Government, and Admin with your
                remarks so the startup can resubmit corrected evidence. Next milestone remains locked.
              </p>
            )}
          </div>

          <div>
            <label className="label-text">Expert Evaluation Remarks *</label>
            <textarea
              required
              rows={3}
              value={expertRemarks}
              onChange={(e) => setExpertRemarks(e.target.value)}
              className="input-field"
              placeholder={
                reviewModal?.decision === 'approve'
                  ? 'Confirm technical requirements and deliverables verified...'
                  : 'Specify gaps and required corrections...'
              }
            />
          </div>

          {error && <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setReviewModal(null)} className="btn-outline">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingReview}
              className={reviewModal?.decision === 'approve' ? 'btn-teal' : 'btn-primary'}
            >
              {submittingReview
                ? 'Recording...'
                : reviewModal?.decision === 'approve'
                ? 'Confirm Approve'
                : 'Confirm Not Approved'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
