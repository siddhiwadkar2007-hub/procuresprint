import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Building2, Target, CheckCircle2, Rocket } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ChallengeDetailPublicPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/public/challenges/${id}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load challenge details.'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="min-h-screen bg-[#F2F5F9]">
      <PublicNavbar />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <Link to="/#challenges" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#102B4E] hover:text-[#16A6A0]">
          <ArrowLeft className="h-4 w-4" />
          Back to Challenges
        </Link>

        {loading ? (
          <LoadingSpinner label="Loading challenge details..." />
        ) : error ? (
          <div className="card mt-6 p-8 text-center text-rose-700">{error}</div>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="card p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-md bg-[#102B4E]/5 px-3 py-1 text-xs font-semibold text-[#102B4E]">
                  {data.challenge.category}
                </span>
                <StatusBadge status={data.challenge.status} />
              </div>

              <h1 className="mt-4 font-display text-2xl font-bold text-[#102B4E] sm:text-3xl">
                {data.challenge.title}
              </h1>

              <div className="mt-4 flex flex-wrap gap-5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-[#16A6A0]" />
                  {data.challenge.department_name} ({data.challenge.ministry_or_agency})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#16A6A0]" />
                  Deadline: {String(data.challenge.submission_deadline).slice(0, 10)}
                </span>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-6">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Problem Statement</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
                  {data.challenge.description}
                </p>
              </div>

              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <div className="rounded-xl bg-[#F2F5F9] p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Required Technologies</h3>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {data.challenge.required_technologies.split(',').map((item) => (
                      <span key={item} className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#102B4E]">
                        {item.trim()}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl bg-[#F2F5F9] p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Required Skills & Capabilities</h3>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {data.challenge.required_skills.split(',').map((item) => (
                      <span key={item} className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                        {item.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Eligibility Requirements</h3>
                  <p className="mt-1.5 text-sm text-slate-700">{data.challenge.eligibility_requirements}</p>
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Expected Outcomes</h3>
                  <p className="mt-1.5 text-sm text-slate-700">{data.challenge.expected_outcomes}</p>
                </div>
              </div>
            </div>

            {/* KPIs */}
            <div className="card p-6 sm:p-8">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-[#16A6A0]" />
                <h2 className="font-display text-lg font-bold text-[#102B4E]">Measurable Pilot KPIs</h2>
              </div>
              {data.kpis.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No KPI targets attached yet.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2.5 pr-4">KPI Metric</th>
                        <th className="py-2.5 pr-4">Baseline</th>
                        <th className="py-2.5 pr-4">Target</th>
                        <th className="py-2.5">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.kpis.map((k) => (
                        <tr key={k.id}>
                          <td className="py-3 pr-4 font-semibold text-[#102B4E]">{k.kpi_name}</td>
                          <td className="py-3 pr-4 text-slate-600">{k.baseline_value || '—'}</td>
                          <td className="py-3 pr-4 font-semibold text-[#16A6A0]">
                            {k.target_value} {k.metric_unit !== '%' && !String(k.target_value).includes(k.metric_unit) ? k.metric_unit : ''}
                          </td>
                          <td className="py-3 text-slate-600">{k.description || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Action Banner */}
            {data.challenge.status === 'Published' && (
              <div className="card flex flex-col items-start justify-between gap-4 bg-[#102B4E] p-6 text-white sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-display text-lg font-bold">Ready to Submit a Startup Proposal?</h3>
                  <p className="mt-1 text-sm text-slate-300">
                    Sign in with a Startup account to view your AI Match Score and submit a proposal.
                  </p>
                </div>
                {user?.role === 'startup' ? (
                  <Link to="/startup/challenges" className="btn-teal shrink-0">
                    <Rocket className="h-4 w-4" />
                    Apply in Startup Portal
                  </Link>
                ) : (
                  <div className="flex gap-3">
                    <Link to="/login" className="btn-teal">
                      Startup Login
                    </Link>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Register Startup
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
