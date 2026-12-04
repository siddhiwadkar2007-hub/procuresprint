import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Rocket, UserPlus, ShieldAlert } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import { useAuth, getDashboardHome } from '../../context/AuthContext';

const CATEGORIES = [
  'Smart Mobility & Traffic',
  'Water & Environment',
  'GovTech & Digital Governance',
  'Public HealthTech',
  'AgriTech & Supply Chain',
  'Clean Energy & Smart Grids',
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('startup');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    department_name: '',
    ministry_or_agency: '',
    designation: '',
    office_location: '',
    startup_name: '',
    industry_category: 'Smart Mobility & Traffic',
    technologies: '',
    skills_capabilities: '',
    description: '',
    website_url: '',
    city_state: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register({ ...form, role });
      navigate(getDashboardHome(user.role));
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F5F9]">
      <PublicNavbar />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="card p-8">
          <h1 className="font-display text-2xl font-bold text-[#102B4E]">Create Your ProcureSprint Account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Register as a Government Department or Startup Innovator.
          </p>

          {/* Role selector */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('startup')}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3.5 text-sm font-semibold transition ${
                role === 'startup'
                  ? 'border-[#16A6A0] bg-[#16A6A0]/10 text-[#102B4E]'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Rocket className="h-4 w-4 text-[#16A6A0]" />
              Startup Innovator
            </button>
            <button
              type="button"
              onClick={() => setRole('government')}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3.5 text-sm font-semibold transition ${
                role === 'government'
                  ? 'border-[#16A6A0] bg-[#16A6A0]/10 text-[#102B4E]'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Building2 className="h-4 w-4 text-[#102B4E]" />
              Government Department
            </button>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#102B4E]" />
            <span>
              Administrator and Expert Evaluator accounts are not publicly self-registered; they are provisioned by
              authorized platform administrators.
            </span>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-text">Full Name *</label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field"
                  placeholder={role === 'government' ? 'Officer Name' : 'Founder / Representative Name'}
                />
              </div>
              <div>
                <label className="label-text">Official Email *</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input-field"
                  placeholder="name@organization.in"
                />
              </div>
              <div>
                <label className="label-text">Password (min 6 chars) *</label>
                <input
                  required
                  minLength={6}
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Phone Number</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="input-field"
                  placeholder="+91-98xxxxxxxx"
                />
              </div>
            </div>

            {role === 'government' ? (
              <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Department Name *</label>
                  <input
                    required
                    type="text"
                    value={form.department_name}
                    onChange={(e) => setForm({ ...form, department_name: e.target.value })}
                    className="input-field"
                    placeholder="e.g., Directorate of Smart Mobility"
                  />
                </div>
                <div>
                  <label className="label-text">Ministry / Parent Agency</label>
                  <input
                    type="text"
                    value={form.ministry_or_agency}
                    onChange={(e) => setForm({ ...form, ministry_or_agency: e.target.value })}
                    className="input-field"
                    placeholder="e.g., Ministry of Urban Development"
                  />
                </div>
                <div>
                  <label className="label-text">Designation</label>
                  <input
                    type="text"
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    className="input-field"
                    placeholder="e.g., Nodal Innovation Officer"
                  />
                </div>
                <div>
                  <label className="label-text">Office Location</label>
                  <input
                    type="text"
                    value={form.office_location}
                    onChange={(e) => setForm({ ...form, office_location: e.target.value })}
                    className="input-field"
                    placeholder="City, State"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4 border-t border-slate-100 pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Startup Name *</label>
                    <input
                      required
                      type="text"
                      value={form.startup_name}
                      onChange={(e) => setForm({ ...form, startup_name: e.target.value })}
                      className="input-field"
                      placeholder="e.g., CivicSense AI Labs"
                    />
                  </div>
                  <div>
                    <label className="label-text">Industry Category *</label>
                    <select
                      value={form.industry_category}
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
                      value={form.city_state}
                      onChange={(e) => setForm({ ...form, city_state: e.target.value })}
                      className="input-field"
                      placeholder="Bengaluru, Karnataka"
                    />
                  </div>
                  <div>
                    <label className="label-text">Website / Portfolio URL</label>
                    <input
                      type="url"
                      value={form.website_url}
                      onChange={(e) => setForm({ ...form, website_url: e.target.value })}
                      className="input-field"
                      placeholder="https://yourstartup.in"
                    />
                  </div>
                </div>
                <div>
                  <label className="label-text">Technologies Used (comma separated) *</label>
                  <input
                    required
                    type="text"
                    value={form.technologies}
                    onChange={(e) => setForm({ ...form, technologies: e.target.value })}
                    className="input-field"
                    placeholder="Computer Vision, IoT Sensors, Node.js, MQTT"
                  />
                </div>
                <div>
                  <label className="label-text">Core Skills & Capabilities (comma separated) *</label>
                  <input
                    required
                    type="text"
                    value={form.skills_capabilities}
                    onChange={(e) => setForm({ ...form, skills_capabilities: e.target.value })}
                    className="input-field"
                    placeholder="Real-time Video Analytics, Municipal Dashboarding"
                  />
                </div>
                <div>
                  <label className="label-text">Solution Description *</label>
                  <textarea
                    required
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="input-field"
                    placeholder="Briefly describe your startup's core solution for public-sector challenges..."
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-teal w-full py-3">
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Creating Account...' : 'Complete Registration'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#102B4E] hover:text-[#16A6A0]">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
