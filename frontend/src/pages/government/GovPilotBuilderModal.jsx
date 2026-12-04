import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import Modal from '../../components/common/Modal';
import api from '../../api/client';

export default function GovPilotBuilderModal({
  isOpen,
  onClose,
  selection = null,
  initialPilot = null,
  onSaved,
}) {
  const isEditMode = Boolean(initialPilot?.id);

  const [pilotTitle, setPilotTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [durationDays, setDurationDays] = useState('');
  const [totalMilestones, setTotalMilestones] = useState('');
  const [expectedOutcomes, setExpectedOutcomes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (isEditMode && initialPilot) {
      setPilotTitle(initialPilot.pilot_title || '');
      setDescription(initialPilot.description || '');
      setStartDate(String(initialPilot.start_date || '').slice(0, 10));
      setEndDate(String(initialPilot.end_date || '').slice(0, 10));
      setDurationDays(String(initialPilot.duration_days || ''));
      setTotalMilestones(String(initialPilot.total_milestones_planned || ''));
      setExpectedOutcomes(initialPilot.expected_outcomes || '');
    } else {
      setPilotTitle('');
      setDescription('');
      setStartDate('');
      setEndDate('');
      setDurationDays('');
      setTotalMilestones('');
      setExpectedOutcomes('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialPilot?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!pilotTitle.trim() || !description.trim() || !expectedOutcomes.trim()) {
      setError('Please enter Pilot Title, Pilot Description, and Overall Expected Outcome.');
      return;
    }

    const parsedDuration = Number(durationDays);
    if (!Number.isInteger(parsedDuration) || parsedDuration <= 0) {
      setError('Total Testing Duration in Days must be a positive whole number.');
      return;
    }

    const parsedMilestones = Number(totalMilestones);
    if (!Number.isInteger(parsedMilestones) || parsedMilestones <= 0) {
      setError('Total Number of Milestones must be a positive whole number.');
      return;
    }

    if (parsedMilestones > parsedDuration) {
      setError(
        `Total Number of Milestones (${parsedMilestones}) cannot exceed Pilot Testing Duration (${parsedDuration} days).`
      );
      return;
    }

    if (!startDate || !endDate) {
      setError('Please enter both Pilot Start Date and Pilot End Date.');
      return;
    }

    if (endDate < startDate) {
      setError('Pilot End Date cannot be earlier than Pilot Start Date.');
      return;
    }

    setSaving(true);
    try {
      let res;
      if (isEditMode) {
        res = await api.put(`/pilots/${initialPilot.id}`, {
          pilot_title: pilotTitle.trim(),
          description: description.trim(),
          start_date: startDate,
          end_date: endDate,
          duration_days: parsedDuration,
          total_milestones_planned: parsedMilestones,
          expected_outcomes: expectedOutcomes.trim(),
        });
      } else {
        res = await api.post('/pilots', {
          selection_id: selection.id,
          pilot_title: pilotTitle.trim(),
          description: description.trim(),
          start_date: startDate,
          end_date: endDate,
          duration_days: parsedDuration,
          total_milestones_planned: parsedMilestones,
          expected_outcomes: expectedOutcomes.trim(),
          assigned_expert_id: selection.assigned_expert_id || undefined,
        });
      }
      onSaved?.(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save pilot configuration.');
    } finally {
      setSaving(false);
    }
  };

  const subtitleText = isEditMode
    ? `${initialPilot?.startup_name} — ${initialPilot?.challenge_title}`
    : `${selection?.startup_name} — ${selection?.challenge_title}`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Edit Pilot Configuration' : 'Set Up Pilot Testing'}
      subtitle={subtitleText}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-slate-700">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#16A6A0]" />
          <div>
            <strong className="text-[#102B4E]">Role Responsibility:</strong> Government decides the pilot
            period, overall expected outcome, and <strong>how many milestones</strong> are included. The
            assigned Expert will decide what work, tasks, deliverables, and evaluation criteria go into each
            milestone.
          </div>
        </div>

        <div>
          <label className="label-text">Pilot Title *</label>
          <input
            required
            type="text"
            value={pilotTitle}
            onChange={(e) => setPilotTitle(e.target.value)}
            className="input-field"
            placeholder="Enter pilot title"
          />
        </div>

        <div>
          <label className="label-text">Pilot Description *</label>
          <textarea
            required
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input-field"
            placeholder="Describe the scope, site/zone, and context of this pilot"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Pilot Start Date *</label>
            <input
              required
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Pilot End Date *</label>
            <input
              required
              type="date"
              min={startDate || undefined}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Total Testing Duration (Days) *</label>
            <input
              required
              type="number"
              min={1}
              step={1}
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              className="input-field"
              placeholder="e.g. 10"
            />
          </div>
          <div>
            <label className="label-text">Total Number of Milestones *</label>
            <input
              required
              type="number"
              min={1}
              max={Number(durationDays) > 0 ? Number(durationDays) : undefined}
              step={1}
              value={totalMilestones}
              onChange={(e) => setTotalMilestones(e.target.value)}
              className="input-field"
              placeholder="e.g. 3"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Expert will define the exact work for these {totalMilestones || 'N'} milestones.
            </p>
          </div>
        </div>

        <div>
          <label className="label-text">Overall Expected Outcome *</label>
          <textarea
            required
            rows={3}
            value={expectedOutcomes}
            onChange={(e) => setExpectedOutcomes(e.target.value)}
            className="input-field"
            placeholder="Describe what Government expects to achieve from this pilot"
          />
        </div>

        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-outline">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-teal">
            {saving
              ? 'Saving...'
              : isEditMode
              ? 'Update Pilot Configuration'
              : 'Save Pilot Configuration'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
