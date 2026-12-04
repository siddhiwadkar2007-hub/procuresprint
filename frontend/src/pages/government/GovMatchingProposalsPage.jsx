import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  FileText,
  UserCheck,
  CheckCircle2,
  XCircle,
  FlaskConical,
  Info,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import api from '../../api/client';

function buildDefaultMilestones(startStr, totalDays) {
  const startMs = new Date(startStr || Date.now()).getTime();
  const days = Math.max(21, Number(totalDays) || 60);
  const offsetDate = (fraction) =>
    new Date(startMs + days * fraction * 86400000).toISOString().slice(0, 10);

  return [
    {
      title: 'Initial Setup & Baseline Configuration',
      description: 'Configure pilot environment, integrate baseline feeds, and confirm operational readiness.',
      expected_deliverables: 'Commissioning checklist, baseline telemetry logs, and setup verification report.',
      due_date: offsetDate(0.25),
      payment_amount: '150000',
      completion_requirements: 'Zero critical errors over 48-hour continuous baseline test.',
    },
    {
      title: 'Solution Demonstration & Functional Test',
      description: 'Demonstrate core solution workflow under supervised pilot conditions.',
      expected_deliverables: 'Live demonstration report, sample test outputs, and accuracy comparison.',
      due_date: offsetDate(0.6),
      payment_amount: '250000',
      completion_requirements: 'Core workflow validated against functional test cases.',
    },
    {
      title: 'Performance Evaluation & Final Pilot Report',
      description: 'Execute full KPI benchmarking tests and compile final handover dossier.',
      expected_deliverables: 'Quantitative KPI benchmark dataset and final pilot evaluation report.',
      due_date: offsetDate(0.95),
      payment_amount: '200000',
      completion_requirements: 'All target KPIs measured and final report submitted.',
    },
  ];
}

export default function GovMatchingProposalsPage() {
  const [searchParams] = useSearchParams();
  const [challenges, setChallenges] = useState([]);
  const [selectedChallengeId, setSelectedChallengeId] = useState(searchParams.get('challengeId') || '');
  const [activeTab, setActiveTab] = useState('matching');

  const [matchData, setMatchData] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [experts, setExperts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tabLoading, setTabLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Pilot creation modal with sequential milestones
  const [pilotModalProposal, setPilotModalProposal] = useState(null);
  const [pilotForm, setPilotForm] = useState({
    pilot_title: '',
    description: '',
    scope: '',
    duration_days: 60,
    expected_outcomes: '',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
    assigned_expert_id: '',
  });
  const [milestones, setMilestones] = useState([]);
  const [pilotError, setPilotError] = useState('');
  const [creatingPilot, setCreatingPilot] = useState(false);

  // Selection remarks modal
  const [decisionModal, setDecisionModal] = useState(null);
  const [selectionRemarks, setSelectionRemarks] = useState('');

  useEffect(() => {
    Promise.all([api.get('/challenges/my'), api.get('/proposals/experts')])
      .then(([chRes, expRes]) => {
        const list = chRes.data.challenges || [];
        setChallenges(list);
        setExperts(expRes.data.experts || []);
        const paramId = searchParams.get('challengeId');
        if (paramId) {
          setSelectedChallengeId(paramId);
        } else if (list.length > 0) {
          setSelectedChallengeId(String(list[0].id));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const loadChallengeInsights = async (chId) => {
    if (!chId) return;
    setTabLoading(true);
    try {
      const [mRes, pRes] = await Promise.all([
        api.get(`/matching/challenge/${chId}`),
        api.get(`/proposals/challenge/${chId}`),
      ]);
      setMatchData(mRes.data);
      setProposals(pRes.data.proposals || []);
    } finally {
      setTabLoading(false);
    }
  };

  useEffect(() => {
    if (selectedChallengeId) {
      loadChallengeInsights(selectedChallengeId);
    }
  }, [selectedChallengeId]);

  const handleAssignExpert = async (proposalId, expertId) => {
    if (!expertId) return;
    await api.patch(`/proposals/${proposalId}/assign-expert`, { expert_id: Number(expertId) });
    setMessage('Expert evaluator assigned successfully.');
    loadChallengeInsights(selectedChallengeId);
  };

  const submitSelectionDecision = async () => {
    if (!decisionModal) return;
    await api.patch(`/proposals/${decisionModal.proposal.id}/selection`, {
      status: decisionModal.status,
      selection_remarks: selectionRemarks,
    });
    setMessage(`Proposal marked as ${decisionModal.status}.`);
    setDecisionModal(null);
    setSelectionRemarks('');
    loadChallengeInsights(selectedChallengeId);
  };

  const openPilotModal = (prop) => {
    const startStr = new Date().toISOString().slice(0, 10);
    const days = (prop.timeline_weeks || 8) * 7;
    const endStr = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

    setPilotModalProposal(prop);
    setPilotError('');
    setPilotForm({
      pilot_title: `${prop.startup_name} — Controlled Pilot`,
      description: `Controlled sequential milestone pilot validating "${prop.proposal_title}" against defined challenge KPIs.`,
      scope: `Limited single-zone pilot for ${prop.timeline_weeks} weeks. Startup completes sequential milestones and submits verifiable evidence.`,
      duration_days: days,
      expected_outcomes: prop.expected_impact || 'Verify target KPIs through controlled pilot testing.',
      start_date: startStr,
      end_date: endStr,
      assigned_expert_id: prop.assigned_expert_id ? String(prop.assigned_expert_id) : experts[0]?.id ? String(experts[0].id) : '',
    });
    setMilestones(buildDefaultMilestones(startStr, days));
  };

  const updateMilestoneField = (idx, field, value) => {
    setMilestones((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m)));
  };

  const addMilestoneRow = () => {
    setMilestones((prev) => [
      ...prev,
      {
        title: '',
        description: '',
        expected_deliverables: '',
        due_date: pilotForm.end_date,
        payment_amount: '100000',
        completion_requirements: '',
      },
    ]);
  };

  const handleCreatePilot = async (e) => {
    e.preventDefault();
    if (!pilotModalProposal) return;
    setPilotError('');
    setCreatingPilot(true);
    try {
      await api.post('/pilots', {
        proposal_id: pilotModalProposal.id,
        ...pilotForm,
        assigned_expert_id: pilotForm.assigned_expert_id ? Number(pilotForm.assigned_expert_id) : null,
        milestones,
      });
      setMessage('Controlled pilot started! Milestone 1 is now active; subsequent milestones are locked until approved and authorized.');
      setPilotModalProposal(null);
      loadChallengeInsights(selectedChallengeId);
    } catch (err) {
      setPilotError(err.response?.data?.message || 'Failed to create pilot.');
    } finally {
      setCreatingPilot(false);
    }
  };

  return (
    <DashboardLayout
      title="AI Startup Matching & Proposal Review"
      subtitle="Review Node.js TF-IDF startup matches, assign experts, and select startups for controlled pilots."
    >
      {loading ? (
        <LoadingSpinner label="Loading challenges..." />
      ) : challenges.length === 0 ? (
        <div className="card p-8 text-center text-slate-500">
          Create a challenge first to run AI matching and view startup proposals.
        </div>
      ) : (
        <div className="space-y-6">
          <div className="card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex-1">
              <label className="label-text">Select Challenge</label>
              <select
                value={selectedChallengeId}
                onChange={(e) => setSelectedChallengeId(e.target.value)}
                className="input-field max-w-2xl"
              >
                {challenges.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    [{ch.status}] {ch.title} ({ch.proposal_count} proposals)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 rounded-xl bg-[#F2F5F9] p-1">
              <button
                onClick={() => setActiveTab('matching')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  activeTab === 'matching' ? 'bg-[#102B4E] text-white shadow-xs' : 'text-slate-600 hover:text-[#102B4E]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI Startup Matches ({matchData?.matches?.length || 0})
              </button>
              <button
                onClick={() => setActiveTab('proposals')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  activeTab === 'proposals' ? 'bg-[#102B4E] text-white shadow-xs' : 'text-slate-600 hover:text-[#102B4E]'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Submitted Proposals ({proposals.length})
              </button>
            </div>
          </div>

          {message && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
              {message}
            </div>
          )}

          {tabLoading ? (
            <LoadingSpinner label="Computing TF-IDF similarity and loading proposals..." />
          ) : activeTab === 'matching' ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-[#16A6A0]/30 bg-[#16A6A0]/10 p-4 text-xs text-[#102B4E]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#16A6A0]" />
                <span>
                  <strong>Decision Support Only:</strong> {matchData?.advisoryDisclaimer}
                </span>
              </div>

              <div className="grid gap-4">
                {(matchData?.matches || []).map((m, idx) => (
                  <div key={m.startup_id} className="card p-5">
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#102B4E] text-xs font-bold text-white">
                            #{idx + 1}
                          </span>
                          <h3 className="font-display text-base font-bold text-[#102B4E]">{m.startup_name}</h3>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {m.industry_category}
                          </span>
                          {m.has_submitted_proposal && <StatusBadge status={m.proposal_status} />}
                        </div>
                        <p className="mt-2 text-sm text-slate-600">{m.explanation}</p>

                        <div className="mt-3 flex flex-wrap gap-4 text-xs">
                          <div>
                            <span className="font-semibold text-slate-500">Matched Tech: </span>
                            {m.matching_technologies.length > 0 ? (
                              m.matching_technologies.map((t) => (
                                <span key={t} className="mr-1.5 inline-block rounded bg-[#16A6A0]/10 px-2 py-0.5 font-semibold text-[#11837E]">
                                  {t}
                                </span>
                              ))
                            ) : (
                              <span className="text-slate-400">None</span>
                            )}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-500">Matched Skills: </span>
                            {m.matching_skills.length > 0 ? (
                              m.matching_skills.map((s) => (
                                <span key={s} className="mr-1.5 inline-block rounded bg-[#102B4E]/10 px-2 py-0.5 font-semibold text-[#102B4E]">
                                  {s}
                                </span>
                              ))
                            ) : (
                              <span className="text-slate-400">None</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <div className="text-right">
                          <span className="font-display text-2xl font-bold text-[#16A6A0]">{m.match_percentage}%</span>
                          <p className="text-[11px] font-medium text-slate-500">AI Match Score</p>
                        </div>
                        <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-[#16A6A0]"
                            style={{ width: `${Math.min(100, m.match_percentage)}%` }}
                          />
                        </div>
                        {m.website_url && (
                          <a
                            href={m.website_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#102B4E] hover:text-[#16A6A0]"
                          >
                            Portfolio <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {proposals.length === 0 ? (
                <div className="card p-10 text-center text-slate-500">
                  No startup proposals submitted for this challenge yet.
                </div>
              ) : (
                proposals.map((prop) => (
                  <div key={prop.id} className="card p-6">
                    <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <StatusBadge status={prop.status} />
                          <span className="rounded-md bg-[#16A6A0]/10 px-2.5 py-0.5 text-xs font-bold text-[#11837E]">
                            AI Match: {prop.ai_match_score}%
                          </span>
                          <span className="text-xs text-slate-500">Timeline: {prop.timeline_weeks} weeks</span>
                        </div>
                        <h3 className="mt-2 font-display text-lg font-bold text-[#102B4E]">{prop.proposal_title}</h3>
                        <p className="text-sm font-semibold text-[#16A6A0]">
                          {prop.startup_name} • {prop.industry_category} ({prop.city_state})
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          <UserCheck className="h-4 w-4 text-slate-400" />
                          <select
                            value={prop.assigned_expert_id || ''}
                            onChange={(e) => handleAssignExpert(prop.id, e.target.value)}
                            className="input-field py-1.5 text-xs w-52"
                          >
                            <option value="">Assign Expert Evaluator...</option>
                            {experts.map((ex) => (
                              <option key={ex.id} value={ex.id}>
                                {ex.name} ({ex.expertise_domain})
                              </option>
                            ))}
                          </select>
                        </div>

                        {prop.status !== 'Selected' && !prop.pilot_id && (
                          <>
                            <button
                              onClick={() => {
                                setDecisionModal({ proposal: prop, status: 'Selected' });
                                setSelectionRemarks('Recommended for controlled pilot testing based on challenge fit and expert review.');
                              }}
                              className="btn-teal py-1.5 px-3 text-xs"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Select Startup
                            </button>
                            <button
                              onClick={() => {
                                setDecisionModal({ proposal: prop, status: 'Rejected' });
                                setSelectionRemarks('');
                              }}
                              className="btn-outline py-1.5 px-3 text-xs text-rose-700 border-rose-200 hover:bg-rose-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </>
                        )}

                        {prop.status === 'Selected' && !prop.pilot_id && (
                          <button onClick={() => openPilotModal(prop)} className="btn-primary py-1.5 px-3 text-xs">
                            <FlaskConical className="h-3.5 w-3.5" />
                            Create Controlled Pilot
                          </button>
                        )}

                        {prop.pilot_id && (
                          <Link to={`/government/pilots/${prop.pilot_id}`} className="btn-primary py-1.5 px-3 text-xs">
                            <FlaskConical className="h-3.5 w-3.5" />
                            View Pilot Workspace
                          </Link>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-500">Solution Approach</p>
                        <p className="mt-1 text-slate-700">{prop.solution_approach}</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-500">Implementation Plan</p>
                        <p className="mt-1 text-slate-700">{prop.implementation_plan}</p>
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl bg-[#F2F5F9] p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#102B4E]">
                        Expert Evaluations ({prop.evaluations?.length || 0})
                      </p>
                      {!prop.evaluations || prop.evaluations.length === 0 ? (
                        <p className="mt-1.5 text-xs text-slate-500">
                          {prop.assigned_expert_name
                            ? `Assigned to ${prop.assigned_expert_name} — evaluation pending.`
                            : 'Assign an expert above to receive structured scoring.'}
                        </p>
                      ) : (
                        <div className="mt-2.5 space-y-2.5">
                          {prop.evaluations.map((ev) => (
                            <div key={ev.id} className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-[#102B4E]">
                                  {ev.expert_name} ({ev.expertise_domain})
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-[#16A6A0]">Overall: {ev.overall_score}/10</span>
                                  <StatusBadge status={ev.recommendation} />
                                </div>
                              </div>
                              <div className="mt-2 flex flex-wrap gap-3 text-slate-600">
                                <span>Feasibility: {ev.technical_feasibility}/10</span>
                                <span>Innovation: {ev.innovation_score}/10</span>
                                <span>Relevance: {ev.challenge_relevance}/10</span>
                                <span>Capability: {ev.implementation_capability}/10</span>
                                <span>Impact: {ev.expected_impact}/10</span>
                              </div>
                              <p className="mt-2 text-slate-700">
                                <strong>Remarks:</strong> {ev.remarks}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Selection Decision Modal */}
      <Modal
        isOpen={Boolean(decisionModal)}
        onClose={() => setDecisionModal(null)}
        title={decisionModal?.status === 'Selected' ? 'Confirm Startup Selection' : 'Confirm Proposal Rejection'}
        subtitle={decisionModal?.proposal?.startup_name}
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Recording decision: <strong>{decisionModal?.status}</strong> for{' '}
            <strong>{decisionModal?.proposal?.proposal_title}</strong>.
          </p>
          <div>
            <label className="label-text">Selection Remarks</label>
            <textarea
              rows={3}
              value={selectionRemarks}
              onChange={(e) => setSelectionRemarks(e.target.value)}
              className="input-field"
              placeholder="Document reasoning for this decision..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setDecisionModal(null)} className="btn-outline">
              Cancel
            </button>
            <button onClick={submitSelectionDecision} className="btn-primary">
              Confirm {decisionModal?.status}
            </button>
          </div>
        </div>
      </Modal>

      {/* Create Controlled Pilot Modal with Sequential Milestones Builder */}
      <Modal
        isOpen={Boolean(pilotModalProposal)}
        onClose={() => setPilotModalProposal(null)}
        title="Initiate Controlled Pilot & Define Sequential Milestones"
        subtitle="Only Milestone #1 starts active. Each subsequent milestone unlocks only after Admin approval and Government payment authorization."
        size="xl"
      >
        <form onSubmit={handleCreatePilot} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Pilot Title *</label>
              <input
                required
                type="text"
                value={pilotForm.pilot_title}
                onChange={(e) => setPilotForm({ ...pilotForm, pilot_title: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Description *</label>
              <textarea
                required
                rows={2}
                value={pilotForm.description}
                onChange={(e) => setPilotForm({ ...pilotForm, description: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Controlled Scope *</label>
              <textarea
                required
                rows={2}
                value={pilotForm.scope}
                onChange={(e) => setPilotForm({ ...pilotForm, scope: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="label-text">Start Date *</label>
              <input
                required
                type="date"
                value={pilotForm.start_date}
                onChange={(e) => setPilotForm({ ...pilotForm, start_date: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">End Date *</label>
              <input
                required
                type="date"
                value={pilotForm.end_date}
                onChange={(e) => setPilotForm({ ...pilotForm, end_date: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Duration (Days)</label>
              <input
                type="number"
                value={pilotForm.duration_days}
                onChange={(e) => setPilotForm({ ...pilotForm, duration_days: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Assigned Expert</label>
              <select
                value={pilotForm.assigned_expert_id}
                onChange={(e) => setPilotForm({ ...pilotForm, assigned_expert_id: e.target.value })}
                className="input-field"
              >
                <option value="">Select Expert...</option>
                {experts.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sequential Milestones Definition */}
          <div className="rounded-xl border border-slate-200 bg-[#F2F5F9]/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-sm font-bold text-[#102B4E]">
                  Sequential Pilot Milestones ({milestones.length})
                </h4>
                <p className="text-xs text-slate-500">
                  Define deliverables, due dates, agreed payment amounts, and completion criteria in exact sequence.
                </p>
              </div>
              <button type="button" onClick={addMilestoneRow} className="btn-outline py-1.5 px-3 text-xs">
                <Plus className="h-3.5 w-3.5" /> Add Milestone
              </button>
            </div>

            <div className="mt-3 space-y-3">
              {milestones.map((m, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#102B4E] text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#16A6A0]">
                        {idx === 0 ? 'Starts Active' : 'Starts Locked'}
                      </span>
                    </div>
                    {milestones.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setMilestones(milestones.filter((_, i) => i !== idx))}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-1">
                      <label className="label-text">Milestone Title *</label>
                      <input
                        required
                        type="text"
                        value={m.title}
                        onChange={(e) => updateMilestoneField(idx, 'title', e.target.value)}
                        className="input-field py-1.5 text-xs"
                        placeholder="Milestone title"
                      />
                    </div>
                    <div>
                      <label className="label-text">Due Date *</label>
                      <input
                        required
                        type="date"
                        value={m.due_date}
                        onChange={(e) => updateMilestoneField(idx, 'due_date', e.target.value)}
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="label-text">Agreed Payment (INR) *</label>
                      <input
                        required
                        type="number"
                        min={0}
                        step="0.01"
                        value={m.payment_amount}
                        onChange={(e) => updateMilestoneField(idx, 'payment_amount', e.target.value)}
                        className="input-field py-1.5 text-xs"
                        placeholder="150000"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="label-text">Detailed Description *</label>
                      <textarea
                        required
                        rows={2}
                        value={m.description}
                        onChange={(e) => updateMilestoneField(idx, 'description', e.target.value)}
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="label-text">Expected Deliverables *</label>
                      <textarea
                        required
                        rows={2}
                        value={m.expected_deliverables}
                        onChange={(e) => updateMilestoneField(idx, 'expected_deliverables', e.target.value)}
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="label-text">Completion Requirements *</label>
                      <textarea
                        required
                        rows={2}
                        value={m.completion_requirements}
                        onChange={(e) => updateMilestoneField(idx, 'completion_requirements', e.target.value)}
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {pilotError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-700">
              {pilotError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPilotModalProposal(null)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={creatingPilot} className="btn-teal">
              {creatingPilot ? 'Starting Pilot...' : 'Start Sequential Pilot'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
