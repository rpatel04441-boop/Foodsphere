import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, UserCog, IndianRupee } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../hooks/useCurrency';
import StatusBadge from '../components/StatusBadge';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';

export default function StaffPage() {
  const { isAdmin } = useAuth();
  const { formatCurrency } = useCurrency();
  const [staff, setStaff] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    jobRole: 'Steward',
    email: '',
    phone: '',
    address: '',
    salary: '25000',
    hireDate: new Date().toISOString().slice(0, 10),
    employmentStatus: 'ACTIVE',
    shift: 'FULL_DAY',
  });

  const loadStaff = async () => {
    try {
      const res = await api.get('/staff', { params: { size: 100 } });
      setStaff(res.data?.content || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Access denied or failed to load staff');
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const openModal = (emp = null) => {
    setEditing(emp);
    setForm(
      emp
        ? {
            fullName: emp.fullName,
            jobRole: emp.jobRole,
            email: emp.email,
            phone: emp.phone,
            address: emp.address || '',
            salary: String(emp.salary),
            hireDate: emp.hireDate,
            employmentStatus: emp.employmentStatus,
            shift: emp.shift,
          }
        : {
            fullName: '',
            jobRole: 'Steward',
            email: '',
            phone: '',
            address: '',
            salary: '25000',
            hireDate: new Date().toISOString().slice(0, 10),
            employmentStatus: 'ACTIVE',
            shift: 'FULL_DAY',
          }
    );
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = { ...form, salary: Number(form.salary) };
      if (editing) {
        await api.put(`/staff/${editing.id}`, payload);
      } else {
        await api.post('/staff', payload);
      }
      setModalOpen(false);
      loadStaff();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save employee record');
    }
  };

  const handleDelete = async (emp) => {
    if (!window.confirm(`Remove employee "${emp.fullName}"?`)) return;
    try {
      await api.delete(`/staff/${emp.id}`);
      loadStaff();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed (Admin only)');
    }
  };

  const totalPayroll = staff
    .filter((s) => s.employmentStatus === 'ACTIVE')
    .reduce((sum, s) => sum + Number(s.salary || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#101D32]">Staff & Payroll Management</h1>
          <p className="text-sm text-[#64748B]">Protected HR records accessible exclusively to Admin and Manager roles</p>
        </div>
        <button type="button" onClick={() => openModal(null)} className="btn-accent">
          <Plus className="h-4 w-4" />
          Add Employee
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Total Employees" value={staff.length} icon={UserCog} accent="navy" />
        <StatCard
          title="Active Staff"
          value={staff.filter((s) => s.employmentStatus === 'ACTIVE').length}
          icon={UserCog}
          accent="green"
        />
        <StatCard
          title="Monthly Active Payroll"
          value={formatCurrency(totalPayroll)}
          icon={IndianRupee}
          accent="orange"
        />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3">Code</th>
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Job Role & Shift</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Salary</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-semibold text-[#101D32]">{emp.employeeCode}</td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-[#1E293B]">{emp.fullName}</div>
                    <div className="text-xs text-[#64748B]">{emp.email} • {emp.phone}</div>
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    <div className="font-semibold text-[#101D32]">{emp.jobRole}</div>
                    <div className="text-[#64748B]">{emp.shift}</div>
                  </td>
                  <td className="px-5 py-3.5"><StatusBadge status={emp.employmentStatus} /></td>
                  <td className="px-5 py-3.5 text-right font-bold text-[#101D32]">
                    {formatCurrency(emp.salary)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex justify-end gap-1.5">
                      <button type="button" onClick={() => openModal(emp)} className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {isAdmin && (
                        <button type="button" onClick={() => handleDelete(emp)} className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Employee' : 'Add Employee'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <input type="text" required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-field" />
            <input type="text" required placeholder="Job Role (Chef, Steward...)" value={form.jobRole} onChange={(e) => setForm({ ...form, jobRole: e.target.value })} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
            <input type="text" required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input type="number" step="0.01" min="0" required placeholder="Salary" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} className="input-field" />
            <input type="date" required value={form.hireDate} onChange={(e) => setForm({ ...form, hireDate: e.target.value })} className="input-field" />
            <select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} className="input-field">
              <option value="FULL_DAY">FULL_DAY</option>
              <option value="MORNING">MORNING</option>
              <option value="EVENING">EVENING</option>
            </select>
          </div>
          <select value={form.employmentStatus} onChange={(e) => setForm({ ...form, employmentStatus: e.target.value })} className="input-field">
            <option value="ACTIVE">ACTIVE</option>
            <option value="ON_LEAVE">ON_LEAVE</option>
            <option value="TERMINATED">TERMINATED</option>
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Staff Record</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
