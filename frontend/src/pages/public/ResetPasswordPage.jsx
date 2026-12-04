import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { KeyRound, ArrowLeft } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import api from '../../api/client';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/auth/reset-password', {
        token,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setSuccess(res.data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed. The link may have expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F5F9]">
      <PublicNavbar />
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="card p-7">
          <h1 className="font-display text-2xl font-bold text-[#102B4E]">Set New Password</h1>
          <p className="mt-1 text-sm text-slate-500">Enter your new password below.</p>

          {!token ? (
            <div className="mt-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              Missing password reset token. Please request a new reset link from{' '}
              <Link to="/forgot-password" className="font-semibold underline">
                Forgot Password
              </Link>
              .
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="label-text">New Password *</label>
                <input
                  required
                  minLength={6}
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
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
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input-field"
                  placeholder="Re-enter new password"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                  {error}
                </div>
              )}

              {success && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
                  {success}
                </div>
              )}

              <button type="submit" disabled={submitting || Boolean(success)} className="btn-teal w-full py-2.5">
                <KeyRound className="h-4 w-4" />
                {submitting ? 'Resetting...' : 'Reset Password'}
              </button>
            </form>
          )}

          <div className="mt-5 border-t border-slate-100 pt-4 text-xs">
            <Link to="/login" className="inline-flex items-center gap-1 font-semibold text-[#102B4E] hover:text-[#16A6A0]">
              <ArrowLeft className="h-3.5 w-3.5" />
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
