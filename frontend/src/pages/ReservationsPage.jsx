import React, { useEffect, useState } from 'react';
import { Plus, CalendarClock, CheckCircle2, XCircle, UserCheck } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

export default function ReservationsPage() {
  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    tableId: '',
    customerName: '',
    customerPhone: '',
    partySize: '4',
    reservationDate: new Date().toISOString().slice(0, 10),
    reservationTime: '19:30',
    durationMinutes: '90',
    specialRequests: '',
  });

  const loadData = async () => {
    try {
      const params = {};
      if (dateFilter) params.date = dateFilter;
      if (statusFilter) params.status = statusFilter;
      const [resList, tabRes] = await Promise.all([
        api.get('/reservations', { params }),
        api.get('/tables'),
      ]);
      setReservations(resList.data || []);
      setTables(tabRes.data || []);
      if (!form.tableId && tabRes.data?.length) {
        setForm((f) => ({ ...f, tableId: String(tabRes.data[0].id) }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reservations');
    }
  };

  useEffect(() => {
    loadData();
  }, [dateFilter, statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/reservations', {
        ...form,
        tableId: Number(form.tableId),
        partySize: Number(form.partySize),
        durationMinutes: Number(form.durationMinutes),
        reservationTime: form.reservationTime.length === 5 ? `${form.reservationTime}:00` : form.reservationTime,
      });
      setModalOpen(false);
      setForm({ ...form, customerName: '', customerPhone: '', specialRequests: '' });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to book reservation');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/reservations/${id}/status`, { status });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update reservation');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#101D32]">Table Reservations</h1>
          <p className="text-sm text-[#64748B]">Schedule advance bookings with overlap and capacity protection</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-accent">
          <Plus className="h-4 w-4" />
          New Reservation
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="input-field w-44"
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-44">
          <option value="">All Statuses</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="PENDING">PENDING</option>
          <option value="SEATED">SEATED</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
        {(dateFilter || statusFilter) && (
          <button
            type="button"
            onClick={() => {
              setDateFilter('');
              setStatusFilter('');
            }}
            className="btn-secondary text-xs"
          >
            Clear Filters
          </button>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3">Code</th>
                <th className="px-5 py-3">Guest</th>
                <th className="px-5 py-3">Table</th>
                <th className="px-5 py-3">Date & Time</th>
                <th className="px-5 py-3">Party</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reservations.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-semibold text-[#101D32]">{r.reservationCode}</td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-[#1E293B]">{r.customerName}</div>
                    <div className="text-xs text-[#64748B]">{r.customerPhone}</div>
                  </td>
                  <td className="px-5 py-3.5 text-xs font-semibold text-[#101D32]">
                    {r.tableNumber} ({r.floorSection})
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#64748B]">
                    <div className="inline-flex items-center gap-1 font-medium text-[#1E293B]">
                      <CalendarClock className="h-3.5 w-3.5 text-[#F59E0B]" />
                      {r.reservationDate} • {String(r.reservationTime).slice(0, 5)}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs font-medium">{r.partySize} guests</td>
                  <td className="px-5 py-3.5"><StatusBadge status={r.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex justify-end gap-1.5">
                      {(r.status === 'CONFIRMED' || r.status === 'PENDING') && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateStatus(r.id, 'SEATED')}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#101D32] px-2.5 py-1.5 text-xs font-semibold text-white"
                          >
                            <UserCheck className="h-3.5 w-3.5 text-[#F59E0B]" />
                            Seat
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatus(r.id, 'CANCELLED')}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Cancel"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      {r.status === 'SEATED' && (
                        <button
                          type="button"
                          onClick={() => updateStatus(r.id, 'COMPLETED')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Complete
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Book Table Reservation">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Guest Name</label>
              <input
                type="text"
                required
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Phone</label>
              <input
                type="text"
                required
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Table</label>
              <select
                value={form.tableId}
                onChange={(e) => setForm({ ...form, tableId: e.target.value })}
                className="input-field"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.tableNumber} ({t.seatingCapacity} seats - {t.floorSection})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Party Size</label>
              <input
                type="number"
                min="1"
                required
                value={form.partySize}
                onChange={(e) => setForm({ ...form, partySize: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Date</label>
              <input
                type="date"
                required
                value={form.reservationDate}
                onChange={(e) => setForm({ ...form, reservationDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Time</label>
              <input
                type="time"
                required
                value={form.reservationTime}
                onChange={(e) => setForm({ ...form, reservationTime: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Special Requests</label>
            <input
              type="text"
              value={form.specialRequests}
              onChange={(e) => setForm({ ...form, specialRequests: e.target.value })}
              placeholder="Birthday table, high chair..."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Confirm Booking</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
