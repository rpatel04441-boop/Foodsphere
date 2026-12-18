import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ReceiptIndianRupee, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCurrency } from '../hooks/useCurrency';
import VegBadge from './VegBadge';

export default function CartDrawer({ open, onClose }) {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { publicSettings } = useAuth();
  const { showToast } = useToast();
  const { formatCurrency } = useCurrency();
  const navigate = useNavigate();

  const [tables, setTables] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [orderType, setOrderType] = useState('DINE_IN');
  const [tableId, setTableId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const loadRefs = async () => {
      try {
        const [tabRes, custRes] = await Promise.all([
          api.get('/tables'),
          api.get('/customers', { params: { size: 100 } }),
        ]);
        const tabList = tabRes.data || [];
        setTables(tabList);
        setCustomers(custRes.data?.content || []);
        if (!tableId) {
          const avail = tabList.find((t) => t.status === 'AVAILABLE') || tabList[0];
          if (avail) setTableId(String(avail.id));
        }
      } catch {
        // handled cleanly if offline
      }
    };
    loadRefs();
  }, [open]);

  if (!open) return null;

  const gstRate = Number(publicSettings?.gst_rate || 5);
  const discPct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
  const discountAmount = (subtotal * discPct) / 100;
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = (taxable * gstRate) / 100;
  const grandTotal = taxable + taxAmount;

  const submitOrder = async (proceedToBilling = false) => {
    if (items.length === 0) return;
    if (orderType === 'DINE_IN' && !tableId) {
      showToast('Please select a dining table for Dine-In orders.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/orders', {
        customerId: customerId ? Number(customerId) : null,
        tableId: tableId ? Number(tableId) : null,
        orderType,
        discountPercent: discPct,
        notes: notes.trim() || null,
        items: items.map((i) => ({ foodItemId: i.foodItemId, quantity: i.quantity })),
      });
      clearCart();
      onClose();
      showToast(`Order ${res.data.orderNumber} created successfully!`, 'success');
      if (proceedToBilling) {
        navigate(`/billing?orderId=${res.data.id}`);
      } else {
        navigate('/orders');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to place order', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-[#101D32]/60 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-[#101D32] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#F59E0B]" />
            <div>
              <h2 className="font-heading text-base font-bold">Order Cart & Checkout</h2>
              <p className="text-[11px] text-slate-300">{items.length} unique dish(es) selected</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#64748B]">
              Your cart is empty. Add dishes from the Food Menu to start an order.
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                {items.map((it) => (
                  <div key={it.foodItemId} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <VegBadge isVeg={it.isVeg} showLabel={false} />
                        <p className="truncate text-sm font-semibold text-[#101D32]">{it.name}</p>
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {formatCurrency(it.price)} × {it.quantity} = <strong className="text-[#101D32]">{formatCurrency(it.price * it.quantity)}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(it.foodItemId, -1)}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 hover:bg-slate-100"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold text-[#101D32]">{it.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(it.foodItemId, 1)}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 hover:bg-slate-100"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(it.foodItemId)}
                        className="ml-1 rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div className="grid grid-cols-3 gap-2">
                  {['DINE_IN', 'TAKEAWAY', 'DELIVERY'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setOrderType(t)}
                      className={`rounded-xl py-2 text-xs font-semibold ${
                        orderType === t ? 'bg-[#101D32] text-white' : 'border border-slate-200 bg-white text-[#64748B]'
                      }`}
                    >
                      {t.replace('_', ' ')}
                    </button>
                  ))}
                </div>

                {orderType === 'DINE_IN' && (
                  <select value={tableId} onChange={(e) => setTableId(e.target.value)} className="input-field">
                    <option value="">Select Table...</option>
                    {tables.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.tableNumber} ({t.floorSection} • {t.status})
                      </option>
                    ))}
                  </select>
                )}

                <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="input-field">
                  <option value="">Walk-in Guest</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.phone})
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-[#64748B]">Discount %</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-[#64748B]">Notes</label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Less spicy, extra..."
                      className="input-field"
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-slate-200 bg-[#F8FAFC] p-5 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#64748B]">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Discount ({discPct}%)</span>
                <span>-{formatCurrency(discountAmount)}</span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>GST ({gstRate}%)</span>
                <span>{formatCurrency(taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-heading text-base font-bold text-[#101D32]">
                <span>Final Total</span>
                <span>{formatCurrency(grandTotal)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitOrder(false)}
                className="btn-primary py-2.5 text-xs"
              >
                <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                Create Order
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitOrder(true)}
                className="btn-accent py-2.5 text-xs"
              >
                <ReceiptIndianRupee className="h-4 w-4" />
                Order & Invoice
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
