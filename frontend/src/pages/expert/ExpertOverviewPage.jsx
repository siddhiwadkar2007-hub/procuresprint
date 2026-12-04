import React, { useEffect, useState } from 'react';
import { FileText, Sparkles, ListChecks, Bell } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DashboardCard from '../../components/common/DashboardCard';
import api from '../../api/client';

export default function ExpertOverviewPage() {
  const [counts, setCounts] = useState({
    problems: null,
    selections: null,
    pendingMilestones: null,
    planningCount: null,
    unreadNotifs: null,
  });

  useEffect(() => {
    Promise.all([
      api.get('/challenges'),
      api.get('/selections/expert'),
      api.get('/pilots/expert/milestones', { params: { status: 'Submitted for Expert Review' } }),
      api.get('/pilots'),
      api.get('/notifications'),
    ])
      .then(([chRes, selRes, milRes, piRes, notRes]) => {
        const pilots = piRes.data.pilots || [];
        const planningCount = pilots.filter((p) =>
          ['Awaiting Expert Milestone Planning', 'Awaiting Expert Milestone Plan', 'Changes Requested'].includes(
            p.status
          )
        ).length;
        setCounts({
          problems: (chRes.data.challenges || []).length,
          selections: (selRes.data.selections || []).length,
          pendingMilestones: (milRes.data.milestones || []).length,
          planningCount,
          unreadNotifs: notRes.data.unreadCount || 0,
        });
      })
      .catch(() => {});
  }, []);

  return (
    <DashboardLayout
      title="Expert Dashboard"
      subtitle="Evaluate government problems, plan technical pilot milestones within government limits, and evaluate startup work."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <DashboardCard
          icon={FileText}
          title="Government Problems"
          description="View problems submitted by government departments, inspect KPIs, evaluate eligible startups, and approve a startup."
          badge={counts.problems !== null ? `${counts.problems} Problems` : null}
          to="/expert/problems"
          actionLabel="View Problems"
        />

        <DashboardCard
          icon={Sparkles}
          title="Startup Evaluation"
          description="View approved startups across government problems and track startup invitation acceptance."
          badge={counts.selections !== null ? `${counts.selections} Approved` : null}
          to="/expert/evaluation"
          actionLabel="View Evaluations"
        />

        <DashboardCard
          icon={ListChecks}
          title="Milestone Planning & Evaluation"
          description="Plan technical milestones within Government duration, count & budget limits, and evaluate startup submissions."
          badge={
            counts.planningCount > 0 || counts.pendingMilestones > 0
              ? `${counts.planningCount || 0} Plan • ${counts.pendingMilestones || 0} Review`
              : counts.planningCount === 0
              ? 'Up to Date'
              : null
          }
          to="/expert/milestones"
          actionLabel="Plan & Review Milestones"
        />

        <DashboardCard
          icon={Bell}
          title="Notifications"
          description="View alerts for pilot configurations, milestone plan revision requests, and startup evidence submissions."
          badge={counts.unreadNotifs > 0 ? `${counts.unreadNotifs} Unread` : 'No Unread'}
          to="/expert/notifications"
          actionLabel="Open Notifications"
        />
      </div>
    </DashboardLayout>
  );
}
