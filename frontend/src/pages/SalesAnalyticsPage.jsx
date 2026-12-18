import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../services/api';
import { useCurrency } from '../hooks/useCurrency';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import { TrendingUp, ShoppingBag, IndianRupee } from 'lucide-react';

const COLORS = ['#101D32', '#F59E0B', '#10B981', '#0284C7', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

export default function SalesAnalyticsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const thirtyAgo = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);

  const [startDate, setStartDate] = useState(thirtyAgo);
  const [endDate, setEndDate] = useState(today);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { formatCurrency } = useCurrency();
  const { showToast } = useToast();

  const loadAnalytics = async (notify = false) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reports/summary', { params: { startDate, endDate } });
      setReport(res.data);
      if (notify) showToast('Analytics updated for selected date range', 'info');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load sales analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics(false);
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#101D32]">Sales Analytics</h1>
          <p className="text-sm text-[#64748B]">Interactive revenue, category mix, dish performance, and payment analytics</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field w-40" />
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field w-40" />
          <button type="button" onClick={() => loadAnalytics(true)} className="btn-primary text-xs">Apply Range</button>
        </div>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={() => loadAnalytics(false)} className="btn-primary py-1.5 text-xs">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#64748B]">Loading analytics...</div>
      ) : !report ? null : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard title="Period Revenue" value={formatCurrency(report.totalRevenue)} icon={IndianRupee} accent="navy" />
            <StatCard title="Completed Orders" value={report.completedOrders} icon={ShoppingBag} accent="orange" />
            <StatCard title="Avg Order Value" value={formatCurrency(report.averageOrderValue)} icon={TrendingUp} accent="green" />
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="card p-5 xl:col-span-2">
              <h2 className="mb-3 font-heading text-base font-bold text-[#101D32]">Daily Revenue Trend</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={report.dailySeries || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val, name) => (name === 'Revenue' ? formatCurrency(val) : val)} />
                    <Area type="monotone" dataKey="revenue" stroke="#101D32" fill="#F59E0B" fillOpacity={0.25} name="Revenue" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="mb-3 font-heading text-base font-bold text-[#101D32]">Category Share</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={report.categorySales || []}
                      dataKey="revenue"
                      nameKey="category"
                      innerRadius={52}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {(report.categorySales || []).map((_, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatCurrency(val)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <div className="card p-5">
              <h2 className="mb-3 font-heading text-base font-bold text-[#101D32]">Top Selling Dishes</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={(report.foodSales || []).slice(0, 7)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="quantitySold" fill="#101D32" radius={[8, 8, 0, 0]} name="Units Sold" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="mb-3 font-heading text-base font-bold text-[#101D32]">Payment Mode Collections</h2>
              <div className="space-y-3">
                {(report.paymentBreakdown || []).map((pm) => (
                  <div key={pm.method} className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
                    <div>
                      <p className="font-heading text-sm font-bold text-[#101D32]">{pm.method}</p>
                      <p className="text-xs text-[#64748B]">{pm.count} settled transactions</p>
                    </div>
                    <p className="font-heading text-base font-bold text-emerald-700">
                      {formatCurrency(pm.totalAmount)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
