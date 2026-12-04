import React, { useEffect, useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import api from '../../api/client';

const CRITERIA = [
  { key: 'technical_feasibility', label: 'Technical Feasibility' },
  { key: 'innovation_score', label: 'Innovation' },
  { key: 'challenge_relevance', label: 'Relevance to Challenge' },
  { key: 'implementation_capability', label: 'Implementation Capability' },
  { key: 'expected_impact', label: 'Expected Impact' },
];

export default function ExpertEvaluationsPage() {
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeProposal, setActiveProposal] = useState(null);
  const [form, setForm] = useState({
    technical_feasibility: 8,
    innovation_score: 8,
    challenge_relevance: 8,
    implementation_capability: 8,
    expected_impact: 8,
    recommendation: 'Recommend',
    remarks: '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const loadAssigned = () => {
    setLoading(true);
    api
      .get('/evaluations/assigned')
      .then((res) => setProposals(res.data.proposals || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAssigned();
  }, []);

  const openEvalModal = (prop) => {
    setActiveProposal(prop);
    setForm({
      technical_feasibility: prop.technical_feasibility || 8,
      innovation_score: prop.innovation_score || 8,
      challenge_relevance: prop.challenge_relevance || 8,
      implementation_capability: prop.implementation_capability || 8,
      expected_impact: prop.eval_expected_impact || 8,
      recommendation: prop.recommendation || 'Recommend',
      remarks: prop.eval_remarks || '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post(`/evaluations/${activeProposal.id}`, form);
      setMessage(`Evaluation saved (Overall Score: ${res.data.overall_score}/10).`);
      setActiveProposal(null);
      loadAssigned();
    } finally {
      setSaving(false);
    }
  };

  const computedAverage = (
    (Number(form.technical_feasibility) +
      Number(form.innovation_score) +
      Number(form.challenge_relevance) +
      Number(form.implementation_capability) +
      Number(form.expected_impact)) /
    5
  ).toFixed(1);

  return (
    <DashboardLayout
      title="Proposal Evaluations"
      subtitle="Score assigned startup proposals across 5 structured evaluation criteria."
    >
      {message && (
        <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {message}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading assigned proposals..." />
      ) : proposals.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No Proposals Assigned"
          description="Government departments or administrators will assign proposals to your queue for technical evaluation."
        />
      ) : (
        <div className="space-y-4">
          {proposals.map((p) => (
            <div key={p.id} className="card p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge status={p.status} />
                    <span className="rounded-md bg-[#16A6A0]/10 px-2.5 py-0.5 text-xs font-bold text-[#11837E]">
                      AI Match (Advisory): {p.ai_match_score}%
                    </span>
                    {p.overall_score && (
                      <span className="rounded-md bg-[#102B4E] px-2.5 py-0.5 text-xs font-bold text-white">
                        Your Score: {p.overall_score}/10
                      </span>
                    )}
                    {p.recommendation && <StatusBadge status={p.recommendation} />}
                  </div>
                  <h3 className="mt-2.5 font-display text-lg font-bold text-[#102B4E]">{p.proposal_title}</h3>
                  <p className="text-xs font-semibold text-[#16A6A0]">
                    {p.startup_name} ({p.industry_category}) → Challenge: {p.challenge_title}
                  </p>
                  <p className="mt-2 text-sm text-slate-600"><strong>Approach:</strong> {p.solution_approach}</p>
                  <p className="mt-1 text-sm text-slate-600"><strong>Plan:</strong> {p.implementation_plan}</p>
                  <p className="mt-1 text-xs text-slate-500"><strong>Startup Experience:</strong> {p.previous_experience || 'N/A'}</p>
                </div>

                <button onClick={() => openEvalModal(p)} className="btn-primary shrink-0">
                  <ClipboardCheck className="h-4 w-4" />
                  {p.my_evaluation_id ? 'Update Evaluation' : 'Evaluate Proposal'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(activeProposal)}
        onClose={() => setActiveProposal(null)}
        title="Structured Expert Evaluation"
        subtitle={`${activeProposal?.startup_name} — ${activeProposal?.proposal_title}`}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl bg-[#F2F5F9] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Criteria Scoring (1 to 10)</span>
              <span className="font-display text-lg font-bold text-[#16A6A0]">Overall: {computedAverage} / 10</span>
            </div>
            {CRITERIA.map((c) => (
              <div key={c.key} className="flex items-center justify-between gap-4">
                <label className="text-sm font-medium text-[#102B4E]">{c.label}</label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={form[c.key]}
                    onChange={(e) => setForm({ ...form, [c.key]: Number(e.target.value) })}
                    className="w-36 accent-[#16A6A0]"
                  />
                  <span className="w-8 text-right text-sm font-bold text-[#102B4E]">{form[c.key]}</span>
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="label-text">Recommendation *</label>
            <select
              value={form.recommendation}
              onChange={(e) => setForm({ ...form, recommendation: e.target.value })}
              className="input-field"
            >
              <option>Strongly Recommend</option>
              <option>Recommend</option>
              <option>Conditional</option>
              <option>Do Not Recommend</option>
            </select>
          </div>

          <div>
            <label className="label-text">Evaluation Remarks & Conditions *</label>
            <textarea
              required
              rows={3}
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              className="input-field"
              placeholder="Provide objective technical assessment, strengths, risks, and pilot verification points..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActiveProposal(null)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-teal">
              {saving ? 'Saving...' : 'Submit Evaluation'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
