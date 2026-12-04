import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, Rocket } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../api/client';

export default function StartupProposalsPage() {
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/proposals/my')
      .then((res) => setProposals(res.data.proposals || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="My Proposals & Selection Decisions"
      subtitle="Track proposal review stages, expert evaluations, and pilot assignments."
    >
      {loading ? (
        <LoadingSpinner label="Loading proposals..." />
      ) : proposals.length === 0 ? (
        <EmptyState
          icon={Rocket}
          title="No Proposals Submitted"
          description="Browse open challenges and apply with your solution proposal."
          action={
            <Link to="/startup/challenges" className="btn-teal">
              Explore Challenges
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {proposals.map((p) => (
            <div key={p.id} className="card p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge status={p.status} />
                    <span className="rounded-md bg-[#16A6A0]/10 px-2.5 py-0.5 text-xs font-bold text-[#11837E]">
                      AI Match: {p.ai_match_score}%
                    </span>
                    {p.avg_expert_score && (
                      <span className="rounded-md bg-[#102B4E]/10 px-2.5 py-0.5 text-xs font-bold text-[#102B4E]">
                        Expert Score: {Number(p.avg_expert_score).toFixed(1)}/10
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-[#102B4E]">{p.proposal_title}</h3>
                  <p className="text-xs font-semibold text-[#16A6A0]">
                    Challenge: {p.challenge_title} • {p.department_name}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">{p.solution_approach}</p>
                  {p.selection_remarks && (
                    <div className="mt-3 rounded-lg border border-slate-200 bg-[#F2F5F9] p-3 text-xs text-slate-700">
                      <strong>Department Decision Remarks:</strong> {p.selection_remarks}
                    </div>
                  )}
                </div>

                {p.pilot_id && (
                  <Link to={`/startup/pilots/${p.pilot_id}`} className="btn-primary shrink-0">
                    <FlaskConical className="h-4 w-4" />
                    Open Pilot Workspace
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
