import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CreditCard, Smartphone, Banknote, Printer, FileDown, CheckCircle2, Search } from 'lucide-react';
import api, { downloadBlob } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCurrency } from '../hooks/useCurrency';
import BrandLogo from '../components/BrandLogo';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

const createIdempotencyKey = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `pay-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export default function BillingPage() {
  const [searchParams] = useSearchParams();
  const initialOrderId = searchParams.get('orderId') || '';

  const { publicSettings } = useAuth();
  const { showToast } = useToast();
  const { formatCurrency } = useCurrency();

  const [unpaidOrders, setUnpaidOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [historySearch, setHistorySearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState(initialOrderId);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [discountPercent, setDiscountPercent] = useState('');
  const [reference, setReference] = useState('');
  const [receiptModal, setReceiptModal] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [downloadingPaymentId, setDownloadingPaymentId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isMountedRef = useRef(true);
  const loadPromiseRef = useRef(null);
  const checkoutInFlightRef = useRef(false);
  const downloadInFlightRef = useRef(false);
  const idempotencyKeyByOrderRef = useRef({});

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadBilling = async ({ force = false } = {}) => {
    if (!force && loadPromiseRef.current) {
      return loadPromiseRef.current;
    }
    const requestPromise = (async () => {
      try {
        const [ordRes, payRes] = await Promise.all([
          api.get('/orders', { params: { size: 100 } }),
          api.get('/payments', { params: { size: 60 } }),
        ]);
        if (!isMountedRef.current) return;
        const openOrders = (ordRes.data?.content || []).filter(
          (o) => !o.paid && o.status !== 'CANCELLED'
        );
        setUnpaidOrders(openOrders);
        setPayments(payRes.data?.content || []);
        setSelectedOrderId((prev) => {
          if (initialOrderId && openOrders.some((o) => String(o.id) === initialOrderId)) {
            return initialOrderId;
          }
          if (prev && openOrders.some((o) => String(o.id) === String(prev))) {
            return String(prev);
          }
          return openOrders.length > 0 ? String(openOrders[0].id) : '';
        });
      } catch (err) {
        if (!isMountedRef.current) return;
        setError(err.response?.data?.message || 'Failed to load billing records');
      } finally {
        if (loadPromiseRef.current === requestPromise) {
          loadPromiseRef.current = null;
        }
      }
    })();
    loadPromiseRef.current = requestPromise;
    return requestPromise;
  };

  useEffect(() => {
    loadBilling();
  }, []);

  useEffect(() => {
    if (initialOrderId && unpaidOrders.some((o) => String(o.id) === initialOrderId)) {
      setSelectedOrderId(initialOrderId);
    }
  }, [initialOrderId, unpaidOrders]);

  const filteredPayments = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter(
      (p) =>
        p.invoiceNumber.toLowerCase().includes(q) ||
        p.orderNumber.toLowerCase().includes(q) ||
        (p.customerName || '').toLowerCase().includes(q)
    );
  }, [payments, historySearch]);

  const selectedOrder = unpaidOrders.find((o) => String(o.id) === String(selectedOrderId));

  const previewTotals = (() => {
    if (!selectedOrder) return null;
    const sub = Number(selectedOrder.subtotal);
    const pct = discountPercent !== '' ? Number(discountPercent) : Number(selectedOrder.discountPercent || 0);
    const disc = (sub * Math.min(100, Math.max(0, pct))) / 100;
    const taxRate = Number(publicSettings?.gst_rate || selectedOrder.taxRate || 5);
    const taxable = Math.max(0, sub - disc);
    const tax = (taxable * taxRate) / 100;
    return { subtotal: sub, discountPercent: pct, discountAmount: disc, taxRate, taxAmount: tax, grandTotal: taxable + tax };
  })();

  const postPaymentWithSafeRetry = async (payload, orderKey) => {
    try {
      return await api.post('/payments', payload, {
        headers: { 'Idempotency-Key': orderKey },
      });
    } catch (err) {
      const isTransient = !err.response || err.code === 'ECONNABORTED' || err.response.status >= 500;
      if (!isTransient) throw err;
      return await api.post('/payments', payload, {
        headers: { 'Idempotency-Key': orderKey },
      });
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!selectedOrder || processing || checkoutInFlightRef.current) return;

    const targetOrder = selectedOrder;
    const orderKey = idempotencyKeyByOrderRef.current[targetOrder.id] || createIdempotencyKey();
    idempotencyKeyByOrderRef.current[targetOrder.id] = orderKey;

    checkoutInFlightRef.current = true;
    setError('');
    setSuccess('');
    setProcessing(true);

    try {
      const payload = {
        orderId: targetOrder.id,
        paymentMethod,
        transactionReference: reference.trim() || null,
        idempotencyKey: orderKey,
      };
      if (discountPercent !== '') {
        payload.discountPercent = Number(discountPercent);
      }
      const res = await postPaymentWithSafeRetry(payload, orderKey);
      delete idempotencyKeyByOrderRef.current[targetOrder.id];
      if (!isMountedRef.current) return;

      setSuccess(`Invoice ${res.data.invoiceNumber} settled successfully!`);
      showToast(`Settled ${res.data.invoiceNumber} (${formatCurrency(res.data.amountPaid)})`, 'success');
      setReference('');
      setDiscountPercent('');
      setSelectedOrderId('');
      await loadBilling({ force: true });
      if (isMountedRef.current) {
        setReceiptModal({ payment: res.data, order: targetOrder });
      }
    } catch (err) {
      if (err.response?.status === 409) {
        delete idempotencyKeyByOrderRef.current[targetOrder.id];
        await loadBilling({ force: true });
      }
      if (!isMountedRef.current) return;
      const msg = err.response?.data?.message || 'Payment settlement failed';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      checkoutInFlightRef.current = false;
      if (isMountedRef.current) {
        setProcessing(false);
      }
    }
  };

  const handleDownloadPdf = async (payment) => {
    if (!payment || downloadInFlightRef.current) return;
    downloadInFlightRef.current = true;
    setDownloadingPaymentId(payment.id);
    try {
      await downloadBlob(`/payments/${payment.id}/invoice/pdf`, `${payment.invoiceNumber}.pdf`);
    } catch (err) {
      if (isMountedRef.current) {
        showToast(err.response?.data?.message || 'Unable to download PDF invoice', 'error');
      }
    } finally {
      downloadInFlightRef.current = false;
      if (isMountedRef.current) {
        setDownloadingPaymentId(null);
      }
    }
  };

  const openPastReceipt = async (payment) => {
    try {
      const ordRes = await api.get(`/orders/${payment.orderId}`);
      if (!isMountedRef.current) return;
      setReceiptModal({ payment, order: ordRes.data });
    } catch {
      if (!isMountedRef.current) return;
      setReceiptModal({ payment, order: null });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#101D32]">POS Billing & Tax Invoices</h1>
          <p className="text-sm text-[#64748B]">
            {unpaidOrders.length} open bill(s) ready for checkout • Active GST: {publicSettings?.gst_rate || '5.00'}%
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <form onSubmit={handleCheckout} className="card space-y-4 p-5">
          <h2 className="font-heading text-lg font-bold text-[#101D32]">Settle Pending Bill</h2>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Unpaid Order</label>
            <select
              value={selectedOrderId}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="input-field"
            >
              <option value="">Select Order to Bill...</option>
              {unpaidOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} — {o.customerName} ({formatCurrency(o.grandTotal)})
                </option>
              ))}
            </select>
          </div>

          {selectedOrder && previewTotals ? (
            <>
              <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-xl bg-slate-50 p-3 text-xs">
                {selectedOrder.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span>{it.quantity}× {it.itemName}</span>
                    <span className="font-semibold">{formatCurrency(it.lineTotal)}</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Discount %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    placeholder={String(selectedOrder.discountPercent)}
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Ref / Last 4</label>
                  <input
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="UPI ref or ****1234"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#64748B]">Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'UPI', label: 'UPI', icon: Smartphone },
                    { id: 'CARD', label: 'Card', icon: CreditCard },
                    { id: 'CASH', label: 'Cash', icon: Banknote },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs font-semibold transition ${
                          paymentMethod === m.id
                            ? 'border-[#101D32] bg-[#101D32] text-white'
                            : 'border-slate-200 bg-white text-[#64748B] hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="h-4 w-4 text-[#F59E0B]" />
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl bg-[#F8FAFC] p-4 text-sm">
                <div className="flex justify-between text-[#64748B]">
                  <span>Subtotal</span>
                  <span>{formatCurrency(previewTotals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#64748B]">
                  <span>Discount ({previewTotals.discountPercent}%)</span>
                  <span>-{formatCurrency(previewTotals.discountAmount)}</span>
                </div>
                <div className="flex justify-between text-[#64748B]">
                  <span>GST ({previewTotals.taxRate}%)</span>
                  <span>{formatCurrency(previewTotals.taxAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-heading text-lg font-bold text-[#101D32]">
                  <span>Grand Total</span>
                  <span>{formatCurrency(previewTotals.grandTotal)}</span>
                </div>
              </div>

              <button type="submit" disabled={processing} className="btn-accent w-full py-3 font-bold">
                {processing ? 'Processing...' : 'Confirm Payment & Issue Invoice'}
              </button>
            </>
          ) : (
            <div className="rounded-xl bg-slate-50 p-6 text-center text-xs text-[#64748B]">
              All current orders are settled! Create a new order from Food Catalogue or POS Order Builder to bill.
            </div>
          )}
        </form>

        <div className="card overflow-hidden xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <h2 className="font-heading text-lg font-bold text-[#101D32]">Invoice & Payment History</h2>
            <div className="relative w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search invoice, order, guest..."
                className="input-field py-1.5 pl-9 text-xs"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Order & Guest</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-[#101D32]">{p.invoiceNumber}</td>
                    <td className="px-4 py-3 text-xs text-[#64748B]">
                      <div className="font-medium text-[#1E293B]">{p.orderNumber}</div>
                      <div>{p.customerName}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#101D32]">{p.paymentMethod}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.paymentStatus} /></td>
                    <td className="px-4 py-3 text-right font-bold text-[#101D32]">
                      {formatCurrency(p.amountPaid)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openPastReceipt(p)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-100"
                        >
                          Receipt
                        </button>
                        <button
                          type="button"
                          disabled={downloadingPaymentId === p.id}
                          onClick={() => handleDownloadPdf(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#101D32] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1A2C4A] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <FileDown className="h-3.5 w-3.5 text-[#F59E0B]" />
                          {downloadingPaymentId === p.id ? '...' : 'PDF'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(receiptModal)}
        onClose={() => setReceiptModal(null)}
        title="Official FoodSphere Tax Invoice"
        maxWidth="max-w-xl"
      >
        {receiptModal && (
          <div className="space-y-4">
            <div className="print-only-area rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <BrandLogo variant="light" size={42} showText={true} showTagline={true} />
                <div className="text-right text-xs">
                  <p className="font-heading text-sm font-bold text-[#101D32]">
                    {receiptModal.payment.invoiceNumber}
                  </p>
                  <p className="text-[#64748B]">Order: {receiptModal.payment.orderNumber}</p>
                  <p className="text-[#64748B]">GSTIN: {publicSettings?.restaurant_gstin || '29AABCF1234D1Z5'}</p>
                </div>
              </div>

              <div className="mt-4 flex justify-between text-xs text-[#64748B]">
                <div>
                  <p className="font-semibold text-[#101D32]">{publicSettings?.restaurant_name}</p>
                  <p>{publicSettings?.restaurant_address}</p>
                </div>
                <div className="text-right">
                  <p>Customer: <span className="font-semibold text-[#101D32]">{receiptModal.payment.customerName}</span></p>
                  <p>Method: {receiptModal.payment.paymentMethod} ({receiptModal.payment.transactionReference})</p>
                </div>
              </div>

              {receiptModal.order?.items && (
                <table className="mt-4 w-full border-t border-b border-slate-200 text-xs">
                  <thead className="bg-slate-50 text-[#64748B]">
                    <tr>
                      <th className="py-2 text-left">Item</th>
                      <th className="py-2 text-center">Qty</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {receiptModal.order.items.map((it) => (
                      <tr key={it.id}>
                        <td className="py-2 font-medium text-[#1E293B]">{it.itemName}</td>
                        <td className="py-2 text-center">{it.quantity}</td>
                        <td className="py-2 text-right font-semibold">{formatCurrency(it.lineTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <div className="mt-4 space-y-1 text-xs">
                <div className="flex justify-between text-[#64748B]">
                  <span>Subtotal</span>
                  <span>{formatCurrency(receiptModal.payment.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#64748B]">
                  <span>Discount</span>
                  <span>-{formatCurrency(receiptModal.payment.discountAmount)}</span>
                </div>
                <div className="flex justify-between text-[#64748B]">
                  <span>GST ({receiptModal.payment.taxRate}%)</span>
                  <span>{formatCurrency(receiptModal.payment.taxAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-heading text-base font-bold text-[#101D32]">
                  <span>Paid Total</span>
                  <span>{formatCurrency(receiptModal.payment.amountPaid)}</span>
                </div>
              </div>
              <p className="mt-4 text-center text-[11px] text-[#64748B]">
                Thank you for dining with FoodSphere! Smarter Dining. Better Management.
              </p>
            </div>

            <div className="no-print flex justify-end gap-2">
              <button type="button" onClick={() => window.print()} className="btn-secondary text-xs">
                <Printer className="h-4 w-4" />
                Print Receipt
              </button>
              <button
                type="button"
                disabled={downloadingPaymentId === receiptModal.payment.id}
                onClick={() => handleDownloadPdf(receiptModal.payment)}
                className="btn-primary text-xs disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FileDown className="h-4 w-4 text-[#F59E0B]" />
                {downloadingPaymentId === receiptModal.payment.id ? 'Downloading...' : 'Download PDF'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
