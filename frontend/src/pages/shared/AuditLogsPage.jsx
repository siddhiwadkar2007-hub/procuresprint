import React, { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../api/client';

const ACTIONS = [
  'All',
  'CHALLENGE_PUBLISHED',
  'PROPOSAL_SUBMITTED',
  'EXPERT_EVALUATION_SUBMITTED',
  'STARTUP_SELECTED',
  'PILOT_CREATED',
  'EVIDENCE_SUBMITTED',
  'EVIDENCE_VERIFIED',
  'KPI_VALIDATED',
  'SCALE_UP_DECISION_RECORDED',
];

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [action, setAction] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/audit-logs', { params: { action } })
      .then((res) => setLogs(res.data.logs || []))
      .finally(() => setLoading(false));
  }, [action]);

  return (
    <DashboardLayout
      title="Audit & Activity Trail"
      subtitle="Chronological governance record of challenges, evaluations, pilots, KPI validations, and scale-up decisions."
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <select value={action} onChange={(e) => setAction(e.target.value)} className="input-field w-72">
          {ACTIONS.map((a) => (
            <option key={a} value={a}>
              {a === 'All' ? 'All Activity Events' : a}
            </option>
          ))}
        </select>
        <span className="text-xs font-medium text-slate-500">Showing {logs.length} event(s)</span>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading audit log records..." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F2F5F9] text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#102B4E]">{log.user_name || 'System'}</td>
                    <td className="px-4 py-3 capitalize text-xs text-slate-600">{log.user_role}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-[#102B4E]/10 px-2 py-0.5 text-[11px] font-semibold text-[#102B4E]">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {log.entity_type} {log.entity_id ? `#${log.entity_id}` : ''}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
