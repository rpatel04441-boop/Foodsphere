import React, { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Award, History, Users, IndianRupee } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCurrency } from '../hooks/useCurrency';
import StatusBadge from '../components/StatusBadge';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';

export default function CustomersPage() {
  const { isManagerOrAdmin } = useAuth();
  const { showToast } = useToast();
  const { formatCurrency } = useCurrency();

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [historyModal, setHistoryModal] = useState(null);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', address: '', notes: '' });
  const [error, setError] = useState('');

  const loadCustomers = async () => {
    try {
      const res = await api.get('/customers', { params: { search: search.trim() || undefined, size: 100 } });
      setCustomers(res.data?.content || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load customers');
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const openModal = (cust = null) => {
    setEditing(cust);
    setForm(
      cust
        ? {
            fullName: cust.fullName,
            phone: cust.phone,
            email: cust.email || '',
            address: cust.address || '',
            notes: cust.notes || '',
          }
        : { fullName: '', phone: '', email: '', address: '', notes: '' }
    );
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await api.put(`/customers/${editing.id}`, form);
        showToast(`Updated customer ${form.fullName}`, 'success');
      } else {
        await api.post('/customers', form);
        showToast(`Added customer ${form.fullName}`, 'success');
      }
      setModalOpen(false);
      loadCustomers();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save customer');
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete customer "${c.fullName}"?`)) return;
    try {
      await api.delete(`/customers/${c.id}`);
      showToast(`Removed ${c.fullName}`, 'info');
      loadCustomers();
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot delete customer with order records');
    }
  };

  const openHistory = async (cust) => {
    setHistoryModal(cust);
    try {
      const res = await api.get(`/customers/${cust.id}/orders`);
      setOrders(res.data || []);
    } catch {
      setOrders([]);
    }
  };

  const totalSpent = customers.reduce((s, c) => s + Number(c.totalSpent || 0), 0);
  const totalPoints = customers.reduce((s, c) => s + Number(c.loyaltyPoints || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#101D32]">Customers & Loyalty CRM</h1>
          <p className="text-sm text-[#64748B]">Track guest dining history, cumulative spend, and loyalty points</p>
        </div>
        <button type="button" onClick={() => openModal(null)} className="btn-accent">
          <Plus className="h-4 w-4" />
          Add Customer
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Registered Guests" value={customers.length} icon={Users} accent="navy" />
        <StatCard title="Cumulative Loyalty Revenue" value={formatCurrency(totalSpent)} icon={IndianRupee} accent="green" />
        <StatCard title="Loyalty Points Active" value={`${totalPoints} pts`} icon={Award} accent="orange" />
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadCustomers();
        }}
        className="card flex gap-3 p-4"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, or email..."
            className="input-field pl-10"
          />
        </div>
        <button type="submit" className="btn-primary">Search</button>
      </form>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Contact</th>
                <th className="px-5 py-3 text-center">Orders</th>
                <th className="px-5 py-3 text-right">Total Spent</th>
                <th className="px-5 py-3 text-right">Loyalty Points</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-[#101D32]">{c.fullName}</div>
                    <div className="text-xs text-[#64748B]">{c.notes}</div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#64748B]">
                    <div className="font-medium text-[#1E293B]">{c.phone}</div>
                    <div>{c.email || 'No email'}</div>
                  </td>
                  <td className="px-5 py-3.5 text-center font-semibold">{c.totalOrders}</td>
                  <td className="px-5 py-3.5 text-right font-bold text-[#101D32]">
                    {formatCurrency(c.totalSpent)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                      <Award className="h-3.5 w-3.5" />
                      {c.loyaltyPoints} pts
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openHistory(c)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100"
                      >
                        <History className="mr-1 inline h-3.5 w-3.5" />
                        Orders
                      </button>
                      <button
                        type="button"
                        onClick={() => openModal(c)}
                        className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {isManagerOrAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        >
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Customer' : 'Add Customer'}>
        <form onSubmit={handleSave} className="space-y-4">
          <input type="text" required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-field" />
          <div className="grid grid-cols-2 gap-3">
            <input type="text" required placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
            <input type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
          </div>
          <input type="text" placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" />
          <input type="text" placeholder="Preferences / Allergy Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-field" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Customer</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(historyModal)} onClose={() => setHistoryModal(null)} title={`Order History: ${historyModal?.fullName || ''}`} maxWidth="max-w-2xl">
        <div className="space-y-3">
          {orders.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#64748B]">No orders placed yet.</p>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm">
                <div>
                  <p className="font-semibold text-[#101D32]">{o.orderNumber}</p>
                  <p className="text-xs text-[#64748B]">
                    {o.items?.map((i) => `${i.quantity}× ${i.itemName}`).join(', ')}
                  </p>
                </div>
                <div className="text-right">
                  <StatusBadge status={o.status} />
                  <p className="mt-1 font-bold text-[#101D32]">{formatCurrency(o.grandTotal)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
