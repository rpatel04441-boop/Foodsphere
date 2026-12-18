import React, { useEffect, useState } from 'react';
import { Save, UserPlus, Shield, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function SettingsPage() {
  const { refreshProfile } = useAuth();
  const [settings, setSettings] = useState({});
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [newUser, setNewUser] = useState({
    username: '',
    email: '',
    fullName: '',
    phone: '',
    password: '',
    role: 'STAFF',
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadSettings = async () => {
    try {
      const [sRes, uRes, aRes] = await Promise.all([
        api.get('/settings'),
        api.get('/auth/users'),
        api.get('/audit-logs', { params: { size: 15 } }),
      ]);
      setSettings(sRes.data || {});
      setUsers(uRes.data || []);
      setAuditLogs(aRes.data?.content || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Admin privileges required');
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await api.put('/settings', { settings });
      await refreshProfile();
      setMsg('Restaurant settings & GST rate saved successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save settings');
    }
  };

  const handleRegisterUser = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await api.post('/auth/register', newUser);
      setMsg(`User "${newUser.username}" provisioned with ${newUser.role} access.`);
      setNewUser({ username: '', email: '', fullName: '', phone: '', password: '', role: 'STAFF' });
      loadSettings();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.validationErrors?.password || 'Registration failed');
    }
  };

  const toggleUser = async (id) => {
    setError('');
    try {
      await api.patch(`/auth/users/${id}/toggle`);
      loadSettings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to toggle user status');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#101D32]">System Settings & Access Control</h1>
        <p className="text-sm text-[#64748B]">Configure GST billing tax rate, restaurant profile, user accounts, and audit logs</p>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <form onSubmit={handleSaveSettings} className="card space-y-4 p-6">
          <h2 className="font-heading text-lg font-bold text-[#101D32]">Restaurant & GST Billing Config</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Restaurant Name</label>
              <input
                type="text"
                value={settings.restaurant_name || ''}
                onChange={(e) => setSettings({ ...settings, restaurant_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Configurable GST Rate (%)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="50"
                value={settings.gst_rate || '5.00'}
                onChange={(e) => setSettings({ ...settings, gst_rate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">GSTIN</label>
              <input
                type="text"
                value={settings.restaurant_gstin || ''}
                onChange={(e) => setSettings({ ...settings, restaurant_gstin: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Phone</label>
              <input
                type="text"
                value={settings.restaurant_phone || ''}
                onChange={(e) => setSettings({ ...settings, restaurant_phone: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Address</label>
            <input
              type="text"
              value={settings.restaurant_address || ''}
              onChange={(e) => setSettings({ ...settings, restaurant_address: e.target.value })}
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-primary">
            <Save className="h-4 w-4" />
            Save Configuration
          </button>
        </form>

        <form onSubmit={handleRegisterUser} className="card space-y-4 p-6">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-[#F59E0B]" />
            <h2 className="font-heading text-lg font-bold text-[#101D32]">Authorize New User Account</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="text" required placeholder="Username" value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} className="input-field" />
            <input type="text" required placeholder="Full Name" value={newUser.fullName} onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="email" required placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className="input-field" />
            <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className="input-field">
              <option value="STAFF">STAFF</option>
              <option value="MANAGER">MANAGER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>
          <input
            type="password"
            required
            placeholder="Strong Password (8+ chars, Upper, Lower, Digit, Symbol)"
            value={newUser.password}
            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            className="input-field"
          />
          <button type="submit" className="btn-accent">Create Authorized User</button>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <Shield className="h-5 w-5 text-[#101D32]" />
          <h2 className="font-heading text-base font-bold text-[#101D32]">Registered Portal Users</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3">Username</th>
                <th className="px-5 py-3">Full Name</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3 font-semibold text-[#101D32]">{u.username}</td>
                  <td className="px-5 py-3 text-xs text-[#64748B]">{u.fullName} ({u.email})</td>
                  <td className="px-5 py-3 text-xs font-bold text-[#101D32]">{u.role.replace('ROLE_', '')}</td>
                  <td className="px-5 py-3"><StatusBadge status={u.isActive ? 'ACTIVE' : 'CANCELLED'} /></td>
                  <td className="px-5 py-3 text-right">
                    <button type="button" onClick={() => toggleUser(u.id)} className="btn-secondary py-1 text-xs">
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="font-heading text-base font-bold text-[#101D32]">Recent Security Audit Logs</h2>
        </div>
        <div className="divide-y divide-slate-100 px-6 py-2 text-xs">
          {auditLogs.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <span className="font-bold text-[#101D32]">{a.username}</span> •{' '}
                <span className="font-semibold text-[#F59E0B]">{a.action}</span> ({a.entityType})
                <span className="ml-2 text-[#64748B]">{a.details}</span>
              </div>
              <span className="text-slate-400">{String(a.createdAt).replace('T', ' ').slice(0, 19)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
