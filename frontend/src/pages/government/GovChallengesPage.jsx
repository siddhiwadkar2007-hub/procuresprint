import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Eye, UserCheck, Calendar, Edit3, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import GovChallengeFormModal from './GovChallengeFormModal';
import api from '../../api/client';

export default function GovChallengesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('filter') || 'All';

  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState(null);
  const [feedback, setFeedback] = useState('');

  // Clean View Details modal + problem-specific approved startups
  const [detailChallenge, setDetailChallenge] = useState(null);
  const [detailApproved, setDetailApproved] = useState([]);
  const [loadingApproved, setLoadingApproved] = useState(false);

  const fetchChallenges = () => {
    setLoading(true);
    api
      .get('/challenges/my')
      .then((res) => setChallenges(res.data.challenges || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchChallenges();
  }, []);

  const openDetails = (ch) => {
    setDetailChallenge(ch);
    setDetailApproved([]);
    setLoadingApproved(true);
    api
      .get('/selections/government', { params: { acceptedOnly: '1', challengeId: ch.id } })
      .then((res) => setDetailApproved(res.data.selections || []))
      .finally(() => setLoadingApproved(false));
  };

  const handleSave = async (payload) => {
    if (editingChallenge) {
      await api.put(`/challenges/${editingChallenge.id}`, payload);
      setFeedback('Problem updated successfully.');
    } else {
      await api.post('/challenges', payload);
      setFeedback(
        payload.status === 'Draft'
          ? 'Problem saved as draft.'
          : 'Problem submitted for approval.'
      );
    }
    fetchChallenges();
  };

  const visibleChallenges =
    statusFilter === 'All'
      ? challenges
      : challenges.filter((c) => c.status === statusFilter);

  return (
    <DashboardLayout
      title="My Problems"
      subtitle="View your department problems, check status, and inspect startups approved specifically for each problem."
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {['All', 'Startup Approved', 'Open', 'Under Evaluation'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => (st === 'All' ? setSearchParams({}) : setSearchParams({ filter: st }))}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-[#102B4E] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            setEditingChallenge(null);
            setModalOpen(true);
          }}
          className="btn-teal"
        >
          <Plus className="h-4 w-4" />
          Submit New Problem
        </button>
      </div>

      {feedback && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          {feedback}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading your problems..." />
      ) : visibleChallenges.length === 0 ? (
        <EmptyState
          title="No Problems Match This Filter"
          description="Submit a problem statement or switch filters to see all department problems."
        />
      ) : (
        <div className="space-y-4">
          {visibleChallenges.map((ch) => (
            <div key={ch.id} className="card p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge status={ch.status} />
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5 text-[#16A6A0]" />
                      Submitted: {String(ch.created_at || ch.published_at || '').slice(0, 10)}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#102B4E]">{ch.title}</h3>
                  <p className="text-sm text-slate-600 line-clamp-2">{ch.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openDetails(ch)}
                    className="btn-outline py-2 px-3.5 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View Details
                  </button>
                  <Link
                    to={`/government/approved-startups?challengeId=${ch.id}`}
                    className="btn-primary py-2 px-3.5 text-xs"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    Approved Startups
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Problem Details Modal */}
      <Modal
        isOpen={Boolean(detailChallenge)}
        onClose={() => setDetailChallenge(null)}
        title={detailChallenge?.title}
        subtitle={`Status: ${detailChallenge?.status} • Submitted: ${String(detailChallenge?.created_at || '').slice(0, 10)}`}
        size="lg"
      >
        {detailChallenge && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusBadge status={detailChallenge.status} />
                <span className="rounded-md bg-[#F2F5F9] px-2.5 py-1 text-xs font-semibold text-[#102B4E]">
                  {detailChallenge.category}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const target = detailChallenge;
                  setDetailChallenge(null);
                  setEditingChallenge(target);
                  setModalOpen(true);
                }}
                className="btn-outline py-1.5 px-3 text-xs"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Problem
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">Description</p>
                <p className="mt-1 leading-relaxed">{detailChallenge.description}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-lg bg-[#F2F5F9] p-3">
                  <p className="font-bold uppercase text-slate-500">Required Technologies</p>
                  <p className="mt-1 text-slate-700">{detailChallenge.required_technologies}</p>
                </div>
                <div className="rounded-lg bg-[#F2F5F9] p-3">
                  <p className="font-bold uppercase text-slate-500">Expected Outcome</p>
                  <p className="mt-1 text-slate-700">{detailChallenge.expected_outcomes}</p>
                </div>
              </div>
            </div>

            {detailChallenge.kpis?.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase text-slate-500 mb-2">Defined KPIs</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {detailChallenge.kpis.map((k) => (
                    <div key={k.id} className="rounded-lg border border-slate-200 px-3 py-2 text-xs">
                      <span className="font-bold text-[#102B4E]">{k.kpi_name}:</span>{' '}
                      <span className="font-semibold text-[#16A6A0]">{k.target_value} {k.metric_unit}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Problem-Specific Approved Startups */}
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold uppercase text-slate-500">
                  Approved & Accepted Startups for This Problem
                </p>
                <Link
                  to={`/government/approved-startups?challengeId=${detailChallenge.id}`}
                  className="text-xs font-bold text-[#16A6A0] hover:underline"
                >
                  Open in Approved Startups →
                </Link>
              </div>

              {loadingApproved ? (
                <p className="text-xs text-slate-500">Checking approved startups...</p>
              ) : detailApproved.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-[#F2F5F9] p-4 text-xs font-medium text-slate-600">
                  {detailChallenge.status === 'Under Evaluation'
                    ? 'This problem is currently under evaluation. No startups have been approved for this problem yet.'
                    : 'No startups have been approved for this problem yet.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {detailApproved.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#102B4E]">{s.startup_name}</p>
                        <p className="text-slate-500">{s.industry_category}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status="Accepted" />
                        <Link
                          to={`/government/approved-startups?challengeId=${detailChallenge.id}&startupSelId=${s.id}`}
                          className="btn-teal py-1.5 px-3 text-xs"
                        >
                          View & Set Up Pilot
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <GovChallengeFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editingChallenge}
        onSave={handleSave}
      />
    </DashboardLayout>
  );
}
