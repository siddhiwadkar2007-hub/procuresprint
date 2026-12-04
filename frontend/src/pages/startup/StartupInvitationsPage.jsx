import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck, CheckCircle2, XCircle, Building2, ListChecks, Clock } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../api/client';

export default function StartupInvitationsPage() {
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [respondingId, setRespondingId] = useState(null);

  const loadInvitations = () => {
    setLoading(true);
    api
      .get('/selections/startup')
      .then((res) => setInvitations(res.data.invitations || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInvitations();
  }, []);

  const handleRespond = async (id, response) => {
    setRespondingId(id);
    try {
      const res = await api.patch(`/selections/${id}/respond`, {
        response,
        startup_remarks:
          response === 'Accepted'
            ? 'Problem accepted. Ready for Government pilot configuration and Expert task planning.'
            : 'Unable to take up this problem at this time.',
      });
      setMessage(res.data.message);
      loadInvitations();
    } finally {
      setRespondingId(null);
    }
  };

  return (
    <DashboardLayout
      title="Problems Assigned to You"
      subtitle="Accept assigned problems. Once accepted, Government receives confirmation and sets the time period while Expert defines your tasks."
    >
      {message && (
        <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {message}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading assigned problems..." />
      ) : invitations.length === 0 ? (
        <EmptyState
          icon={MailCheck}
          title="No Problems Assigned Yet"
          description="When your startup is selected for a government problem, it will appear here for you to accept and start."
        />
      ) : (
        <div className="space-y-4">
          {invitations.map((inv) => {
            const isPlanApproved = inv.pilot_id && inv.milestone_plan_status === 'Approved';

            return (
              <div key={inv.id} className="card p-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StatusBadge status={inv.invitation_status} />
                      {inv.pilot_status && <StatusBadge status={inv.pilot_status} />}
                      <span className="rounded-full bg-[#16A6A0]/15 px-3 py-0.5 text-xs font-bold text-[#11837E]">
                        {inv.ai_match_score}% AI Match
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#102B4E]">
                        <Building2 className="h-3.5 w-3.5 text-[#16A6A0]" />
                        {inv.department_name}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#102B4E]">{inv.challenge_title}</h3>
                    <p className="text-sm text-slate-600">{inv.challenge_description}</p>
                    <div className="text-xs text-slate-600 space-y-1">
                      <p><strong>Required Technologies:</strong> {inv.required_technologies}</p>
                      <p><strong>Expected Solution:</strong> {inv.expected_outcomes}</p>
                      {inv.admin_remarks && <p><strong>Evaluation Remarks:</strong> {inv.admin_remarks}</p>}
                      {inv.pilot_duration_label && (
                        <p>
                          <strong>Pilot Time Period:</strong> {inv.pilot_duration_label} ({inv.total_milestones_planned} milestones)
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex flex-wrap items-center gap-2">
                    {inv.invitation_status === 'Pending' && (
                      <>
                        <button
                          disabled={respondingId === inv.id}
                          onClick={() => handleRespond(inv.id, 'Accepted')}
                          className="btn-teal py-2 px-4 text-xs"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Accept Problem
                        </button>
                        <button
                          disabled={respondingId === inv.id}
                          onClick={() => handleRespond(inv.id, 'Rejected')}
                          className="btn-outline py-2 px-4 text-xs text-rose-700 border-rose-200 hover:bg-rose-50"
                        >
                          <XCircle className="h-4 w-4" />
                          Reject
                        </button>
                      </>
                    )}

                    {inv.invitation_status === 'Accepted' && isPlanApproved && (
                      <Link to={`/startup/pilots/${inv.pilot_id}`} className="btn-primary py-2 px-4 text-xs">
                        <ListChecks className="h-4 w-4" />
                        Open Tasks & Milestones
                      </Link>
                    )}

                    {inv.invitation_status === 'Accepted' && inv.pilot_id && !isPlanApproved && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
                        <Clock className="h-4 w-4" />
                        Time Period Set — Awaiting Expert Tasks & Government Approval
                      </span>
                    )}

                    {inv.invitation_status === 'Accepted' && !inv.pilot_id && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800">
                        <Clock className="h-4 w-4" />
                        Accepted — Waiting for Government to Decide Time Period
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
