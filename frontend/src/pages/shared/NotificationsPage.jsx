import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ArrowRight } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api from '../../api/client';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = () => {
    setLoading(true);
    api
      .get('/notifications')
      .then((res) => {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleOpen = async (n) => {
    if (!n.is_read) {
      await api.patch(`/notifications/${n.id}/read`).catch(() => {});
    }
    if (n.link_url) {
      navigate(n.link_url);
    } else {
      loadNotifications();
    }
  };

  const handleMarkAllRead = async () => {
    await api.patch('/notifications/read-all');
    loadNotifications();
  };

  return (
    <DashboardLayout
      title="Notifications"
      subtitle="Workflow alerts generated from problem submissions, approvals, invitations, and payments."
    >
      <div className="mb-5 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600">
          {unreadCount > 0 ? `${unreadCount} unread notification(s)` : 'All notifications read'}
        </span>
        {unreadCount > 0 && (
          <button onClick={handleMarkAllRead} className="btn-outline py-2 px-3 text-xs">
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No Notifications Yet"
          description="Alerts will appear here automatically as workflow actions happen."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`card flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center ${
                !n.is_read ? 'border-l-4 border-l-[#16A6A0] bg-white' : 'bg-white/80'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#16A6A0]" />}
                  <h3 className="font-semibold text-[#102B4E]">{n.title}</h3>
                </div>
                <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                <p className="mt-1.5 text-xs text-slate-400">{new Date(n.created_at).toLocaleString()}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {n.link_url && (
                  <button onClick={() => handleOpen(n)} className="btn-teal py-2 px-3.5 text-xs">
                    Open <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
