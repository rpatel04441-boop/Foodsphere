import React, { useState } from 'react';
import { Save, KeyRound, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await api.put('/auth/profile', profile);
      await refreshProfile();
      setMsg('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update profile');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await api.post('/auth/change-password', pwd);
      setPwd({ currentPassword: '', newPassword: '' });
      setMsg('Password changed successfully.');
    } catch (err) {
      setError(err.response?.data?.validationErrors?.newPassword || err.response?.data?.message || 'Password update failed');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#101D32]">User Profile & Security</h1>
        <p className="text-sm text-[#64748B]">Manage your account information and update your password</p>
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

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <form onSubmit={handleProfileSave} className="card space-y-4 p-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#101D32] font-heading text-xl font-bold text-[#F59E0B]">
              {(user?.fullName || 'U')[0].toUpperCase()}
            </div>
            <div>
              <p className="font-heading text-base font-bold text-[#101D32]">{user?.username}</p>
              <p className="text-xs font-semibold text-emerald-600">{(user?.role || '').replace('ROLE_', '')}</p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Full Name</label>
            <input type="text" required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Email</label>
            <input type="email" required value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Phone</label>
            <input type="text" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="input-field" />
          </div>
          <button type="submit" className="btn-primary">
            <Save className="h-4 w-4" />
            Update Profile
          </button>
        </form>

        <form onSubmit={handlePasswordChange} className="card space-y-4 p-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <KeyRound className="h-5 w-5 text-[#F59E0B]" />
            <h2 className="font-heading text-base font-bold text-[#101D32]">Change Password</h2>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Current Password</label>
            <input type="password" required value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">New Strong Password</label>
            <input type="password" required value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} className="input-field" />
            <p className="mt-1.5 text-[11px] text-[#64748B]">
              Must include 8+ characters, uppercase, lowercase, number, and special symbol.
            </p>
          </div>
          <button type="submit" className="btn-accent">Update Password</button>
        </form>
      </div>
    </div>
  );
}
