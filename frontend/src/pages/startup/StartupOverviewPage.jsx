import React, { useEffect, useState } from 'react';
import { MailCheck, Bell } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import DashboardCard from '../../components/common/DashboardCard';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function StartupOverviewPage() {
  const { user } = useAuth();
  const [counts, setCounts] = useState({
    assignedTotal: null,
    pendingInvites: null,
    unreadNotifs: null,
  });

  useEffect(() => {
    Promise.all([api.get('/selections/startup'), api.get('/notifications')])
      .then(([invRes, notRes]) => {
        const invites = invRes.data.invitations || [];
        setCounts({
          assignedTotal: invites.length,
          pendingInvites: invites.filter((i) => i.invitation_status === 'Pending').length,
          unreadNotifs: notRes.data.unreadCount || 0,
        });
      })
      .catch(() => {});
  }, []);

  return (
    <DashboardLayout
      title="Startup Dashboard"
      subtitle={user?.startup?.startup_name || user?.organization_name}
    >
      <div className="grid gap-6 md:grid-cols-2">
        <DashboardCard
          icon={MailCheck}
          title="Problems Assigned to You"
          description="View government problems assigned to your startup, Accept or Reject assignments, and complete Expert-planned tasks once Government sets the pilot period."
          badge={
            counts.pendingInvites > 0
              ? `${counts.pendingInvites} Pending Acceptance`
              : counts.assignedTotal !== null
              ? `${counts.assignedTotal} Assigned`
              : null
          }
          to="/startup/invitations"
          actionLabel="View Assigned Problems"
        />

        <DashboardCard
          icon={Bell}
          title="Notifications"
          description="Receive alerts when a problem is assigned to you, milestone plans are approved, tasks unlock, or feedback/payments are recorded."
          badge={counts.unreadNotifs > 0 ? `${counts.unreadNotifs} Unread` : 'No Unread'}
          to="/startup/notifications"
          actionLabel="Open Notifications"
        />
      </div>
    </DashboardLayout>
  );
}
