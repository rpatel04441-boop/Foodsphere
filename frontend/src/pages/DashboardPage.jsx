import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Users,
  UtensilsCrossed,
  AlertTriangle,
  Award,
  CalendarDays,
  TrendingUp,
  ArrowRight,
  RefreshCw,
  BookOpen,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import api from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import BrandLogo from '../components/BrandLogo';
import { useCurrency } from '../hooks/useCurrency';
import { useToast } from '../context/ToastContext';

const CHART_COLORS = ['#101D32', '#F59E0B', '#10B981', '#0284C7', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { formatCurrency } = useCurrency();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const fetchDashboard = async (notify = false) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/summary');
      setData(res.data);
      if (notify) showToast('Dashboard refreshed with live MySQL data', 'info');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard(false);
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card border-rose-200 bg-rose-50 p-6 text-rose-700">
        <p className="font-semibold">{error}</p>
        <button type="button" onClick={() => fetchDashboard(false)} className="btn-primary mt-3 text-xs">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Branded Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#101D32] via-[#172A47] to-[#101D32] p-5 text-white shadow-elevated sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <BrandLogo variant="dark" size={44} showText={false} />
          <div>
            <h1 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">
              FoodSphere Command Dashboard
            </h1>
            <p className="text-xs text-slate-300">
              Real-time revenue, {data.totalFoodItems}-dish menu, table occupancy, and automated inventory health
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fetchDashboard(true)}
            className="btn-secondary border-white/15 bg-white/10 py-2 text-xs text-white hover:bg-white/20"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button type="button" onClick={() => navigate('/menu')} className="btn-secondary border-white/15 bg-white/10 py-2 text-xs text-white hover:bg-white/20">
            <BookOpen className="h-3.5 w-3.5 text-[#F59E0B]" />
            Food Catalogue
          </button>
          <button type="button" onClick={() => navigate('/orders/new')} className="btn-accent py-2 text-xs">
            New Order
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(data.totalRevenue)}
          subtitle="All settled & completed bills"
          icon={IndianRupee}
          accent="navy"
        />
        <StatCard
          title="Total Orders"
          value={data.totalOrders}
          subtitle="Cumulative restaurant tickets"
          icon={ShoppingBag}
          accent="orange"
        />
        <StatCard
          title="Total Customers"
          value={data.totalCustomers}
          subtitle="Registered loyalty diners"
          icon={Users}
          accent="green"
        />
        <StatCard
          title="Menu Catalogue"
          value={`${data.totalFoodItems} Dishes`}
          subtitle="Across 8 regional & global cuisines"
          icon={UtensilsCrossed}
          accent="blue"
        />
      </div>

      {/* Period Sales & Table Occupancy */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Today's Sales"
          value={formatCurrency(data.todaySales)}
          subtitle="Completed revenue today"
          icon={TrendingUp}
          accent="green"
        />
        <StatCard
          title="Weekly Sales"
          value={formatCurrency(data.weeklySales)}
          subtitle="Current week to date"
          icon={CalendarDays}
          accent="blue"
        />
        <StatCard
          title="Monthly Sales"
          value={formatCurrency(data.monthlySales)}
          subtitle="Current month to date"
          icon={IndianRupee}
          accent="orange"
        />
        <div className="card flex flex-col justify-between p-5 hover:shadow-elevated">
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Best-Selling Dish</p>
              <h3 className="mt-1.5 truncate font-heading text-base font-bold text-[#101D32]">
                {data.bestSellingFood ? data.bestSellingFood.name : 'No sales yet'}
              </h3>
              {data.bestSellingFood && (
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {data.bestSellingFood.quantitySold} sold • {formatCurrency(data.bestSellingFood.revenue)}
                </p>
              )}
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 text-[11px] font-semibold">
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">Avail: {data.availableTables}</span>
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-700">Occ: {data.occupiedTables}</span>
            <span className="rounded-md bg-sky-50 px-2 py-0.5 text-sky-700">Res: {data.reservedTables}</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-[#101D32]">14-Day Sales Revenue Trend</h2>
              <p className="text-xs text-[#64748B]">Completed order revenue aggregated daily from MySQL</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              Live Data
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.salesTrend || []}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip formatter={(val) => formatCurrency(val)} contentStyle={{ borderRadius: '12px', borderColor: '#E2E8F0' }} />
                <Area type="monotone" dataKey="revenue" stroke="#101D32" strokeWidth={2.5} fill="url(#revGrad)" name="Revenue" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-3">
            <h2 className="font-heading text-base font-bold text-[#101D32]">Category Revenue</h2>
            <p className="text-xs text-[#64748B]">Revenue distribution across menu categories</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryBreakdown || []} layout="vertical" margin={{ left: 6 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis type="category" dataKey="category" width={92} tick={{ fontSize: 11, fill: '#1E293B' }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Bar dataKey="revenue" radius={[0, 8, 8, 0]} name="Revenue">
                  {(data.categoryBreakdown || []).map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Orders & Low Stock */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <div>
              <h2 className="font-heading text-base font-bold text-[#101D32]">Recent Orders</h2>
              <p className="text-xs text-[#64748B]">Latest kitchen & dining tickets</p>
            </div>
            <button type="button" onClick={() => navigate('/orders')} className="text-xs font-semibold text-[#F59E0B] hover:underline">
              View All Orders →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-2.5">Order #</th>
                  <th className="px-5 py-2.5">Guest / Table</th>
                  <th className="px-5 py-2.5">Status</th>
                  <th className="px-5 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.recentOrders || []).map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-semibold text-[#101D32]">{ord.orderNumber}</td>
                    <td className="px-5 py-3 text-xs text-[#64748B]">
                      <div className="font-medium text-[#1E293B]">{ord.customerName}</div>
                      <div>{ord.tableNumber ? `Table ${ord.tableNumber}` : ord.orderType}</div>
                    </td>
                    <td className="px-5 py-3"><StatusBadge status={ord.status} /></td>
                    <td className="px-5 py-3 text-right font-semibold text-[#101D32]">{formatCurrency(ord.grandTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-500" />
              <h2 className="font-heading text-base font-bold text-[#101D32]">Low Inventory Alerts</h2>
            </div>
            <button type="button" onClick={() => navigate('/inventory')} className="text-xs font-semibold text-[#F59E0B] hover:underline">
              Manage →
            </button>
          </div>
          <div className="divide-y divide-slate-100 px-5 py-2">
            {(data.lowInventoryAlerts || []).length === 0 ? (
              <p className="py-8 text-center text-sm font-medium text-emerald-600">
                All ingredients are well stocked!
              </p>
            ) : (
              data.lowInventoryAlerts.map((ing) => (
                <div key={ing.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-[#1E293B]">{ing.name}</p>
                    <p className="text-xs text-[#64748B]">
                      Min: {ing.minimumStockLevel} {ing.unit} • {ing.supplierName || 'No supplier'}
                    </p>
                  </div>
                  <span className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">
                    {ing.currentStock} {ing.unit}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
