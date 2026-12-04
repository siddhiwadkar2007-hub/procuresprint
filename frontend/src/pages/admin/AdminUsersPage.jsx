import React, { useEffect, useState } from 'react';
import { UserPlus, CheckCircle2, XCircle, Ban, Eye, Shield, Search } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import api from '../../api/client';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const [profileModal, setProfileModal] = useState(null);
  const [roleModalUser, setRoleModalUser] = useState(null);
  const [newRole, setNewRole] = useState('expert');
  const [expertiseDomain, setExpertiseDomain] = useState('');

  const [expertModal, setExpertModal] = useState(false);
  const [expertForm, setExpertForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    expertise_domain: '',
    organization_name: '',
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const loadUsers = () => {
    setLoading(true);
    api
      .get('/admin/users', { params: { role: roleFilter, status: statusFilter, search } })
      .then((res) => setUsers(res.data.users || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter, statusFilter, search]);

  const handleStatusChange = async (userId, status) => {
    await api.patch(`/admin/users/${userId}/status`, { status });
    setMessage(`Account status updated to "${status}".`);
    loadUsers();
  };

  const openProfile = async (userId) => {
    const res = await api.get(`/admin/users/${userId}`);
    setProfileModal(res.data);
  };

  const openRoleModal = (u) => {
    setRoleModalUser(u);
    setNewRole(u.role);
    setExpertiseDomain(u.expertise_domain || '');
  };

  const handleRoleUpdate = async (e) => {
    e.preventDefault();
    if (!roleModalUser) return;
    await api.patch(`/admin/users/${roleModalUser.id}/role`, {
      role: newRole,
      expertise_domain: expertiseDomain,
    });
    setMessage(`Updated role for ${roleModalUser.name} to "${newRole}".`);
    setRoleModalUser(null);
    loadUsers();
  };

  const handleCreateExpert = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      await api.post('/admin/experts', expertForm);
      setMessage(`Expert account created for ${expertForm.name}.`);
      setExpertModal(false);
      setExpertForm({ name: '', email: '', password: '', phone: '', expertise_domain: '', organization_name: '' });
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create expert account.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <DashboardLayout
      title="User Management"
      subtitle="View Government, Startup, and Expert profiles, approve registrations, activate or block accounts, and manage roles."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, org..."
              className="input-field pl-9 w-56"
            />
          </div>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input-field w-40">
            <option value="All">All Roles</option>
            <option value="government">Government</option>
            <option value="startup">Startup</option>
            <option value="expert">Expert</option>
            <option value="admin">Admin</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-40">
            <option value="All">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Blocked / Suspended</option>
          </select>
        </div>

        <button onClick={() => setExpertModal(true)} className="btn-teal">
          <UserPlus className="h-4 w-4" />
          Provision Expert Account
        </button>
      </div>

      {message && (
        <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {message}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading user directory..." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F2F5F9] text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name / Organization</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#102B4E]">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.organization_name || u.expertise_domain || '—'}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3.5 capitalize font-medium text-[#102B4E]">{u.role}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          onClick={() => openProfile(u.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#102B4E] hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> Profile
                        </button>
                        {u.role !== 'admin' && (
                          <>
                            <button
                              onClick={() => openRoleModal(u)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Shield className="h-3.5 w-3.5 text-[#16A6A0]" /> Role
                            </button>
                            {u.status !== 'active' && (
                              <button
                                onClick={() => handleStatusChange(u.id, 'active')}
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> {u.status === 'pending' ? 'Approve' : 'Activate'}
                              </button>
                            )}
                            {u.status === 'pending' && (
                              <button
                                onClick={() => handleStatusChange(u.id, 'rejected')}
                                className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                              >
                                <XCircle className="h-3.5 w-3.5" /> Reject
                              </button>
                            )}
                            {u.status === 'active' && (
                              <button
                                onClick={() => handleStatusChange(u.id, 'suspended')}
                                className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                              >
                                <Ban className="h-3.5 w-3.5" /> Block
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View User Profile Modal */}
      <Modal
        isOpen={Boolean(profileModal)}
        onClose={() => setProfileModal(null)}
        title={profileModal?.user?.name}
        subtitle={`${profileModal?.user?.role?.toUpperCase()} • ${profileModal?.user?.email}`}
      >
        {profileModal && (
          <div className="space-y-3 text-sm">
            <div className="grid gap-2 sm:grid-cols-2 rounded-xl bg-[#F2F5F9] p-4 text-xs">
              <p><strong>Role:</strong> {profileModal.user.role}</p>
              <p><strong>Status:</strong> {profileModal.user.status}</p>
              <p><strong>Phone:</strong> {profileModal.user.phone || '—'}</p>
              <p><strong>Organization:</strong> {profileModal.user.organization_name || '—'}</p>
              {profileModal.user.expertise_domain && (
                <p className="sm:col-span-2"><strong>Domain:</strong> {profileModal.user.expertise_domain}</p>
              )}
            </div>

            {profileModal.department && (
              <div className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
                <h4 className="font-bold uppercase text-[#102B4E]">Government Department Profile</h4>
                <p><strong>Department:</strong> {profileModal.department.department_name}</p>
                <p><strong>Ministry / Agency:</strong> {profileModal.department.ministry_or_agency}</p>
                <p><strong>Designation:</strong> {profileModal.department.designation || '—'}</p>
                <p><strong>Location:</strong> {profileModal.department.office_location || '—'}</p>
              </div>
            )}

            {profileModal.startup && (
              <div className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
                <h4 className="font-bold uppercase text-[#102B4E]">Startup Profile</h4>
                <p><strong>Startup:</strong> {profileModal.startup.startup_name}</p>
                <p><strong>Industry:</strong> {profileModal.startup.industry_category}</p>
                <p><strong>Founder:</strong> {profileModal.startup.founder_name}</p>
                <p><strong>Technologies:</strong> {profileModal.startup.technologies}</p>
                <p><strong>Skills:</strong> {profileModal.startup.skills_capabilities}</p>
                <p><strong>Description:</strong> {profileModal.startup.description}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Manage Role Modal */}
      <Modal
        isOpen={Boolean(roleModalUser)}
        onClose={() => setRoleModalUser(null)}
        title="Manage User Role & Permissions"
        subtitle={roleModalUser?.email}
        size="sm"
      >
        <form onSubmit={handleRoleUpdate} className="space-y-4">
          <div>
            <label className="label-text">Role *</label>
            <select value={newRole} onChange={(e) => setNewRole(e.target.value)} className="input-field">
              <option value="government">Government</option>
              <option value="startup">Startup</option>
              <option value="expert">Expert</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div>
            <label className="label-text">Expertise / Domain</label>
            <input
              type="text"
              value={expertiseDomain}
              onChange={(e) => setExpertiseDomain(e.target.value)}
              className="input-field"
              placeholder="Optional domain description"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRoleModalUser(null)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn-teal">
              Save Role
            </button>
          </div>
        </form>
      </Modal>

      {/* Provision Expert Modal */}
      <Modal
        isOpen={expertModal}
        onClose={() => setExpertModal(false)}
        title="Provision Authorized Expert Account"
        subtitle="Experts evaluate eligible startups and verify controlled pilot milestones."
        size="md"
      >
        <form onSubmit={handleCreateExpert} className="space-y-4">
          <div>
            <label className="label-text">Expert Full Name *</label>
            <input
              required
              type="text"
              value={expertForm.name}
              onChange={(e) => setExpertForm({ ...expertForm, name: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Email *</label>
            <input
              required
              type="email"
              value={expertForm.email}
              onChange={(e) => setExpertForm({ ...expertForm, email: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Temporary Password *</label>
            <input
              required
              minLength={6}
              type="password"
              value={expertForm.password}
              onChange={(e) => setExpertForm({ ...expertForm, password: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Expertise Domain *</label>
            <input
              required
              type="text"
              value={expertForm.expertise_domain}
              onChange={(e) => setExpertForm({ ...expertForm, expertise_domain: e.target.value })}
              className="input-field"
              placeholder="e.g., Cybersecurity & Cloud Governance"
            />
          </div>
          <div>
            <label className="label-text">Organization / Institution</label>
            <input
              type="text"
              value={expertForm.organization_name}
              onChange={(e) => setExpertForm({ ...expertForm, organization_name: e.target.value })}
              className="input-field"
            />
          </div>

          {error && <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setExpertModal(false)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={creating} className="btn-teal">
              {creating ? 'Creating...' : 'Create Expert'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
