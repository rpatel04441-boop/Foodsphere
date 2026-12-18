import React, { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import api, { downloadBlob } from '../services/api';
import { useCurrency } from '../hooks/useCurrency';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';

export default function ReportsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);

  const [startDate, setStartDate] = useState(monthAgo);
  const [endDate, setEndDate] = useState(today);
  const [activeTab, setActiveTab] = useState('sales');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const { formatCurrency } = useCurrency();
  const { showToast } = useToast();

  const loadReport = async (s = startDate, e = endDate) => {
    setError('');
    try {
      const res = await api.get('/reports/summary', { params: { startDate: s, endDate: e } });
      setReport(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load report data');
    }
  };

  useEffect(() => {
    loadReport();
  }, []);

  const applyPreset = (days) => {
    const end = new Date().toISOString().slice(0, 10);
    const start = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10);
    setStartDate(start);
    setEndDate(end);
    loadReport(start, end);
  };

  const handleExportCsv = async () => {
    setError('');
    try {
      await downloadBlob(
        `/reports/export/csv?type=${activeTab}&startDate=${startDate}&endDate=${endDate}`,
        `foodsphere-${activeTab}-report.csv`
      );
      showToast(`Exported ${activeTab} CSV report`, 'success');
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to export CSV report';
      setError(msg);
      showToast(msg, 'error');
    }
  };

  const handleExportPdf = async () => {
    setError('');
    try {
      await downloadBlob(
        `/reports/export/pdf?startDate=${startDate}&endDate=${endDate}`,
        `foodsphere-business-report.pdf`
      );
      showToast('Exported branded FoodSphere PDF report', 'success');
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to export PDF report';
      setError(msg);
      showToast(msg, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#101D32]">Reports & Exports</h1>
          <p className="text-sm text-[#64748B]">
            Daily, weekly, monthly, dish-wise, category-wise, inventory, and payment reports with CSV & PDF export
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCsv} className="btn-secondary text-xs">
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Export CSV
          </button>
          <button type="button" onClick={handleExportPdf} className="btn-primary text-xs">
            <FileDown className="h-4 w-4 text-[#F59E0B]" />
            Export Branded PDF
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => applyPreset(1)} className="btn-secondary py-1.5 text-xs">Today</button>
          <button type="button" onClick={() => applyPreset(7)} className="btn-secondary py-1.5 text-xs">Weekly (7d)</button>
          <button type="button" onClick={() => applyPreset(30)} className="btn-secondary py-1.5 text-xs">Monthly (30d)</button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field w-40" />
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field w-40" />
          <button type="button" onClick={() => loadReport()} className="btn-accent py-2 text-xs">Run Filter</button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'sales', label: 'Daily Sales' },
          { id: 'food', label: 'Food-Wise Sales' },
          { id: 'category', label: 'Category-Wise Sales' },
          { id: 'inventory', label: 'Inventory Report' },
          { id: 'payments', label: 'Payment Report' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              activeTab === t.id ? 'bg-[#101D32] text-white' : 'border border-slate-200 bg-white text-[#64748B]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {report && (
        <div className="card overflow-hidden">
          {activeTab === 'sales' && (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Completed Orders</th>
                  <th className="px-5 py-3 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.dailySeries.map((d) => (
                  <tr key={d.date}>
                    <td className="px-5 py-3 font-medium text-[#101D32]">{d.date}</td>
                    <td className="px-5 py-3 text-right">{d.orders}</td>
                    <td className="px-5 py-3 text-right font-bold">{formatCurrency(d.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'food' && (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Dish Name</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3 text-right">Units Sold</th>
                  <th className="px-5 py-3 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.foodSales.map((f) => (
                  <tr key={f.foodItemId}>
                    <td className="px-5 py-3 font-semibold text-[#101D32]">{f.name}</td>
                    <td className="px-5 py-3 text-xs text-[#64748B]">{f.category}</td>
                    <td className="px-5 py-3 text-right">{f.quantitySold}</td>
                    <td className="px-5 py-3 text-right font-bold">{formatCurrency(f.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'category' && (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3 text-right">Items Sold</th>
                  <th className="px-5 py-3 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.categorySales.map((c) => (
                  <tr key={c.category}>
                    <td className="px-5 py-3 font-semibold text-[#101D32]">{c.category}</td>
                    <td className="px-5 py-3 text-right">{c.itemsSold}</td>
                    <td className="px-5 py-3 text-right font-bold">{formatCurrency(c.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'inventory' && (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Ingredient</th>
                  <th className="px-5 py-3 text-right">Stock</th>
                  <th className="px-5 py-3 text-right">Min Level</th>
                  <th className="px-5 py-3">Health</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.inventorySnapshot.map((i) => (
                  <tr key={i.id}>
                    <td className="px-5 py-3 font-semibold text-[#101D32]">{i.name}</td>
                    <td className="px-5 py-3 text-right">{i.currentStock} {i.unit}</td>
                    <td className="px-5 py-3 text-right">{i.minimumStockLevel} {i.unit}</td>
                    <td className="px-5 py-3"><StatusBadge status={i.lowStock ? 'CRITICAL' : 'SAFE'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'payments' && (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Payment Method</th>
                  <th className="px-5 py-3 text-right">Transactions</th>
                  <th className="px-5 py-3 text-right">Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.paymentBreakdown.map((p) => (
                  <tr key={p.method}>
                    <td className="px-5 py-3 font-semibold text-[#101D32]">{p.method}</td>
                    <td className="px-5 py-3 text-right">{p.count}</td>
                    <td className="px-5 py-3 text-right font-bold">{formatCurrency(p.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
