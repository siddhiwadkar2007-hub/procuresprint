import React, { useEffect, useState } from 'react';
import { FileText, Clock, UserCheck, ListChecks } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DashboardCard from '../../components/common/DashboardCard';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function GovOverviewPage() {
  const { user } = useAuth();
  const [counts, setCounts] = useState({
    totalProblems: null,
    underEvaluation: null,
    withApprovedStartups: null,
    activePilots: null,
  });

  useEffect(() => {
    Promise.all([
      api.get('/challenges/my'),
      api.get('/selections/government', { params: { acceptedOnly: '1' } }),
      api.get('/pilots'),
    ])
      .then(([chRes, selRes, pRes]) => {
        const challenges = chRes.data.challenges || [];
        const acceptedSelections = (selRes.data.selections || []).filter(
          (s) => s.invitation_status === 'Accepted'
        );
        const pilots = pRes.data.pilots || [];

        const underEvalCount = challenges.filter((c) =>
          ['Under Evaluation', 'Pending Approval'].includes(c.status)
        ).length;

        const problemIdsWithApproved = new Set(acceptedSelections.map((s) => s.challenge_id));
        const activePilotCount = pilots.filter((p) => p.status !== 'Halted').length;

        setCounts({
          totalProblems: challenges.length,
          underEvaluation: underEvalCount,
          withApprovedStartups: problemIdsWithApproved.size,
          activePilots: activePilotCount,
        });
      })
      .catch(() => {});
  }, []);

  return (
    <DashboardLayout
      title="Government Dashboard"
      subtitle={user?.department?.department_name || user?.organization_name}
    >
      <div className="grid gap-6 md:grid-cols-2">
        <DashboardCard
          icon={FileText}
          title="Total Problems"
          description="View your department's submitted problem statements, submission dates, and current statuses."
          badge={counts.totalProblems !== null ? `${counts.totalProblems} Problems` : null}
          to="/government/challenges"
          actionLabel="Open My Problems"
        />

        <DashboardCard
          icon={Clock}
          title="Problems Under Evaluation"
          description="Track government problems currently undergoing expert assessment and startup evaluation."
          badge={counts.underEvaluation !== null ? `${counts.underEvaluation} Under Evaluation` : null}
          to="/government/challenges?filter=Under Evaluation"
          actionLabel="View Under Evaluation"
        />

        <DashboardCard
          icon={UserCheck}
          title="Problems with Approved Startups"
          description="Browse accepted startups per government problem, inspect proposals, and set up pilot testing."
          badge={counts.withApprovedStartups !== null ? `${counts.withApprovedStartups} Ready` : null}
          to="/government/approved-startups"
          actionLabel="View Approved Startups"
        />

        <DashboardCard
          icon={ListChecks}
          title="Active Pilots"
          description="View configured pilots, manually add or edit milestones, and monitor Expert review status."
          badge={counts.activePilots !== null ? `${counts.activePilots} Pilots` : null}
          to="/government/pilots"
          actionLabel="Open Pilot Testing"
        />
      </div>
    </DashboardLayout>
  );
}
