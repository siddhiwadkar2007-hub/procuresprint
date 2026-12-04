import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, ExternalLink } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import api from '../../api/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setResult(null);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send reset link. Check SMTP settings.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F5F9]">
      <PublicNavbar />
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="card p-7">
          <h1 className="font-display text-2xl font-bold text-[#102B4E]">Forgot Password</h1>
          <p className="mt-1 text-sm text-slate-500">
            Enter your registered email address to receive a password reset link via SMTP.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="label-text">Registered Email Address *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="you@organization.in"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            {result && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800 space-y-2">
                <p>{result.message}</p>
                {result.previewUrl && (
                  <a
                    href={result.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#102B4E] underline"
                  >
                    Open Test SMTP Email Preview <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-teal w-full py-2.5">
              <Mail className="h-4 w-4" />
              {submitting ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
            <Link to="/login" className="inline-flex items-center gap-1 font-semibold text-[#102B4E] hover:text-[#16A6A0]">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Login
            </Link>
            <Link to="/admin/login" className="font-semibold text-slate-500 hover:text-[#102B4E]">
              Admin Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
