import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, ShieldCheck, Building2, ClipboardCheck, Rocket } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import { useAuth, getDashboardHome } from '../../context/AuthContext';

const ROLES = [
  { id: 'admin', label: 'Admin', icon: ShieldCheck, desc: 'Platform & system management' },
  { id: 'government', label: 'Government', icon: Building2, desc: 'Problems & pilot setup' },
  { id: 'expert', label: 'Expert', icon: ClipboardCheck, desc: 'Evaluation & milestone review' },
  { id: 'startup', label: 'Startup', icon: Rocket, desc: 'Assigned problems & milestones' },
];

export default function LoginPage() {
  const { login, adminLogin } = useAuth();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('government');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSelectRole = (roleId) => {
    setSelectedRole(roleId);
    // Keep fields strictly empty whenever switching roles (zero autofill)
    setUsername('');
    setPassword('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let user;
      if (selectedRole === 'admin') {
        user = await adminLogin(username, password);
      } else {
        user = await login(username, password, selectedRole);
      }
      navigate(getDashboardHome(user.role));
    } catch (err) {
      if (!err.response || err.response.status >= 500) {
        setError('Cannot connect to the ProcureSprint server (port 5000). Please start the backend server or run Start-ProcureSprint.bat.');
      } else {
        setError(err.response?.data?.message || 'Sign in failed. Check your username and password.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const activeRoleObj = ROLES.find((r) => r.id === selectedRole);

  return (
    <div className="min-h-screen bg-[#F2F5F9]">
      <PublicNavbar />
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="card p-8">
          <h1 className="font-display text-2xl font-bold text-[#102B4E]">Portal Login</h1>
          <p className="mt-1 text-sm text-slate-500">
            Select your role below and enter your username and password to access your workspace.
          </p>

          {/* Role Selection (4 Roles: Admin, Government, Expert, Startup) */}
          <div className="mt-6">
            <label className="label-text">Select Role</label>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {ROLES.map((r) => {
                const Icon = r.icon;
                const active = selectedRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectRole(r.id)}
                    className={`flex flex-col items-center justify-center rounded-xl border p-3.5 text-center transition ${
                      active
                        ? 'border-[#16A6A0] bg-[#16A6A0]/10 text-[#102B4E] shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${active ? 'text-[#16A6A0]' : 'text-slate-400'}`} />
                    <span className="mt-1.5 text-xs font-bold">{r.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Role Login Form Header */}
          <div className="mt-6 rounded-xl border border-slate-200 bg-[#F2F5F9]/70 px-4 py-3 text-xs">
            <span className="font-bold text-[#102B4E]">
              {activeRoleObj?.label} Login
            </span>
            <span className="ml-2 text-slate-500">({activeRoleObj?.desc})</span>
          </div>

          <form onSubmit={handleSubmit} autoComplete="off" className="mt-5 space-y-4">
            <div>
              <label className="label-text">Username</label>
              <input
                required
                type="text"
                name="login_username"
                autoComplete="off"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
                placeholder="Enter your username"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="label-text">Password</label>
                <Link to="/forgot-password" className="mb-1.5 text-xs font-semibold text-[#16A6A0] hover:underline">
                  Forgot Password?
                </Link>
              </div>
              <input
                required
                type="password"
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="Enter your password"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              <LogIn className="h-4 w-4" />
              {submitting ? 'Logging In...' : `Login as ${activeRoleObj?.label}`}
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-5 text-sm">
            <span className="text-slate-600">
              New department or startup?{' '}
              <Link to="/register" className="font-semibold text-[#16A6A0] hover:underline">
                Register here
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
