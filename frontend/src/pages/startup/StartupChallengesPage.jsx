import React, { useEffect, useState } from 'react';
import { Sparkles, Calendar, Building2, Eye } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import api from '../../api/client';

export default function StartupChallengesPage() {
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailChallenge, setDetailChallenge] = useState(null);
  const [detailKpis, setDetailKpis] = useState([]);

  useEffect(() => {
    api
      .get('/matching/startup/recommended')
      .then((res) => setChallenges(res.data.challenges || []))
      .finally(() => setLoading(false));
  }, []);

  const openProblem = async (ch) => {
    setDetailChallenge(ch);
    const res = await api.get(`/challenges/${ch.id}`).catch(() => ({ data: { kpis: [] } }));
    setDetailKpis(res.data.kpis || []);
  };

  return (
    <DashboardLayout
      title="Available Government Problems"
      subtitle="View published government problems, required technologies, expected solutions, and KPIs."
    >
      {loading ? (
        <LoadingSpinner label="Loading available problems..." />
      ) : (
        <div className="space-y-4">
          {challenges.map((ch) => (
            <div key={ch.id} className="card p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#16A6A0]/15 px-3 py-1 text-xs font-bold text-[#11837E]">
                      <Sparkles className="h-3.5 w-3.5" />
                      {ch.ai_match?.match_percentage || 0}% AI Match
                    </span>
                    <span className="rounded-md bg-[#102B4E]/5 px-2.5 py-0.5 text-xs font-semibold text-[#102B4E]">
                      {ch.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      Deadline: {String(ch.submission_deadline).slice(0, 10)}
                    </span>
                  </div>

                  <h3 className="mt-2.5 font-display text-lg font-bold text-[#102B4E]">{ch.title}</h3>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#16A6A0]">
                    <Building2 className="h-3.5 w-3.5" /> {ch.department_name}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">{ch.description}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    <strong>Required Technologies:</strong> {ch.required_technologies}
                  </p>
                </div>

                <button onClick={() => openProblem(ch)} className="btn-outline shrink-0 py-2 px-3.5 text-xs">
                  <Eye className="h-4 w-4" />
                  View Details & KPIs
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(detailChallenge)}
        onClose={() => setDetailChallenge(null)}
        title={detailChallenge?.title}
        subtitle={`${detailChallenge?.department_name} • ${detailChallenge?.category}`}
      >
        {detailChallenge && (
          <div className="space-y-4 text-sm">
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500">Problem Description</h4>
              <p className="mt-1 text-slate-700">{detailChallenge.description}</p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500">Required Technologies</h4>
              <p className="mt-1 text-slate-700">{detailChallenge.required_technologies}</p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500">Expected Solution</h4>
              <p className="mt-1 text-slate-700">{detailChallenge.expected_outcomes}</p>
            </div>
            {detailKpis.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-500">Measurable KPIs</h4>
                <div className="mt-2 space-y-2">
                  {detailKpis.map((k) => (
                    <div key={k.id} className="rounded-lg bg-[#F2F5F9] px-3 py-2 text-xs">
                      <strong className="text-[#102B4E]">{k.kpi_name}</strong> — Target: {k.target_value} {k.metric_unit}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
