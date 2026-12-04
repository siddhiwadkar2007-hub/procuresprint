import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Modal from '../../components/common/Modal';

const CATEGORIES = [
  'Smart Mobility & Traffic',
  'Water & Environment',
  'GovTech & Digital Governance',
  'Public HealthTech',
  'AgriTech & Supply Chain',
  'Clean Energy & Smart Grids',
];

const EMPTY_KPI = { kpi_name: '', metric_unit: '%', baseline_value: '', target_value: '', description: '' };

export default function GovChallengeFormModal({ isOpen, onClose, initialData, onSave }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: CATEGORIES[0],
    required_skills: '',
    required_technologies: '',
    eligibility_requirements: '',
    submission_deadline: '',
    expected_outcomes: '',
    status: 'Draft',
  });
  const [kpis, setKpis] = useState([{ ...EMPTY_KPI }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setForm({
        title: initialData.title || '',
        description: initialData.description || '',
        category: initialData.category || CATEGORIES[0],
        required_skills: initialData.required_skills || '',
        required_technologies: initialData.required_technologies || '',
        eligibility_requirements: initialData.eligibility_requirements || '',
        submission_deadline: initialData.submission_deadline ? String(initialData.submission_deadline).slice(0, 10) : '',
        expected_outcomes: initialData.expected_outcomes || '',
        status: initialData.status || 'Draft',
      });
      setKpis(
        initialData.kpis && initialData.kpis.length > 0
          ? initialData.kpis.map((k) => ({
              kpi_name: k.kpi_name,
              metric_unit: k.metric_unit,
              baseline_value: k.baseline_value || '',
              target_value: k.target_value,
              description: k.description || '',
            }))
          : [{ ...EMPTY_KPI }]
      );
    } else {
      const defaultDeadline = new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10);
      setForm({
        title: '',
        description: '',
        category: CATEGORIES[0],
        required_skills: '',
        required_technologies: '',
        eligibility_requirements: 'Registered startups with pilot readiness and indigenous technical capability.',
        submission_deadline: defaultDeadline,
        expected_outcomes: '',
        status: 'Draft',
      });
      setKpis([{ ...EMPTY_KPI }]);
    }
    setError('');
  }, [initialData, isOpen]);

  const handleKpiChange = (idx, field, value) => {
    setKpis((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));
  };

  const handleSubmit = async (submitStatus) => {
    setError('');
    if (!form.title || !form.description || !form.required_skills || !form.required_technologies || !form.submission_deadline) {
      setError('Please complete all required challenge fields.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        ...form,
        status: submitStatus || form.status,
        kpis: kpis.filter((k) => k.kpi_name.trim() && String(k.target_value).trim()),
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save challenge.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={initialData ? 'Edit Government Challenge' : 'Create Innovation Challenge'}
      subtitle="Define problem requirements, eligibility, deadlines, and measurable pilot KPIs."
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label-text">Challenge Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
              placeholder="e.g., AI-Powered Streetlight Fault & Energy Anomaly Monitoring"
            />
          </div>
          <div>
            <label className="label-text">Category *</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            >
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">Submission Deadline *</label>
            <input
              type="date"
              value={form.submission_deadline}
              onChange={(e) => setForm({ ...form, submission_deadline: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="label-text">Detailed Problem Description *</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input-field"
            placeholder="Explain the operational challenge, current bottleneck, and pilot context..."
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Required Technologies (comma-separated) *</label>
            <input
              type="text"
              value={form.required_technologies}
              onChange={(e) => setForm({ ...form, required_technologies: e.target.value })}
              className="input-field"
              placeholder="IoT Sensors, LoRaWAN, Edge AI, Node.js"
            />
          </div>
          <div>
            <label className="label-text">Required Skills & Capabilities *</label>
            <input
              type="text"
              value={form.required_skills}
              onChange={(e) => setForm({ ...form, required_skills: e.target.value })}
              className="input-field"
              placeholder="Telemetry Analytics, Dashboarding, Field Calibration"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Eligibility Requirements</label>
            <textarea
              rows={2}
              value={form.eligibility_requirements}
              onChange={(e) => setForm({ ...form, eligibility_requirements: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Expected Solution / Outcomes</label>
            <textarea
              rows={2}
              value={form.expected_outcomes}
              onChange={(e) => setForm({ ...form, expected_outcomes: e.target.value })}
              className="input-field"
              placeholder="e.g., 25% faster fault detection and >=95% telemetry uptime"
            />
          </div>
        </div>

        {/* KPIs Builder */}
        <div className="rounded-xl border border-slate-200 bg-[#F2F5F9]/70 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-[#102B4E]">Measurable KPIs</h4>
              <p className="text-xs text-slate-500">Used to benchmark startup performance during pilot validation.</p>
            </div>
            <button
              type="button"
              onClick={() => setKpis([...kpis, { ...EMPTY_KPI }])}
              className="btn-outline py-1.5 px-3 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add KPI
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {kpis.map((kpi, idx) => (
              <div key={idx} className="grid gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-12">
                <input
                  type="text"
                  value={kpi.kpi_name}
                  onChange={(e) => handleKpiChange(idx, 'kpi_name', e.target.value)}
                  placeholder="KPI Name (e.g., Detection Accuracy)"
                  className="input-field py-1.5 text-xs sm:col-span-4"
                />
                <input
                  type="text"
                  value={kpi.metric_unit}
                  onChange={(e) => handleKpiChange(idx, 'metric_unit', e.target.value)}
                  placeholder="Unit (%, ms)"
                  className="input-field py-1.5 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  value={kpi.baseline_value}
                  onChange={(e) => handleKpiChange(idx, 'baseline_value', e.target.value)}
                  placeholder="Baseline"
                  className="input-field py-1.5 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  value={kpi.target_value}
                  onChange={(e) => handleKpiChange(idx, 'target_value', e.target.value)}
                  placeholder="Target *"
                  className="input-field py-1.5 text-xs sm:col-span-3"
                />
                <button
                  type="button"
                  onClick={() => setKpis(kpis.filter((_, i) => i !== idx))}
                  className="flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 sm:col-span-1"
                  title="Remove KPI"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-700">{error}</div>
        )}

        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
          <button type="button" onClick={onClose} className="btn-outline">
            Cancel
          </button>
          <button type="button" disabled={saving} onClick={() => handleSubmit('Draft')} className="btn-outline">
            {saving ? 'Saving...' : 'Save as Draft'}
          </button>
          <button type="button" disabled={saving} onClick={() => handleSubmit('Published')} className="btn-teal">
            {saving ? 'Submitting...' : 'Submit Problem'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
