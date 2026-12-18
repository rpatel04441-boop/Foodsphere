import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Search, Eye, ReceiptIndianRupee, ArrowRightCircle } from 'lucide-react';
import api from '../services/api';
import { useCurrency } from '../hooks/useCurrency';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

const STATUSES = ['ALL', 'PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED', 'COMPLETED', 'CANCELLED'];
const NEXT_STATUS = {
  PENDING: 'CONFIRMED',
  CONFIRMED: 'PREPARING',
  PREPARING: 'READY',
  READY: 'SERVED',
  SERVED: 'COMPLETED',
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [error, setError] = useState('');
  const { formatCurrency } = useCurrency();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { size: 60 };
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/orders', { params });
      setOrders(res.data?.content || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter]);

  const handleStatusChange = async (orderId, nextStatus) => {
    if (updatingOrderId === orderId) return;
    setError('');
    setUpdatingOrderId(orderId);
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      showToast(`Order status updated to ${nextStatus}`, 'success');
      await loadOrders();
      if (selectedOrder?.id === orderId) {
        const refreshed = await api.get(`/orders/${orderId}`);
        setSelectedOrder(refreshed.data);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update order status';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const activeCount = orders.filter((o) => !['COMPLETED', 'CANCELLED'].includes(o.status)).length;
  const unpaidCount = orders.filter((o) => !o.paid && o.status !== 'CANCELLED').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#101D32]">Orders & Kitchen Queue</h1>
          <p className="text-sm text-[#64748B]">
            {activeCount} active kitchen ticket(s) • {unpaidCount} awaiting POS settlement
          </p>
        </div>
        <button type="button" onClick={() => navigate('/orders/new')} className="btn-accent">
          <PlusCircle className="h-4 w-4" />
          Create New Order
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <div className="card space-y-3.5 p-4">
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st ? 'bg-[#101D32] text-white' : 'bg-slate-100 text-[#64748B] hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadOrders();
          }}
          className="flex gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order number or kitchen notes..."
              className="input-field pl-10"
            />
          </div>
          <button type="submit" className="btn-primary">Search</button>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Type / Table</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Billing</th>
                <th className="px-4 py-3 text-right">Grand Total</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-[#64748B]">Loading orders...</td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-[#64748B]">No orders found.</td>
                </tr>
              ) : (
                orders.map((ord) => {
                  const next = NEXT_STATUS[ord.status];
                  return (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-[#101D32]">{ord.orderNumber}</td>
                      <td className="px-4 py-3 text-xs text-[#64748B]">
                        <div className="font-semibold text-[#1E293B]">{ord.orderType}</div>
                        <div>{ord.tableNumber ? `Table ${ord.tableNumber}` : 'Counter'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#1E293B]">{ord.customerName}</td>
                      <td className="px-4 py-3 text-xs text-[#64748B]">
                        {ord.items?.reduce((s, i) => s + i.quantity, 0)} items
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={ord.status} /></td>
                      <td className="px-4 py-3">
                        {ord.paid ? (
                          <StatusBadge status="PAID" />
                        ) : (
                          <span className="text-xs font-semibold text-amber-600">Unpaid</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#101D32]">
                        {formatCurrency(ord.grandTotal)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {next && (
                            <button
                              type="button"
                              disabled={updatingOrderId === ord.id}
                              onClick={() => handleStatusChange(ord.id, next)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#101D32] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1A2C4A] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <ArrowRightCircle className="h-3.5 w-3.5 text-[#F59E0B]" />
                              {next}
                            </button>
                          )}
                          {!ord.paid && ord.status !== 'CANCELLED' && (
                            <button
                              type="button"
                              onClick={() => navigate(`/billing?orderId=${ord.id}`)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#F59E0B] px-2.5 py-1.5 text-xs font-semibold text-[#101D32] hover:bg-amber-400"
                            >
                              <ReceiptIndianRupee className="h-3.5 w-3.5" />
                              Bill
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.orderNumber || ''}`}
        maxWidth="max-w-2xl"
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-4">
              <div>
                <p className="text-[#64748B]">Status</p>
                <div className="mt-1"><StatusBadge status={selectedOrder.status} /></div>
              </div>
              <div>
                <p className="text-[#64748B]">Customer</p>
                <p className="mt-1 font-semibold text-[#101D32]">{selectedOrder.customerName}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Table / Type</p>
                <p className="mt-1 font-semibold text-[#101D32]">
                  {selectedOrder.tableNumber || selectedOrder.orderType}
                </p>
              </div>
              <div>
                <p className="text-[#64748B]">Inventory Sync</p>
                <p className="mt-1 font-semibold text-[#101D32]">
                  {selectedOrder.inventoryDeducted ? 'Deducted' : 'On Completion'}
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {selectedOrder.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-[#101D32]">{item.itemName}</p>
                    <p className="text-xs text-[#64748B]">
                      {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                  <p className="font-semibold text-[#101D32]">{formatCurrency(item.lineTotal)}</p>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between text-[#64748B]">
                <span>Subtotal</span>
                <span>{formatCurrency(selectedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Discount ({selectedOrder.discountPercent}%)</span>
                <span>-{formatCurrency(selectedOrder.discountAmount)}</span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>GST ({selectedOrder.taxRate}%)</span>
                <span>{formatCurrency(selectedOrder.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-heading text-base font-bold text-[#101D32]">
                <span>Grand Total</span>
                <span>{formatCurrency(selectedOrder.grandTotal)}</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              {!selectedOrder.paid && selectedOrder.status !== 'CANCELLED' && selectedOrder.status !== 'COMPLETED' && (
                <button
                  type="button"
                  onClick={() => handleStatusChange(selectedOrder.id, 'CANCELLED')}
                  className="rounded-xl border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Cancel Order
                </button>
              )}
              <div className="ml-auto flex gap-2">
                {!selectedOrder.paid && selectedOrder.status !== 'CANCELLED' && (
                  <button
                    type="button"
                    onClick={() => navigate(`/billing?orderId=${selectedOrder.id}`)}
                    className="btn-accent text-xs"
                  >
                    Proceed to POS Billing
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
