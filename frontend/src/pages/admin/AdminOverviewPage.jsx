import React, { useEffect, useState } from 'react';
import { Users, FileText, Activity, Settings } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DashboardCard from '../../components/common/DashboardCard';
import api from '../../api/client';

export default function AdminOverviewPage() {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    api
      .get('/admin/overview')
      .then((res) => setSummary(res.data.summary))
      .catch(() => {});
  }, []);

  return (
    <DashboardLayout
      title="Admin System Dashboard"
      subtitle="Manage users, govern problem publishing & expert assignments, monitor pilots, and configure system settings."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <DashboardCard
          icon={Users}
          title="User Management"
          description="View Government, Startup, and Expert profiles, approve registrations, activate or block accounts, and manage roles."
          badge={
            summary
              ? summary.pendingUsers > 0
                ? `${summary.pendingUsers} Pending`
                : `${summary.totalUsers} Accounts`
              : null
          }
          to="/admin/users"
          actionLabel="Manage Users"
        />

        <DashboardCard
          icon={FileText}
          title="Problem Management"
          description="Approve or reject government problems before publishing, edit or remove problems, and assign experts."
          badge={
            summary
              ? summary.pendingProblems > 0
                ? `${summary.pendingProblems} Pending Approval`
                : `${summary.totalChallenges} Problems`
              : null
          }
          to="/admin/problems"
          actionLabel="Manage Problems"
        />

        <DashboardCard
          icon={Activity}
          title="Platform & Pilot Monitoring"
          description="Monitor ongoing and completed pilots, milestone progress, expert reports, delayed items, and payment records."
          badge={summary ? `${summary.totalPilots} Pilots` : null}
          to="/admin/pilots"
          actionLabel="Monitor Platform"
        />

        <DashboardCard
          icon={Settings}
          title="System Management"
          description="Configure platform categories & technology fields, view system-wide notifications, and inspect activity logs & reports."
          badge={summary ? `${summary.activeCategories} Categories` : null}
          to="/admin/system"
          actionLabel="Open System Settings"
        />
      </div>
    </DashboardLayout>
  );
}
