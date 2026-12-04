import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, ArrowRight, Calendar } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../api/client';

export default function StartupPilotsPage() {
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
      title="Assigned Controlled Pilots"
      subtitle="Complete your active milestone, submit reports and evidence, and track payment & unlock status."
    >
      {loading ? (
        <LoadingSpinner label="Loading assigned pilots..." />
      ) : pilots.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="No Pilots Assigned Yet"
          description="Once your proposal is selected by a government department, your controlled pilot workspace will appear here."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {pilots.map((p) => (
            <div key={p.id} className="card flex flex-col justify-between p-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge status={p.status} />
                  {p.scale_up_decision && <StatusBadge status={p.scale_up_decision} />}
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-[#102B4E]">{p.pilot_title}</h3>
                <p className="mt-1 text-xs font-semibold text-[#16A6A0]">{p.department_name}</p>
                <p className="mt-2 text-sm text-slate-600 line-clamp-2">{p.scope}</p>
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F2F5F9] p-3 text-xs">
                  <div>
                    <p className="text-slate-500">Milestones Completed</p>
                    <p className="font-bold text-[#102B4E]">{p.completed_milestones} / {p.total_milestones}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">KPIs Validated</p>
                    <p className="font-bold text-[#16A6A0]">{p.verified_kpis} / {p.total_kpis}</p>
                  </div>
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {String(p.start_date).slice(0, 10)} → {String(p.end_date).slice(0, 10)}
                </span>
                <Link to={`/startup/pilots/${p.id}`} className="btn-teal py-2 px-3 text-xs">
                  Manage Pilot <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
