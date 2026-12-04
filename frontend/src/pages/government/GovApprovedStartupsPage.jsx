import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  UserCheck,
  Settings2,
  ArrowLeft,
  ArrowRight,
  Building2,
  Globe,
  Mail,
  Phone,
  MapPin,
  Users,
  Calendar,
  Layers,
  Target,
  CheckCircle2,
  Sparkles,
  FileText,
  Clock,
  Filter,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import GovPilotBuilderModal from './GovPilotBuilderModal';
import api from '../../api/client';

function StartupLogoAvatar({ name, logoUrl }) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${name} logo`}
        className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover bg-white"
      />
    );
  }
  const initials = (name || 'S')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#102B4E] font-display text-sm font-bold text-white shadow-sm">
      {initials || 'ST'}
    </div>
  );
}

export default function GovApprovedStartupsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const challengeFilter = searchParams.get('challengeId') || '';
  const initialSelId = searchParams.get('startupSelId') ? Number(searchParams.get('startupSelId')) : null;

  const [challenges, setChallenges] = useState([]);
  const [selections, setSelections] = useState([]);
  const [selectedId, setSelectedId] = useState(initialSelId);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  // Manual Pilot & Milestones Setup Modal
  const [setupOpen, setSetupOpen] = useState(false);

  const loadData = async (activeChallengeId) => {
    setLoading(true);
    try {
      const [chRes, selRes] = await Promise.all([
        api.get('/challenges/my'),
        api.get('/selections/government', {
          params: {
            acceptedOnly: '1',
            ...(activeChallengeId ? { challengeId: activeChallengeId } : {}),
          },
        }),
      ]);
      setChallenges(chRes.data.challenges || []);
      const acceptedOnly = (selRes.data.selections || []).filter(
        (item) => item.invitation_status === 'Accepted'
      );
      setSelections(acceptedOnly);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedId(initialSelId);
    loadData(challengeFilter);
  }, [challengeFilter, initialSelId]);

  const handleFilterChange = (nextChallengeId) => {
    setSelectedId(null);
    setMessage('');
    if (nextChallengeId) {
      setSearchParams({ challengeId: nextChallengeId });
    } else {
      setSearchParams({});
    }
  };

  const selectedStartup = selections.find((s) => s.id === selectedId) || null;
  const activeChallengeObj = challenges.find((c) => String(c.id) === String(challengeFilter)) || null;

  return (
    <DashboardLayout
      title="Approved Startups"
      subtitle={
        activeChallengeObj
          ? `Showing approved & accepted startups for "${activeChallengeObj.title}"`
          : 'View startups approved per government problem (Accepted invitations only) and set up pilot testing.'
      }
    >
      {/* Problem-wise Filter Bar */}
      {!selectedStartup && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#102B4E]">
            <Filter className="h-4 w-4 text-[#16A6A0]" />
            <span>Filter by Government Problem:</span>
          </div>
          <select
            value={challengeFilter}
            onChange={(e) => handleFilterChange(e.target.value)}
            className="input-field max-w-md py-2 text-xs"
          >
            <option value="">All My Problems</option>
            {challenges.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.title} ({ch.status})
              </option>
            ))}
          </select>
        </div>
      )}

      {message && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            {message}
          </span>
          <Link to="/government/pilots" className="btn-primary py-1.5 px-3 text-xs">
            View in Pilot Testing <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading approved startups..." />
      ) : !selectedStartup ? (
        selections.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title={
              activeChallengeObj
                ? 'No startups have been approved for this problem yet.'
                : 'No Accepted Startups Yet'
            }
            description={
              activeChallengeObj?.status === 'Under Evaluation'
                ? `"${activeChallengeObj.title}" is currently under evaluation. Approved startups that accept their invitation will appear here.`
                : activeChallengeObj
                ? `No approved startup has accepted an invitation for "${activeChallengeObj.title}" yet.`
                : 'Only startups that have been approved for a specific problem and accepted their selection invitation appear here.'
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {selections.map((sel) => {
              const techList = (sel.technologies || '')
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean)
                .slice(0, 4);

              return (
                <button
                  key={sel.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(sel.id);
                    setMessage('');
                  }}
                  className="card flex flex-col justify-between p-6 text-left transition hover:border-[#16A6A0] hover:shadow-elevated"
                >
                  <div className="w-full">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <StartupLogoAvatar name={sel.startup_name} logoUrl={sel.logo_url} />
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-bold text-[#102B4E] truncate">
                            {sel.startup_name}
                          </h3>
                          <p className="text-xs font-medium text-[#16A6A0]">
                            {sel.industry_category || sel.category}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <StatusBadge status="Accepted" />
                        {sel.pilot_status && <StatusBadge status={sel.pilot_status} />}
                      </div>
                    </div>

                    <p className="mt-3 text-sm text-slate-600 line-clamp-2">{sel.startup_description}</p>

                    <div className="mt-3 rounded-lg border border-slate-100 bg-[#F2F5F9] px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-slate-500 uppercase tracking-wide">
                        Related Government Problem:
                      </span>
                      <p className="mt-0.5 font-bold text-[#102B4E]">{sel.challenge_title}</p>
                    </div>

                    {techList.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {techList.map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex w-full items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
                    <span className="font-semibold text-[#11837E]">
                      {sel.pilot_id
                        ? `Pilot Saved (${sel.duration_days} days • ${sel.milestone_count || sel.total_milestones_planned} milestones)`
                        : 'Ready for Pilot Setup'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-[#102B4E]">
                      View Profile & Details <ArrowRight className="h-3.5 w-3.5 text-[#16A6A0]" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : (
        /* ==================== DETAILED STARTUP VIEW ==================== */
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#102B4E] hover:text-[#16A6A0]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Approved Startups
          </button>

          {/* Header Card */}
          <div className="card p-6">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
              <div className="flex items-start gap-4">
                <StartupLogoAvatar name={selectedStartup.startup_name} logoUrl={selectedStartup.logo_url} />
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge status="Accepted" />
                    <span className="rounded-full bg-[#16A6A0]/15 px-3 py-0.5 text-xs font-bold text-[#11837E]">
                      {selectedStartup.ai_match_score}% AI Match
                    </span>
                    {selectedStartup.pilot_status && <StatusBadge status={selectedStartup.pilot_status} />}
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-bold text-[#102B4E]">
                    {selectedStartup.startup_name}
                  </h2>
                  <p className="text-sm font-medium text-[#16A6A0]">
                    Domain: {selectedStartup.industry_category || selectedStartup.category}
                    {selectedStartup.registration_stage && ` • ${selectedStartup.registration_stage}`}
                  </p>
                </div>
              </div>

              <div className="shrink-0 flex flex-wrap gap-2">
                {!selectedStartup.pilot_id ? (
                  <button
                    type="button"
                    onClick={() => setSetupOpen(true)}
                    className="btn-teal py-2.5 px-5 text-sm"
                  >
                    <Settings2 className="h-4 w-4" />
                    Set Up Pilot Testing
                  </button>
                ) : (
                  <Link
                    to={`/government/pilots/${selectedStartup.pilot_id}`}
                    className="btn-primary py-2.5 px-4 text-xs"
                  >
                    Open & Edit Pilot in Pilot Testing <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>

            <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-[#16A6A0]" />
                <strong>Founder:</strong> {selectedStartup.founder_name}
                {selectedStartup.team_size ? ` (${selectedStartup.team_size} team)` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-[#16A6A0]" />
                {selectedStartup.contact_email}
              </span>
              {selectedStartup.city_state && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#16A6A0]" />
                  {selectedStartup.city_state}
                </span>
              )}
              {selectedStartup.contact_phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-[#16A6A0]" />
                  {selectedStartup.contact_phone}
                </span>
              )}
              {selectedStartup.website_url && (
                <a
                  href={selectedStartup.website_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#16A6A0] hover:underline"
                >
                  <Globe className="h-4 w-4" />
                  {selectedStartup.website_url}
                </a>
              )}
            </div>
          </div>

          {/* Saved Pilot Summary Banner */}
          {selectedStartup.pilot_id && (
            <div className="card border-2 border-[#16A6A0]/40 bg-[#16A6A0]/[0.04] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#16A6A0]/20 pb-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#102B4E]">
                    {selectedStartup.pilot_title}
                  </h3>
                  <p className="text-xs text-slate-600">{selectedStartup.pilot_description}</p>
                </div>
                <StatusBadge status={selectedStartup.pilot_status || 'Awaiting Expert Review'} />
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                <div className="rounded-lg bg-white border border-slate-200 p-3.5">
                  <p className="inline-flex items-center gap-1 font-bold uppercase text-slate-500">
                    <Clock className="h-3.5 w-3.5 text-[#16A6A0]" /> Duration
                  </p>
                  <p className="mt-1 text-base font-bold text-[#102B4E]">{selectedStartup.duration_days} Days</p>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 p-3.5">
                  <p className="inline-flex items-center gap-1 font-bold uppercase text-slate-500">
                    <Layers className="h-3.5 w-3.5 text-[#16A6A0]" /> Manual Milestones
                  </p>
                  <p className="mt-1 text-base font-bold text-[#102B4E]">
                    {selectedStartup.milestone_count || selectedStartup.total_milestones_planned} Milestones
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 p-3.5">
                  <p className="inline-flex items-center gap-1 font-bold uppercase text-slate-500">
                    <Calendar className="h-3.5 w-3.5 text-[#16A6A0]" /> Pilot Period
                  </p>
                  <p className="mt-1 font-bold text-[#102B4E]">
                    {String(selectedStartup.pilot_start_date || '').slice(0, 10)} →{' '}
                    {String(selectedStartup.pilot_end_date || '').slice(0, 10)}
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 p-3.5">
                  <p className="inline-flex items-center gap-1 font-bold uppercase text-slate-500">
                    <Target className="h-3.5 w-3.5 text-[#16A6A0]" /> Assigned Expert
                  </p>
                  <p className="mt-1 font-bold text-[#102B4E]">
                    {selectedStartup.assigned_expert_name || 'Expert Panel'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Capabilities, Technologies & Problem */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-[#102B4E]">
                Startup Profile, Technologies & Capabilities
              </h3>
              <p className="text-sm text-slate-700">{selectedStartup.startup_description}</p>
              {selectedStartup.solution_summary && (
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Solution Summary</p>
                  <p className="mt-1 text-sm text-slate-700">{selectedStartup.solution_summary}</p>
                </div>
              )}
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">Technologies</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(selectedStartup.technologies || '')
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md bg-[#F2F5F9] px-2.5 py-1 text-xs font-semibold text-[#102B4E]"
                      >
                        {tech}
                      </span>
                    ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">Capabilities</p>
                <p className="mt-1 text-sm text-slate-700">{selectedStartup.skills_capabilities}</p>
              </div>
            </div>

            <div className="card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#16A6A0]" />
                <h3 className="font-display text-base font-bold text-[#102B4E]">
                  Related Government Problem & Acceptance Status
                </h3>
              </div>

              <div className="rounded-xl bg-[#F2F5F9] p-4 space-y-1.5 text-sm">
                <p className="text-xs font-semibold uppercase text-[#16A6A0]">
                  {selectedStartup.category}
                </p>
                <p className="font-bold text-[#102B4E]">{selectedStartup.challenge_title}</p>
                <p className="text-xs text-slate-600">{selectedStartup.challenge_description}</p>
              </div>

              <div className="space-y-2 text-xs text-slate-700">
                <p>
                  <strong>Selection Status:</strong> Accepted
                  {selectedStartup.responded_at &&
                    ` on ${new Date(selectedStartup.responded_at).toLocaleDateString()}`}
                </p>
                {selectedStartup.assigned_expert_name && (
                  <p>
                    <strong>Assigned Expert:</strong> {selectedStartup.assigned_expert_name}
                  </p>
                )}
                {selectedStartup.startup_remarks && (
                  <p>
                    <strong>Startup Remarks:</strong> {selectedStartup.startup_remarks}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Proposal Details */}
          <div className="card p-6 space-y-3">
            <div className="flex items-center gap-2">
              {selectedStartup.proposal_id ? (
                <FileText className="h-4 w-4 text-[#16A6A0]" />
              ) : (
                <Sparkles className="h-4 w-4 text-[#16A6A0]" />
              )}
              <h3 className="font-display text-base font-bold text-[#102B4E]">
                {selectedStartup.proposal_id ? 'Proposal Details' : 'AI Match Evaluation Details'}
              </h3>
            </div>

            {selectedStartup.proposal_id ? (
              <div className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Proposal Title</p>
                  <p className="mt-1 font-semibold text-[#102B4E]">{selectedStartup.proposal_title}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Proposed Technologies</p>
                  <p className="mt-1 text-slate-700">
                    {selectedStartup.proposed_technologies} ({selectedStartup.timeline_weeks} weeks)
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Solution Approach</p>
                  <p className="mt-1 text-slate-700">{selectedStartup.solution_approach}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-slate-500">Implementation Plan & Impact</p>
                  <p className="mt-1 text-slate-700">
                    {selectedStartup.implementation_plan} — {selectedStartup.expected_impact}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-600">{selectedStartup.ai_match_explanation}</p>
            )}
          </div>
        </div>
      )}

      {/* Manual Pilot Testing & Manual Milestones Modal */}
      <GovPilotBuilderModal
        isOpen={setupOpen}
        onClose={() => setSetupOpen(false)}
        selection={selectedStartup}
        onSaved={(data) => {
          setMessage(data.message || 'Pilot configuration and manual milestones saved.');
          loadData(challengeFilter);
        }}
      />
    </DashboardLayout>
  );
}
