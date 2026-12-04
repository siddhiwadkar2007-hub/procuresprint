import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
  Ban,
  UserCheck,
  Building2,
  Calendar,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import GovChallengeFormModal from '../government/GovChallengeFormModal';
import api from '../../api/client';

export default function AdminProblemsPage() {
  const [problems, setProblems] = useState([]);
  const [experts, setExperts] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const [editProblem, setEditProblem] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectRemarks, setRejectRemarks] = useState('');

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.get('/challenges', { params: { status: statusFilter } }),
      api.get('/proposals/experts'),
    ])
      .then(([chRes, exRes]) => {
        setProblems(chRes.data.challenges || []);
        setExperts(exRes.data.experts || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleApprovePublish = async (id) => {
    const res = await api.patch(`/challenges/${id}/admin-decision`, {
      decision: 'Published',
      admin_review_remarks: 'Approved by Admin for publication and startup evaluation.',
    });
    setMessage(res.data.message);
    loadData();
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectModal) return;
    const res = await api.patch(`/challenges/${rejectModal.id}/admin-decision`, {
      decision: 'Rejected',
      admin_review_remarks: rejectRemarks,
    });
    setMessage(res.data.message);
    setRejectModal(null);
    setRejectRemarks('');
    loadData();
  };

  const handleAssignExpert = async (challengeId, expertId) => {
    const res = await api.patch(`/challenges/${challengeId}/assign-expert`, {
      expert_id: expertId ? Number(expertId) : null,
    });
    setMessage(res.data.message);
    loadData();
  };

  const handleDeactivate = async (id) => {
    await api.patch(`/challenges/${id}/status`, { status: 'Closed' });
    setMessage('Problem deactivated (Closed).');
    loadData();
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Remove problem "${p.title}"? This action cannot be undone.`)) return;
    await api.delete(`/challenges/${p.id}`);
    setMessage('Problem removed.');
    loadData();
  };

  const handleSaveEdit = async (payload) => {
    if (!editProblem) return;
    await api.put(`/challenges/${editProblem.id}`, payload);
    setMessage('Problem updated successfully.');
    loadData();
  };

  return (
    <DashboardLayout
      title="Problem Management"
      subtitle="Approve or reject government-submitted problems before publishing, edit or remove problems, and assign experts."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-56">
          <option value="All">All Problem Statuses</option>
          <option value="Pending Approval">Pending Approval</option>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
          <option value="Rejected">Rejected</option>
          <option value="Closed">Closed / Deactivated</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      {message && (
        <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {message}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading government problems..." />
      ) : problems.length === 0 ? (
        <div className="card p-10 text-center text-slate-500">No problems match this filter.</div>
      ) : (
        <div className="space-y-4">
          {problems.map((p) => (
            <div key={p.id} className="card p-6">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-start">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge status={p.status} />
                    <span className="rounded-md bg-[#102B4E]/5 px-2.5 py-0.5 text-xs font-semibold text-[#102B4E]">
                      {p.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A6A0]">
                      <Building2 className="h-3.5 w-3.5" /> {p.department_name}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5" /> Deadline: {String(p.submission_deadline).slice(0, 10)}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#102B4E]">{p.title}</h3>
                  <p className="text-sm text-slate-600">{p.description}</p>
                  <p className="text-xs text-slate-500">
                    <strong>Technologies:</strong> {p.required_technologies} • <strong>KPIs:</strong> {p.kpi_count}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {p.status === 'Pending Approval' && (
                    <>
                      <button onClick={() => handleApprovePublish(p.id)} className="btn-teal py-1.5 px-3 text-xs">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Publish
                      </button>
                      <button
                        onClick={() => {
                          setRejectModal(p);
                          setRejectRemarks('');
                        }}
                        className="btn-outline py-1.5 px-3 text-xs text-rose-700 border-rose-200 hover:bg-rose-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}

                  <button onClick={() => setEditProblem(p)} className="btn-outline py-1.5 px-3 text-xs">
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>

                  {p.status === 'Published' && (
                    <button
                      onClick={() => handleDeactivate(p.id)}
                      className="btn-outline py-1.5 px-3 text-xs text-amber-700 border-amber-200 hover:bg-amber-50"
                    >
                      <Ban className="h-3.5 w-3.5" /> Deactivate
                    </button>
                  )}

                  <button
                    onClick={() => handleDelete(p)}
                    className="btn-outline py-1.5 px-3 text-xs text-rose-700 border-rose-200 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>

              {/* Expert Assignment Bar */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <UserCheck className="h-4 w-4 text-[#16A6A0]" />
                  <span>
                    <strong>Assigned Expert:</strong> {p.assigned_expert_name || 'Unassigned (All active experts can evaluate)'}
                  </span>
                </div>
                <select
                  value={p.assigned_expert_id || ''}
                  onChange={(e) => handleAssignExpert(p.id, e.target.value)}
                  className="input-field py-1.5 text-xs w-64"
                >
                  <option value="">Assign Expert to Problem...</option>
                  {experts.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name} ({ex.expertise_domain})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      <GovChallengeFormModal
        isOpen={Boolean(editProblem)}
        onClose={() => setEditProblem(null)}
        initialData={editProblem}
        onSave={handleSaveEdit}
      />

      <Modal
        isOpen={Boolean(rejectModal)}
        onClose={() => setRejectModal(null)}
        title="Reject Government Problem"
        subtitle={rejectModal?.title}
        size="md"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div>
            <label className="label-text">Rejection Remarks *</label>
            <textarea
              required
              rows={3}
              value={rejectRemarks}
              onChange={(e) => setRejectRemarks(e.target.value)}
              className="input-field"
              placeholder="Explain why the problem was rejected or what needs revision..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectModal(null)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Confirm Reject
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
