import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Upload,
  Play,
  ExternalLink,
  Lock,
  CheckCircle2,
  AlertCircle,
  CreditCard,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import api from '../../api/client';

function formatINR(val) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(val || 0)
  );
}

export default function StartupPilotDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Evidence submission modal
  const [evidenceMilestone, setEvidenceMilestone] = useState(null);
  const [evForm, setEvForm] = useState({
    title: '',
    summary: '',
    completion_remarks: '',
    artifact_url: '',
  });
  const [attachment, setAttachment] = useState(null);
  const [submittingEv, setSubmittingEv] = useState(false);

  const loadPilot = () => {
    setError('');
    api
      .get(`/pilots/${id}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load pilot milestones.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPilot();
  }, [id]);

  const handleStartMilestone = async (milestoneId) => {
    setError('');
    try {
      const res = await api.patch(`/pilots/milestones/${milestoneId}/start`);
      setMessage(res.data.message);
      loadPilot();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start milestone.');
    }
  };

  const openSubmitModal = (m) => {
    setEvidenceMilestone(m);
    setError('');
    setEvForm({
      title: `Milestone ${m.sequence_order}: ${m.title} — Evidence`,
      summary: '',
      completion_remarks: '',
      artifact_url: '',
    });
  };

  const handleEvidenceSubmit = async (e) => {
    e.preventDefault();
    if (!evidenceMilestone) return;
    setSubmittingEv(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('title', evForm.title);
      formData.append('summary', evForm.summary);
      formData.append('completion_remarks', evForm.completion_remarks);
      formData.append('artifact_url', evForm.artifact_url);
      if (attachment) {
        formData.append('attachment', attachment);
      }

      const res = await api.post(`/pilots/milestones/${evidenceMilestone.id}/evidence`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessage(res.data.message);
      setEvidenceMilestone(null);
      setAttachment(null);
      loadPilot();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit milestone evidence.');
    } finally {
      setSubmittingEv(false);
    }
  };

  return (
    <DashboardLayout
      title="Pilot Milestones"
      subtitle="View your approved pilot plan, execute active milestones sequentially, and submit evidence for Expert evaluation."
    >
      <Link to="/startup/invitations" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#102B4E] hover:text-[#16A6A0]">
        <ArrowLeft className="h-4 w-4" /> Back to Assigned Problems
      </Link>

      {loading ? (
        <LoadingSpinner label="Loading pilot milestones..." />
      ) : !data ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm font-medium text-rose-800">
          {error || 'Pilot milestones are not available yet.'}
        </div>
      ) : (
        <div className="space-y-6">
          {message && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
              {message}
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={data.pilot.status} />
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-[#102B4E]">{data.pilot.pilot_title}</h2>
                <p className="text-sm font-medium text-[#16A6A0]">
                  {data.pilot.department_name} • {data.pilot.challenge_title}
                </p>
              </div>
              <div className="text-right text-xs text-slate-500">
                <p><strong>Duration:</strong> {data.pilot.pilot_duration_label || `${data.pilot.duration_days} days`}</p>
                <p>
                  {String(data.pilot.start_date).slice(0, 10)} → {String(data.pilot.end_date).slice(0, 10)}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {data.milestones.map((m) => {
              const mEvidence = data.evidence.filter((ev) => ev.milestone_id === m.id);
              const isLocked = m.status === 'Locked';

              return (
                <div
                  key={m.id}
                  className={`card p-6 ${
                    isLocked
                      ? 'bg-slate-100/80 opacity-75'
                      : ['Active', 'In Progress', 'Rejected'].includes(m.status)
                      ? 'border-2 border-[#16A6A0]'
                      : ''
                  }`}
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#102B4E] text-xs font-bold text-white">
                          {m.sequence_order}
                        </span>
                        <h3 className="font-display text-base font-bold text-[#102B4E]">{m.title}</h3>
                        <StatusBadge status={m.status} />
                        {isLocked && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                            <Lock className="h-3.5 w-3.5" /> Locked until previous milestone is approved and authorized
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600">{m.description}</p>
                      <p className="text-xs text-slate-500">
                        {m.start_date ? `Start: ${String(m.start_date).slice(0, 10)} • ` : ''}
                        Deadline: {String(m.due_date || '').slice(0, 10)} • Allocated Payment:{' '}
                        <strong>{formatINR(m.payment_amount)}</strong>
                      </p>
                    </div>

                    <div className="shrink-0 flex flex-wrap gap-2">
                      {m.status === 'Active' && (
                        <button onClick={() => handleStartMilestone(m.id)} className="btn-primary text-xs">
                          <Play className="h-4 w-4" />
                          Start Milestone
                        </button>
                      )}
                      {['In Progress', 'Rejected'].includes(m.status) && (
                        <button onClick={() => openSubmitModal(m)} className="btn-teal text-xs">
                          <Upload className="h-4 w-4" />
                          {m.status === 'Rejected' ? 'Resubmit Evidence' : 'Submit Report & Evidence'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Technical Requirements, Deliverables & Criteria */}
                  <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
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
                        <p className="font-bold uppercase text-slate-500">Testing & Evaluation Criteria</p>
                        <p className="mt-1 text-slate-700">{m.evaluation_criteria || m.completion_requirements}</p>
                      </div>
                    )}
                  </div>

                  {m.expert_instructions && (
                    <p className="mt-2.5 text-xs text-slate-600">
                      <strong>Expert Instructions:</strong> {m.expert_instructions}
                    </p>
                  )}

                  {m.admin_remarks && (
                    <div
                      className={`mt-4 rounded-lg border p-3 text-xs ${
                        m.status === 'Rejected'
                          ? 'border-rose-200 bg-rose-50 text-rose-800'
                          : 'border-sky-200 bg-sky-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold">
                        {m.status === 'Rejected' ? (
                          <AlertCircle className="h-4 w-4 text-rose-600" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-[#16A6A0]" />
                        )}
                        Expert Feedback:
                      </div>
                      <p className="mt-1">{m.admin_remarks}</p>
                    </div>
                  )}

                  {m.payment_id && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F2F5F9] px-3.5 py-2.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#102B4E]">
                        <CreditCard className="h-3.5 w-3.5 text-[#16A6A0]" />
                        Authorization Reference: <code>{m.payment_reference}</code> ({formatINR(m.paid_amount ?? m.payment_amount)})
                      </span>
                      <StatusBadge status={m.payment_status} />
                    </div>
                  )}

                  {mEvidence.length > 0 && (
                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                      {mEvidence.map((ev) => (
                        <div key={ev.id} className="rounded-lg bg-[#F2F5F9] p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#102B4E]">{ev.title}</span>
                            <StatusBadge status={ev.verification_status} />
                          </div>
                          <p className="mt-1 text-slate-700">{ev.summary}</p>
                          {ev.completion_remarks && (
                            <p className="mt-1 text-slate-600"><strong>Remarks:</strong> {ev.completion_remarks}</p>
                          )}
                          {ev.artifact_url && (
                            <a href={ev.artifact_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 font-semibold text-[#16A6A0] hover:underline">
                              Evidence Link <ExternalLink className="h-3 w-3" />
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
      )}

      <Modal
        isOpen={Boolean(evidenceMilestone)}
        onClose={() => setEvidenceMilestone(null)}
        title={`Submit Report & Evidence — Milestone ${evidenceMilestone?.sequence_order}`}
        subtitle={evidenceMilestone?.title}
      >
        <form onSubmit={handleEvidenceSubmit} className="space-y-4">
          <div>
            <label className="label-text">Report Title *</label>
            <input
              required
              type="text"
              value={evForm.title}
              onChange={(e) => setEvForm({ ...evForm, title: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Work Report / Deliverables Completed *</label>
            <textarea
              required
              rows={3}
              value={evForm.summary}
              onChange={(e) => setEvForm({ ...evForm, summary: e.target.value })}
              className="input-field"
              placeholder="Describe the completed work, test results, and deliverables..."
            />
          </div>
          <div>
            <label className="label-text">Completion Remarks *</label>
            <textarea
              required
              rows={2}
              value={evForm.completion_remarks}
              onChange={(e) => setEvForm({ ...evForm, completion_remarks: e.target.value })}
              className="input-field"
              placeholder="Remarks for Expert evaluation..."
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Deliverable / Report Link</label>
              <input
                type="url"
                value={evForm.artifact_url}
                onChange={(e) => setEvForm({ ...evForm, artifact_url: e.target.value })}
                className="input-field"
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="label-text">Upload Deliverable File (Optional)</label>
              <input
                type="file"
                onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                className="input-field py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEvidenceMilestone(null)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={submittingEv} className="btn-teal">
              {submittingEv ? 'Submitting...' : 'Submit for Expert Evaluation'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
