import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, ArrowRight, Calendar, Rocket } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../api/client';

export default function GovPilotsPage() {
  const [pilots, setPilots] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/pilots')
      .then((res) => setPilots(res.data.pilots || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="Pilot Testing"
      subtitle="Government problems currently under pilot testing. Once you set up pilot testing on an approved startup, the problem appears here as a card."
    >
      {loading ? (
        <LoadingSpinner label="Loading pilot testing problems..." />
      ) : pilots.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="No Problems Under Pilot Testing Yet"
          description="Currently, no problem has pilot testing configured. Open Approved Startups and click Set Up Pilot Testing to start."
          action={
            <Link to="/government/approved-startups" className="btn-primary">
              Go to Approved Startups
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {pilots.map((p) => (
            <Link
              key={p.id}
              to={`/government/pilots/${p.id}`}
              className="card flex flex-col justify-between p-6 text-left transition hover:border-[#16A6A0] hover:shadow-elevated"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge status={p.status} />
                  {p.pending_payment_milestones > 0 && <StatusBadge status="Pending Authorization" />}
                  {p.scale_up_decision && <StatusBadge status={p.scale_up_decision} />}
                </div>

                <p className="mt-3 text-[11px] font-bold uppercase tracking-wide text-[#16A6A0]">
                  Problem Under Pilot Testing
                </p>
                <h3 className="mt-0.5 font-display text-lg font-bold text-[#102B4E]">
                  {p.challenge_title}
                </h3>

                <div className="mt-2.5 rounded-lg bg-[#F2F5F9] px-3.5 py-2.5 text-xs space-y-1">
                  <p className="font-semibold text-[#102B4E]">{p.pilot_title}</p>
                  <p className="inline-flex items-center gap-1.5 font-semibold text-[#11837E]">
                    <Rocket className="h-3.5 w-3.5" /> Startup: {p.startup_name}
                  </p>
                </div>

                <p className="mt-2.5 text-sm text-slate-600 line-clamp-2">{p.description}</p>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F2F5F9] p-3 text-xs">
                  <div>
                    <p className="text-slate-500">Testing Duration</p>
                    <p className="mt-0.5 font-bold text-[#102B4E]">{p.duration_days} Days</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Milestones Added</p>
                    <p className="mt-0.5 font-bold text-[#16A6A0]">
                      {p.total_milestones || p.total_milestones_planned || 0} Milestones ({p.completed_milestones} done)
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {String(p.start_date).slice(0, 10)} → {String(p.end_date).slice(0, 10)}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-[#102B4E]">
                  View / Edit Milestones <ArrowRight className="h-3.5 w-3.5 text-[#16A6A0]" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
