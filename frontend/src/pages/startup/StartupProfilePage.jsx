import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const CATEGORIES = [
  'Smart Mobility & Traffic',
  'Water & Environment',
  'GovTech & Digital Governance',
  'Public HealthTech',
  'AgriTech & Supply Chain',
  'Clean Energy & Smart Grids',
];

export default function StartupProfilePage() {
  const { refreshProfile } = useAuth();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api
      .get('/startups/me')
      .then((res) => setForm(res.data.profile))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await api.put('/startups/me', form);
      setForm(res.data.profile);
      await refreshProfile();
      setMessage('Startup profile saved! Your AI matching scores will now reflect these updates.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Startup Profile"
      subtitle="Keep your technologies, skills, and prior experience updated to improve AI challenge matching."
    >
      {loading || !form ? (
        <LoadingSpinner label="Loading startup profile..." />
      ) : (
        <form onSubmit={handleSubmit} className="card p-6 sm:p-8 space-y-5">
          {message && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
              {message}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Startup Name *</label>
              <input
                required
                type="text"
                value={form.startup_name || ''}
                onChange={(e) => setForm({ ...form, startup_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Founder / Contact Name *</label>
              <input
                required
                type="text"
                value={form.founder_name || ''}
                onChange={(e) => setForm({ ...form, founder_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Contact Email *</label>
              <input
                required
                type="email"
                value={form.contact_email || ''}
                onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Contact Phone</label>
              <input
                type="text"
                value={form.contact_phone || ''}
                onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Industry Category *</label>
              <select
                value={form.industry_category || CATEGORIES[0]}
                onChange={(e) => setForm({ ...form, industry_category: e.target.value })}
                className="input-field"
              >
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">City / State</label>
              <input
                type="text"
                value={form.city_state || ''}
                onChange={(e) => setForm({ ...form, city_state: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Website / Portfolio URL</label>
              <input
                type="url"
                value={form.website_url || ''}
                onChange={(e) => setForm({ ...form, website_url: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-text">Stage</label>
                <select
                  value={form.registration_stage || 'Pilot Ready'}
                  onChange={(e) => setForm({ ...form, registration_stage: e.target.value })}
                  className="input-field"
                >
                  <option>Early Stage</option>
                  <option>Pilot Ready</option>
                  <option>Growth Stage</option>
                  <option>Commercializing</option>
                </select>
              </div>
              <div>
                <label className="label-text">Team Size</label>
                <input
                  type="number"
                  value={form.team_size || 10}
                  onChange={(e) => setForm({ ...form, team_size: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="label-text">Company & Solution Description *</label>
            <textarea
              required
              rows={3}
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Solution Summary</label>
            <textarea
              rows={2}
              value={form.solution_summary || ''}
              onChange={(e) => setForm({ ...form, solution_summary: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Technologies Used (comma-separated) *</label>
              <textarea
                required
                rows={2}
                value={form.technologies || ''}
                onChange={(e) => setForm({ ...form, technologies: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Skills & Capabilities (comma-separated) *</label>
              <textarea
                required
                rows={2}
                value={form.skills_capabilities || ''}
                onChange={(e) => setForm({ ...form, skills_capabilities: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Previous Experience / Deployments</label>
              <textarea
                rows={2}
                value={form.previous_experience || ''}
                onChange={(e) => setForm({ ...form, previous_experience: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Eligibility & Compliance Information</label>
              <textarea
                rows={2}
                value={form.eligibility_info || ''}
                onChange={(e) => setForm({ ...form, eligibility_info: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-teal">
            <Save className="h-4 w-4" />
            {saving ? 'Saving Changes...' : 'Save Profile'}
          </button>
        </form>
      )}
    </DashboardLayout>
  );
}
