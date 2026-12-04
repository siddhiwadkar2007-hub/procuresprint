import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../api/client';

export default function ExpertEvaluationPage() {
  const [selections, setSelections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/selections/expert')
      .then((res) => setSelections(res.data.selections || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="Startup Evaluation & Approvals"
      subtitle="Track startups approved across government problems and their invitation acceptance status."
    >
      <div className="mb-5 flex flex-wrap justify-end gap-3">
        <Link to="/expert/evaluations" className="btn-outline text-xs">
          Proposal Scoring Queue
        </Link>
        <Link to="/expert/problems" className="btn-teal">
          <Sparkles className="h-4 w-4" />
          Evaluate Startups for a Problem
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading startup evaluations..." />
      ) : selections.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No Startups Approved Yet"
          description="Open Government Problems, click Evaluate Eligible Startups, and approve a matching startup."
          action={
            <Link to="/expert/problems" className="btn-primary">
              Go to Government Problems
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {selections.map((s) => (
            <div key={s.id} className="card p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full bg-[#16A6A0]/15 px-3 py-0.5 text-xs font-bold text-[#11837E]">
                      {s.ai_match_score}% Match
                    </span>
                    <StatusBadge status={s.invitation_status} />
                    {s.pilot_id && <StatusBadge status="Pilot Active" />}
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#102B4E]">{s.startup_name}</h3>
                  <p className="text-xs font-semibold text-[#16A6A0]">
                    Problem: {s.challenge_title} • {s.department_name}
                  </p>
                  {s.admin_remarks && (
                    <p className="text-xs text-slate-600">
                      <strong>Evaluation Remarks:</strong> {s.admin_remarks}
                    </p>
                  )}
                </div>

                {s.pilot_id && (
                  <Link to={`/expert/milestones?pilotId=${s.pilot_id}`} className="btn-outline shrink-0 py-2 px-3.5 text-xs">
                    View Pilot Milestones <ArrowRight className="h-3.5 w-3.5" />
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
