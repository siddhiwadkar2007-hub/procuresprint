import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Sparkles,
  ListChecks,
  Bell,
  UserCheck,
  MailCheck,
  Building2,
  Activity,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Home,
  CheckCheck,
  KeyRound,
} from 'lucide-react';
import Logo from '../common/Logo';
import Modal from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';

const ROLE_MENUS = {
  admin: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'User Management', to: '/admin/users', icon: Users },
    { label: 'Problem Management', to: '/admin/problems', icon: FileText },
    { label: 'Platform & Pilot Monitoring', to: '/admin/pilots', icon: Activity },
    { label: 'System Management', to: '/admin/system', icon: Settings },
  ],
  government: [
    { label: 'Dashboard', to: '/government/dashboard', icon: LayoutDashboard },
    { label: 'My Problems', to: '/government/challenges', icon: FileText },
    { label: 'Approved Startups', to: '/government/approved-startups', icon: UserCheck },
    { label: 'Pilot Testing', to: '/government/pilots', icon: ListChecks },
    { label: 'Notifications', to: '/government/notifications', icon: Bell },
  ],
  startup: [
    { label: 'Dashboard', to: '/startup/dashboard', icon: LayoutDashboard },
    { label: 'Assigned Problems', to: '/startup/invitations', icon: MailCheck },
    { label: 'Notifications', to: '/startup/notifications', icon: Bell },
  ],
  expert: [
    { label: 'Dashboard', to: '/expert/dashboard', icon: LayoutDashboard },
    { label: 'Government Problems', to: '/expert/problems', icon: FileText },
    { label: 'Startup Evaluation', to: '/expert/evaluation', icon: Sparkles },
    { label: 'Milestone Planning', to: '/expert/milestone-planning', icon: ListChecks },
    { label: 'Pilot Milestones', to: '/expert/milestones', icon: CheckCheck },
    { label: 'Notifications', to: '/expert/notifications', icon: Bell },
  ],
};

const ROLE_LABELS = {
  government: 'Government Portal',
  startup: 'Startup Portal',
  expert: 'Expert Portal',
  admin: 'Admin Portal',
};

export default function DashboardLayout({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Change password modal state
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pwForm, setPwForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const menu = ROLE_MENUS[user?.role] || [];
  const avatarInitial =
    user?.role === 'admin'
      ? 'A'
      : (user?.name?.[0] || user?.role?.[0] || 'U').toUpperCase();

  const fetchNotifications = () => {
    api
      .get('/notifications')
      .then((res) => {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleNotificationClick = async (n) => {
    if (!n.is_read) {
      await api.patch(`/notifications/${n.id}/read`).catch(() => {});
    }
    setNotifOpen(false);
    fetchNotifications();
    if (n.link_url) {
      navigate(n.link_url);
    }
  };

  const handleMarkAllRead = async () => {
    await api.patch('/notifications/read-all').catch(() => {});
    fetchNotifications();
  };

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate('/');
  };

  const openChangePassword = () => {
    setProfileOpen(false);
    setPwForm({ current_password: '', new_password: '', confirm_password: '' });
    setPwError('');
    setPwSuccess('');
    setPwModalOpen(true);
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (pwForm.new_password !== pwForm.confirm_password) {
      setPwError('New password and confirm new password do not match.');
      return;
    }
    if (pwForm.new_password.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }

    setPwSaving(true);
    try {
      const res = await api.post('/auth/change-password', pwForm);
      setPwSuccess(res.data.message || 'Password updated successfully.');
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
      setTimeout(() => setPwModalOpen(false), 1200);
    } catch (err) {
      setPwError(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setPwSaving(false);
    }
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-[#102B4E] text-white">
      <div className="border-b border-white/10 px-5 py-4">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <Logo light />
        </Link>
      </div>

      <div className="px-4 pt-5 pb-2">
        <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-teal-300/90">
          {ROLE_LABELS[user?.role]}
        </p>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {menu.map((item) => {
          const Icon = item.icon;
          const isNotif = item.label === 'Notifications';
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#16A6A0] text-white shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {isNotif && unreadCount > 0 && (
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 rounded-lg bg-white/5 px-3 py-2.5">
          <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
          <p className="truncate text-xs text-slate-300">{user?.organization_name || user?.email}</p>
        </div>
        <div className="flex flex-col gap-1">
          {user?.role === 'startup' && (
            <Link
              to="/startup/profile"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <Building2 className="h-4 w-4" />
              Startup Profile
            </Link>
          )}
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <Home className="h-4 w-4" />
            Public Homepage
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F2F5F9]">
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="font-display text-lg font-bold text-[#102B4E] sm:text-xl">{title}</h1>
                {subtitle && <p className="text-xs text-slate-500 sm:text-sm">{subtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    setProfileOpen(false);
                  }}
                  className="relative rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 hover:text-[#102B4E]"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#16A6A0] px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-2xl sm:w-96">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <span className="text-sm font-bold text-[#102B4E]">Notifications ({unreadCount} unread)</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A6A0] hover:underline"
                        >
                          <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-xs text-slate-400">No notifications yet.</p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => handleNotificationClick(n)}
                            className={`w-full px-4 py-3 text-left transition hover:bg-slate-50 ${
                              !n.is_read ? 'bg-[#16A6A0]/5' : 'bg-white'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold text-[#102B4E]">{n.title}</p>
                              {!n.is_read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#16A6A0]" />}
                            </div>
                            <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              {new Date(n.created_at).toLocaleString()}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Circular Account Avatar + Dropdown (Change Password / Logout) */}
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => {
                    setProfileOpen(!profileOpen);
                    setNotifOpen(false);
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#102B4E] font-display text-sm font-bold text-white shadow-sm ring-2 ring-[#16A6A0]/40 transition hover:bg-[#16A6A0] focus:outline-none"
                  title={`${user?.name} (${user?.role})`}
                  aria-label="Account menu"
                >
                  {avatarInitial}
                </button>

                {profileOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-slate-200 bg-white py-2 shadow-2xl">
                    <div className="border-b border-slate-100 px-4 py-2.5">
                      <p className="truncate text-sm font-bold text-[#102B4E]">{user?.name}</p>
                      <p className="truncate text-xs text-slate-500">{user?.email}</p>
                      <span className="mt-1 inline-block rounded-full bg-[#16A6A0]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#11837E]">
                        {user?.role}
                      </span>
                    </div>

                    <button
                      onClick={openChangePassword}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-[#102B4E]"
                    >
                      <KeyRound className="h-4 w-4 text-[#16A6A0]" />
                      Change Password
                    </button>

                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 lg:px-8">{children}</main>
      </div>

      {/* Change Password Modal */}
      <Modal
        isOpen={pwModalOpen}
        onClose={() => setPwModalOpen(false)}
        title="Change Password"
        subtitle={`Account: ${user?.email}`}
        size="sm"
      >
        <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
          <div>
            <label className="label-text">Current Password *</label>
            <input
              required
              type="password"
              value={pwForm.current_password}
              onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
              className="input-field"
              placeholder="Enter current password"
            />
          </div>
          <div>
            <label className="label-text">New Password *</label>
            <input
              required
              minLength={6}
              type="password"
              value={pwForm.new_password}
              onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
              className="input-field"
              placeholder="Minimum 6 characters"
            />
          </div>
          <div>
            <label className="label-text">Confirm New Password *</label>
            <input
              required
              minLength={6}
              type="password"
              value={pwForm.confirm_password}
              onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
              className="input-field"
              placeholder="Re-enter new password"
            />
          </div>

          {pwError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {pwError}
            </div>
          )}
          {pwSuccess && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {pwSuccess}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPwModalOpen(false)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={pwSaving} className="btn-teal">
              {pwSaving ? 'Updating...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
