import React, { useEffect, useState } from 'react';
import { Sparkles, Eye, CheckCircle2, ArrowLeft, Building2, Calendar, Target, UserCheck } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ExpertProblemsPage() {
  const { user } = useAuth();
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedProblem, setSelectedProblem] = useState(null);
  const [matchesData, setMatchesData] = useState(null);
  const [evaluating, setEvaluating] = useState(false);

  const [viewProfileStartup, setViewProfileStartup] = useState(null);
  const [approveModalStartup, setApproveModalStartup] = useState(null);
  const [expertRemarks, setExpertRemarks] = useState('');
  const [approving, setApproving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadProblems = () => {
    setLoading(true);
    api
      .get('/challenges')
      .then((res) => setProblems(res.data.challenges || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProblems();
  }, []);

  const openProblemDetails = (problem) => {
    setSelectedProblem(problem);
    setMatchesData(null);
    setMessage('');
    setError('');
  };

  const handleEvaluateStartups = async () => {
    if (!selectedProblem) return;
    setEvaluating(true);
    setError('');
    try {
      const res = await api.get(`/matching/challenge/${selectedProblem.id}`);
      setMatchesData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to evaluate startups.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleApproveStartup = async (e) => {
    e.preventDefault();
    if (!selectedProblem || !approveModalStartup) return;
    setApproving(true);
    setError('');
    try {
      const res = await api.post('/selections/approve', {
        challenge_id: selectedProblem.id,
        startup_id: approveModalStartup.startup_id,
        admin_remarks: expertRemarks,
      });
      setMessage(res.data.message);
      setApproveModalStartup(null);
      setExpertRemarks('');
      const mRes = await api.get(`/matching/challenge/${selectedProblem.id}`);
      setMatchesData(mRes.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve startup.');
    } finally {
      setApproving(false);
    }
  };

  return (
    <DashboardLayout
      title="Government Problems"
      subtitle="Review published department problems, evaluate eligible startups with AI matching, and approve one startup."
    >
      {message && (
        <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading government problems..." />
      ) : !selectedProblem ? (
        <div className="space-y-4">
          {problems.length === 0 ? (
            <div className="card p-10 text-center text-slate-500">No published government problems available yet.</div>
          ) : (
            problems.map((p) => (
              <button
                key={p.id}
                onClick={() => openProblemDetails(p)}
                className="card w-full p-6 text-left transition hover:border-[#16A6A0] hover:shadow-elevated"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StatusBadge status={p.status} />
                      {p.assigned_expert_id === user?.id && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#102B4E] px-2.5 py-0.5 text-xs font-semibold text-white">
                          <UserCheck className="h-3 w-3" /> Assigned to You
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A6A0]">
                        <Building2 className="h-3.5 w-3.5" />
                        {p.department_name}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Calendar className="h-3.5 w-3.5" />
                        Submitted: {new Date(p.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-[#102B4E]">{p.title}</h3>
                  </div>
                  <span className="btn-outline shrink-0 py-2 px-3.5 text-xs">View Problem Details</span>
                </div>
              </button>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <button
            onClick={() => setSelectedProblem(null)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#102B4E] hover:text-[#16A6A0]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to All Government Problems
          </button>

          <div className="card p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusBadge status={selectedProblem.status} />
                  <span className="text-xs font-semibold text-[#16A6A0]">{selectedProblem.department_name}</span>
                  <span className="text-xs text-slate-500">
                    Submitted: {new Date(selectedProblem.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-[#102B4E]">{selectedProblem.title}</h2>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Problem Description</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{selectedProblem.description}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-[#F2F5F9] p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Required Technologies</h4>
                <p className="mt-1.5 text-sm font-medium text-[#102B4E]">{selectedProblem.required_technologies}</p>
              </div>
              <div className="rounded-xl bg-[#F2F5F9] p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Expected Solution</h4>
                <p className="mt-1.5 text-sm text-slate-700">{selectedProblem.expected_outcomes}</p>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <Target className="h-4 w-4 text-[#16A6A0]" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Defined KPIs</h4>
              </div>
              {selectedProblem.kpis && selectedProblem.kpis.length > 0 ? (
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {selectedProblem.kpis.map((k) => (
                    <div key={k.id} className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs">
                      <p className="font-bold text-[#102B4E]">{k.kpi_name}</p>
                      <p className="text-slate-600">
                        Target: <strong className="text-[#16A6A0]">{k.target_value} {k.metric_unit}</strong>
                        {k.baseline_value ? ` (Baseline: ${k.baseline_value})` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-xs text-slate-500">No KPIs specified.</p>
              )}
            </div>

            <div className="border-t border-slate-100 pt-4">
              <button onClick={handleEvaluateStartups} disabled={evaluating} className="btn-teal">
                <Sparkles className="h-4 w-4" />
                {evaluating ? 'Evaluating Startups...' : 'Evaluate Eligible Startups'}
              </button>
            </div>
          </div>

          {/* Top 4 AI Matched Eligible Startups */}
          {matchesData && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#102B4E]">
                  Top 4 Eligible Startups (AI Matching)
                </h3>
                <p className="text-xs text-slate-500">
                  Showing the top 4 startups ranked by TF-IDF & cosine similarity. Identify the best match and click
                  Approve Startup.
                </p>
              </div>

              <div className="grid gap-4">
                {(matchesData.matches || []).slice(0, 4).map((st) => {
                  const alreadyApprovedThis = ['Pending', 'Accepted'].includes(st.invitation_status);
                  const anotherApproved =
                    Boolean(matchesData.activeSelection) &&
                    matchesData.activeSelection.startup_id !== st.startup_id;

                  return (
                    <div key={st.startup_id} className="card p-6">
                      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h4 className="font-display text-base font-bold text-[#102B4E]">{st.startup_name}</h4>
                            <span className="rounded-full bg-[#16A6A0]/15 px-3 py-0.5 text-xs font-bold text-[#11837E]">
                              {st.match_percentage}% Match
                            </span>
                            {st.invitation_status && <StatusBadge status={`Invitation: ${st.invitation_status}`} />}
                          </div>
                          <p className="text-sm text-slate-600">{st.description}</p>
                          <div className="text-xs text-slate-600 space-y-1">
                            <p><strong>Skills:</strong> {st.skills_capabilities}</p>
                            <p><strong>Technologies:</strong> {st.technologies}</p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <button
                            onClick={() => setViewProfileStartup(st)}
                            className="btn-outline py-2 px-3 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Profile
                          </button>

                          {alreadyApprovedThis ? (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="h-4 w-4" /> Approved ({st.invitation_status})
                            </span>
                          ) : (
                            <button
                              disabled={anotherApproved}
                              onClick={() => {
                                setApproveModalStartup(st);
                                setExpertRemarks(`Approved based on ${st.match_percentage}% AI match and capability alignment.`);
                              }}
                              className="btn-primary py-2 px-3.5 text-xs"
                              title={anotherApproved ? 'Another startup is already approved for this problem' : ''}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve Startup
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={Boolean(viewProfileStartup)}
        onClose={() => setViewProfileStartup(null)}
        title={viewProfileStartup?.startup_name}
        subtitle={`${viewProfileStartup?.industry_category} • ${viewProfileStartup?.city_state || ''}`}
      >
        {viewProfileStartup && (
          <div className="space-y-3 text-sm">
            <p><strong>Founder:</strong> {viewProfileStartup.founder_name} ({viewProfileStartup.contact_email})</p>
            <p><strong>Description:</strong> {viewProfileStartup.description}</p>
            {viewProfileStartup.solution_summary && (
              <p><strong>Solution Summary:</strong> {viewProfileStartup.solution_summary}</p>
            )}
            <p><strong>Technologies:</strong> {viewProfileStartup.technologies}</p>
            <p><strong>Skills & Capabilities:</strong> {viewProfileStartup.skills_capabilities}</p>
            {viewProfileStartup.previous_experience && (
              <p><strong>Previous Experience:</strong> {viewProfileStartup.previous_experience}</p>
            )}
            {viewProfileStartup.eligibility_info && (
              <p><strong>Eligibility:</strong> {viewProfileStartup.eligibility_info}</p>
            )}
            <div className="rounded-lg bg-[#F2F5F9] p-3 text-xs text-slate-600">
              <strong>AI Match Breakdown ({viewProfileStartup.match_percentage}%):</strong> {viewProfileStartup.explanation}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(approveModalStartup)}
        onClose={() => setApproveModalStartup(null)}
        title="Approve Startup for Government Problem"
        subtitle={approveModalStartup?.startup_name}
        size="md"
      >
        <form onSubmit={handleApproveStartup} className="space-y-4">
          <p className="text-sm text-slate-600">
            Approving <strong>{approveModalStartup?.startup_name}</strong> ({approveModalStartup?.match_percentage}% match)
            for <strong>{selectedProblem?.title}</strong> will notify both the startup and{' '}
            <strong>{selectedProblem?.department_name}</strong>.
          </p>
          <div>
            <label className="label-text">Expert Evaluation Remarks</label>
            <textarea
              rows={3}
              value={expertRemarks}
              onChange={(e) => setExpertRemarks(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setApproveModalStartup(null)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={approving} className="btn-teal">
              {approving ? 'Approving...' : 'Confirm & Send Invitation'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
