import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, ArrowLeft } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import { useAuth } from '../../context/AuthContext';

export default function AdminLoginPage() {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await adminLogin(username, password);
      navigate('/admin/dashboard');
    } catch (err) {
      if (!err.response || err.response.status >= 500) {
        setError('Cannot connect to the ProcureSprint server (port 5000). Please start the backend server or run Start-ProcureSprint.bat.');
      } else {
        setError(err.response?.data?.message || 'Administrator authentication failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F5F9]">
      <PublicNavbar />
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="card overflow-hidden">
          <div className="bg-[#102B4E] px-6 py-6 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#16A6A0] text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold">Administrator Portal</h1>
                <p className="text-xs text-slate-300">Restricted Platform Governance Sign-In</p>
              </div>
            </div>
          </div>

          <div className="p-6">
            <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
              <div>
                <label className="label-text">Administrator Username</label>
                <input
                  required
                  type="text"
                  name="admin_username"
                  autoComplete="off"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input-field"
                  placeholder="Enter administrator username"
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
                placeholder="Enter administrator password"
              />
              </div>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                <Lock className="h-4 w-4" />
                {submitting ? 'Logging In...' : 'Login as Administrator'}
              </button>
            </form>

            <Link to="/login" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#102B4E]">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Role Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
