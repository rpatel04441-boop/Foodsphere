import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Users, Pencil, Trash2, Utensils } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

export default function TablesPage() {
  const { isManagerOrAdmin } = useAuth();
  const navigate = useNavigate();
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    tableNumber: '',
    seatingCapacity: '4',
    floorSection: 'Main Hall',
    status: 'AVAILABLE',
  });
  const [error, setError] = useState('');

  const loadTables = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tables');
      setTables(res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load restaurant tables');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ tableNumber: '', seatingCapacity: '4', floorSection: 'Main Hall', status: 'AVAILABLE' });
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      tableNumber: t.tableNumber,
      seatingCapacity: String(t.seatingCapacity),
      floorSection: t.floorSection || 'Main Hall',
      status: t.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        tableNumber: form.tableNumber,
        seatingCapacity: Number(form.seatingCapacity),
        floorSection: form.floorSection,
        status: form.status,
      };
      if (editing) {
        await api.put(`/tables/${editing.id}`, payload);
      } else {
        await api.post('/tables', payload);
      }
      setModalOpen(false);
      loadTables();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save table');
    }
  };

  const handleStatusChange = async (t, status) => {
    setError('');
    try {
      await api.patch(`/tables/${t.id}/status`, { status });
      loadTables();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to change table status');
    }
  };

  const handleDelete = async (t) => {
    if (!window.confirm(`Delete table ${t.tableNumber}?`)) return;
    try {
      await api.delete(`/tables/${t.id}`);
      loadTables();
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot delete table');
    }
  };

  const sections = [...new Set(tables.map((t) => t.floorSection || 'Main Hall'))];
  const counts = {
    AVAILABLE: tables.filter((t) => t.status === 'AVAILABLE').length,
    OCCUPIED: tables.filter((t) => t.status === 'OCCUPIED').length,
    RESERVED: tables.filter((t) => t.status === 'RESERVED').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#101D32]">Restaurant Floor Layout & Tables</h1>
          <p className="text-sm text-[#64748B]">
            Interactive floor map showing real-time table availability and active dining tickets
          </p>
        </div>
        {isManagerOrAdmin && (
          <button type="button" onClick={openAdd} className="btn-accent">
            <Plus className="h-4 w-4" />
            Add Table
          </button>
        )}
      </div>

      {/* Legend Strip */}
      <div className="card flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex flex-wrap gap-4 text-xs font-semibold">
          <span className="inline-flex items-center gap-2 text-emerald-700">
            <span className="h-3 w-3 rounded-full bg-emerald-500" />
            Available ({counts.AVAILABLE})
          </span>
          <span className="inline-flex items-center gap-2 text-[#101D32]">
            <span className="h-3 w-3 rounded-full bg-[#101D32]" />
            Occupied ({counts.OCCUPIED})
          </span>
          <span className="inline-flex items-center gap-2 text-sky-700">
            <span className="h-3 w-3 rounded-full bg-sky-500" />
            Reserved ({counts.RESERVED})
          </span>
        </div>
        <span className="text-xs text-[#64748B]">Total Capacity: {tables.reduce((s, t) => s + t.seatingCapacity, 0)} seats</span>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Loading floor plan...</div>
      ) : (
        <div className="space-y-6">
          {sections.map((section) => (
            <div key={section} className="card p-5">
              <h2 className="mb-4 font-heading text-base font-bold text-[#101D32]">{section}</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {tables
                  .filter((t) => (t.floorSection || 'Main Hall') === section)
                  .map((t) => {
                    const cardTheme =
                      t.status === 'OCCUPIED'
                        ? 'border-[#101D32] bg-[#101D32] text-white'
                        : t.status === 'RESERVED'
                        ? 'border-sky-300 bg-sky-50/70 text-[#101D32]'
                        : 'border-emerald-300 bg-emerald-50/50 text-[#101D32]';
                    return (
                      <div key={t.id} className={`rounded-2xl border-2 p-4 transition hover:shadow-md ${cardTheme}`}>
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-heading text-xl font-bold">{t.tableNumber}</h3>
                            <p className={`mt-0.5 inline-flex items-center gap-1 text-xs ${t.status === 'OCCUPIED' ? 'text-slate-300' : 'text-[#64748B]'}`}>
                              <Users className="h-3.5 w-3.5" />
                              {t.seatingCapacity} Guests
                            </p>
                          </div>
                          <StatusBadge status={t.status} />
                        </div>

                        {t.activeOrderNumber && (
                          <div className="mt-3 rounded-lg bg-amber-500/20 px-2.5 py-1.5 text-xs font-semibold text-amber-300">
                            Active Order: {t.activeOrderNumber}
                          </div>
                        )}

                        <div className="mt-4 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigate(`/orders/new?tableId=${t.id}`)}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#F59E0B] px-2.5 py-1.5 text-xs font-bold text-[#101D32] hover:bg-amber-400"
                          >
                            <Utensils className="h-3.5 w-3.5" />
                            Order
                          </button>
                          {t.status !== 'AVAILABLE' && !t.activeOrderId && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(t, 'AVAILABLE')}
                              className="rounded-xl bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-[#101D32] hover:bg-white"
                            >
                              Free
                            </button>
                          )}
                          {isManagerOrAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(t)}
                                className="rounded-xl bg-white/90 p-1.5 text-slate-700 hover:bg-white"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(t)}
                                className="rounded-xl bg-white/90 p-1.5 text-rose-600 hover:bg-white"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Table' : 'Add Restaurant Table'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Table Number</label>
            <input
              type="text"
              required
              value={form.tableNumber}
              onChange={(e) => setForm({ ...form, tableNumber: e.target.value })}
              placeholder="e.g., T-13"
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Seating Capacity</label>
              <input
                type="number"
                min="1"
                max="30"
                required
                value={form.seatingCapacity}
                onChange={(e) => setForm({ ...form, seatingCapacity: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Floor Section</label>
              <select
                value={form.floorSection}
                onChange={(e) => setForm({ ...form, floorSection: e.target.value })}
                className="input-field"
              >
                <option value="Main Hall">Main Hall</option>
                <option value="Window Side">Window Side</option>
                <option value="VIP Lounge">VIP Lounge</option>
                <option value="Patio">Patio</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="input-field"
            >
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="OCCUPIED">OCCUPIED</option>
              <option value="RESERVED">RESERVED</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Table</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
