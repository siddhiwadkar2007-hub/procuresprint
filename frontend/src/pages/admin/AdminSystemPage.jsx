import React, { useEffect, useState } from 'react';
import { Tags, Bell, History, Plus, Download, Edit3 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import api from '../../api/client';

export default function AdminSystemPage() {
  const [tab, setTab] = useState('categories');
  const [categories, setCategories] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const [catModal, setCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', description: '', suggested_technologies: '', is_active: true });

  const loadAll = () => {
    setLoading(true);
    Promise.all([
      api.get('/admin/categories'),
      api.get('/admin/system-notifications'),
      api.get('/admin/audit-logs', { params: { limit: 150 } }),
    ])
      .then(([catRes, notRes, logRes]) => {
        setCategories(catRes.data.categories || []);
        setNotifications(notRes.data.notifications || []);
        setLogs(logRes.data.logs || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCatModal = (cat = null) => {
    setEditingCat(cat);
    setCatForm(
      cat
        ? {
            name: cat.name,
            description: cat.description || '',
            suggested_technologies: cat.suggested_technologies,
            is_active: Boolean(cat.is_active),
          }
        : { name: '', description: '', suggested_technologies: '', is_active: true }
    );
    setCatModal(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (editingCat) {
      await api.put(`/admin/categories/${editingCat.id}`, catForm);
      setMessage('Category updated.');
    } else {
      await api.post('/admin/categories', catForm);
      setMessage('Category added.');
    }
    setCatModal(false);
    loadAll();
  };

  const toggleCategory = async (cat) => {
    await api.put(`/admin/categories/${cat.id}`, { is_active: !cat.is_active });
    setMessage(`Category "${cat.name}" ${!cat.is_active ? 'activated' : 'deactivated'}.`);
    loadAll();
  };

  const downloadActivityCsv = () => {
    const header = ['ID', 'Timestamp', 'User', 'Role', 'Action', 'Entity', 'Details'];
    const rows = logs.map((l) => [
      l.id,
      new Date(l.created_at).toISOString(),
      `"${(l.user_name || 'System').replace(/"/g, '""')}"`,
      l.user_role || '',
      l.action,
      `${l.entity_type}#${l.entity_id || ''}`,
      `"${String(l.details || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `procuresprint-activity-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout
      title="System Management"
      subtitle="Manage platform categories & technology fields, view system-wide notifications, and export activity logs."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'categories', label: `Categories & Tech (${categories.length})`, icon: Tags },
            { id: 'notifications', label: `System Notifications (${notifications.length})`, icon: Bell },
            { id: 'logs', label: `Activity Logs & Reports (${logs.length})`, icon: History },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'bg-[#102B4E] text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'categories' && (
          <button onClick={() => openCatModal(null)} className="btn-teal py-2 px-3.5 text-xs">
            <Plus className="h-4 w-4" /> Add Category
          </button>
        )}
        {tab === 'logs' && (
          <button onClick={downloadActivityCsv} className="btn-outline py-2 px-3.5 text-xs">
            <Download className="h-4 w-4" /> Export CSV Report
          </button>
        )}
      </div>

      {message && (
        <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {message}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading system settings..." />
      ) : tab === 'categories' ? (
        <div className="grid gap-4 md:grid-cols-2">
          {categories.map((cat) => (
            <div key={cat.id} className="card p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#102B4E]">{cat.name}</h3>
                  <StatusBadge status={cat.is_active ? 'active' : 'suspended'} />
                </div>
                {cat.description && <p className="mt-1 text-xs text-slate-600">{cat.description}</p>}
                <p className="mt-2 text-xs text-slate-700">
                  <strong>Technology Fields:</strong> {cat.suggested_technologies}
                </p>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button onClick={() => openCatModal(cat)} className="btn-outline py-1.5 px-3 text-xs">
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button onClick={() => toggleCategory(cat)} className="btn-outline py-1.5 px-3 text-xs">
                  {cat.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'notifications' ? (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div key={n.id} className="card p-4 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#102B4E]">{n.title}</span>
                <span className="text-xs text-slate-500">
                  To: <strong>{n.recipient_name}</strong> ({n.recipient_role}) •{' '}
                  {new Date(n.created_at).toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-slate-600">{n.message}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F2F5F9] text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Action</th>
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
                    <td className="px-4 py-3 text-slate-700">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={catModal}
        onClose={() => setCatModal(false)}
        title={editingCat ? 'Edit Platform Category' : 'Add Platform Category'}
        size="md"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="label-text">Category Name *</label>
            <input
              required
              type="text"
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              className="input-field"
              placeholder="e.g., Public Safety & Emergency Response"
            />
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea
              rows={2}
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Technology Fields (comma-separated) *</label>
            <textarea
              required
              rows={2}
              value={catForm.suggested_technologies}
              onChange={(e) => setCatForm({ ...catForm, suggested_technologies: e.target.value })}
              className="input-field"
              placeholder="Edge AI, GIS, Drone Telemetry, Node.js"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCatModal(false)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn-teal">
              Save Category
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
