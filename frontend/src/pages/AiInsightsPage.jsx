import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  PackageCheck,
  Clock,
  Lightbulb,
  RefreshCw,
  Award,
  Layers,
  Leaf,
  Utensils,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../services/api';
import { useCurrency } from '../hooks/useCurrency';
import StatusBadge from '../components/StatusBadge';
import VegBadge from '../components/VegBadge';

export default function AiInsightsPage() {
  const { formatCurrency } = useCurrency();
  const [horizon, setHorizon] = useState(7);
  const [customerId, setCustomerId] = useState('');
  const [customers, setCustomers] = useState([]);
  const [forecast, setForecast] = useState(null);
  const [inventoryPred, setInventoryPred] = useState(null);
  const [insights, setInsights] = useState(null);
  const [recsData, setRecsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAiData = async (days = horizon, cust = customerId) => {
    setLoading(true);
    setError('');
    try {
      const recParams = { limit: 6 };
      if (cust) recParams.customerId = cust;
      const [fRes, invRes, insRes, recRes, custRes] = await Promise.all([
        api.get('/ai/sales-forecast', { params: { days } }),
        api.get('/ai/inventory-predictions', { params: { days } }),
        api.get('/ai/business-insights'),
        api.get('/ai/recommendations', { params: recParams }),
        api.get('/customers', { params: { size: 50 } }),
      ]);
      const unavailableMsg = [fRes.data, invRes.data, insRes.data, recRes.data].find(
        (d) => d?.status === 'unavailable'
      )?.message;
      if (unavailableMsg) {
        setError(unavailableMsg);
      }
      setForecast(fRes.data);
      setInventoryPred(invRes.data);
      setInsights(insRes.data);
      setRecsData(recRes.data);
      setCustomers(custRes.data?.content || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load AI insights and forecasts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAiData(horizon, customerId);
  }, [horizon, customerId]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-[#64748B]">
        <RefreshCw className="mr-2 h-5 w-5 animate-spin text-[#F59E0B]" />
        Running Scikit-learn AI forecasting, collaborative filtering & category analytics...
      </div>
    );
  }

  const combinedChartData = [
    ...(forecast?.history || []).slice(-14).map((h) => ({
      date: h.date,
      historicalRevenue: h.revenue,
      predictedRevenue: null,
    })),
    ...(forecast?.predictions || []).map((p) => ({
      date: p.date,
      historicalRevenue: null,
      predictedRevenue: p.predicted_revenue,
    })),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#101D32] p-5 text-white sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/20 px-3 py-0.5 text-xs font-semibold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            Python FastAPI + Scikit-learn ML Engine
          </div>
          <h1 className="mt-1.5 font-heading text-2xl font-bold">AI Business & Menu Intelligence</h1>
          <p className="text-xs text-slate-300">
            Real-time demand forecasts, vegetarian & personalized CF recommendations, food combinations, and category sales analysis
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setHorizon(d)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                horizon === d ? 'bg-[#F59E0B] text-[#101D32]' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {d}-Day Horizon
            </button>
          ))}
        </div>
      </div>

      {/* A. AI Sales Forecast */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadAiData(horizon, customerId)}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      <div className="card p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#F59E0B]" />
              <h2 className="font-heading text-lg font-bold text-[#101D32]">AI Sales Forecast</h2>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                AI PREDICTION
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">{forecast?.model_name}</p>
          </div>
          {forecast?.metrics && (
            <div className="flex flex-wrap gap-2 text-xs">
              <div className="rounded-xl bg-slate-50 px-3 py-1.5">
                <span className="text-[#64748B]">Projected {horizon}d: </span>
                <strong className="text-[#101D32]">{formatCurrency(forecast.metrics.projected_total_revenue || 0)}</strong>
              </div>
              {forecast.metrics.r2_score != null && (
                <div className="rounded-xl bg-slate-50 px-3 py-1.5">
                  <span className="text-[#64748B]">Model R²: </span>
                  <strong className="text-emerald-700">{forecast.metrics.r2_score}</strong>
                </div>
              )}
            </div>
          )}
        </div>

        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs font-medium text-[#1E293B]">
          {forecast?.explanation}
        </p>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={combinedChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(val) => formatCurrency(val)} />
              <Legend />
              <Line type="monotone" dataKey="historicalRevenue" stroke="#101D32" strokeWidth={2.5} dot={{ r: 3 }} name="Historical Revenue (Fact)" />
              <Line type="monotone" dataKey="predictedRevenue" stroke="#F59E0B" strokeWidth={3} strokeDasharray="6 4" dot={{ r: 4 }} name="Predicted Revenue (AI)" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* B. Dish Recommendations: Popular, Veg, Personalized & Combos */}
      {recsData && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Utensils className="h-4 w-4 text-[#F59E0B]" />
                <h2 className="font-heading text-base font-bold text-[#101D32]">Order-History Picks</h2>
              </div>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="input-field w-40 py-1 text-xs"
              >
                <option value="">All Guests (Popular)</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.fullName}</option>
                ))}
              </select>
            </div>
            <p className="mb-2 text-[11px] font-medium text-[#64748B]">
              Strategy: <span className="text-[#101D32]">{recsData.strategy?.replaceAll('_', ' ')}</span>
            </p>
            <div className="space-y-2">
              {(recsData.recommendations || []).slice(0, 5).map((r) => (
                <div key={r.food_item_id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <VegBadge isVeg={r.is_veg} showLabel={false} />
                      <span className="truncate font-bold text-[#101D32]">{r.name}</span>
                    </div>
                    <p className="truncate text-[11px] text-[#64748B]">{r.reason}</p>
                  </div>
                  <span className="shrink-0 font-bold text-[#101D32]">{formatCurrency(r.price)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <div className="mb-3 flex items-center gap-2">
              <Leaf className="h-4 w-4 text-emerald-600" />
              <h2 className="font-heading text-base font-bold text-[#101D32]">Top Vegetarian Dishes</h2>
            </div>
            <div className="space-y-2">
              {(recsData.vegetarian_dishes || []).slice(0, 5).map((r) => (
                <div key={r.food_item_id} className="flex items-center justify-between rounded-xl bg-emerald-50/40 px-3 py-2 text-xs">
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-bold text-[#101D32]">{r.name}</p>
                    <p className="truncate text-[11px] text-[#64748B]">{r.category} • {r.reason}</p>
                  </div>
                  <span className="shrink-0 font-bold text-emerald-700">{formatCurrency(r.price)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <div className="mb-3 flex items-center gap-2">
              <Award className="h-4 w-4 text-[#F59E0B]" />
              <h2 className="font-heading text-base font-bold text-[#101D32]">AI Food Combinations</h2>
            </div>
            <div className="space-y-2">
              {(recsData.food_combinations || []).slice(0, 5).map((c, idx) => (
                <div key={idx} className="rounded-xl border border-amber-200/70 bg-amber-50/40 px-3 py-2 text-xs">
                  <p className="font-bold text-[#101D32]">{c.primary_name} + {c.paired_name}</p>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#64748B]">
                    <span>{c.reason}</span>
                    <strong className="text-amber-700">Combo: {formatCurrency(c.suggested_combo_price)}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* C. Category Sales Analysis & Slow-Moving Products */}
      {insights && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="card overflow-hidden xl:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#101D32]" />
                <h2 className="font-heading text-base font-bold text-[#101D32]">Sales Analysis by Food Category</h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                HISTORICAL FACT
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5 text-center">Dishes</th>
                    <th className="px-4 py-2.5 text-right">Avg Price</th>
                    <th className="px-4 py-2.5 text-right">Units Sold</th>
                    <th className="px-4 py-2.5 text-right">Revenue</th>
                    <th className="px-4 py-2.5 text-right">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(insights.highest_revenue_categories || []).map((c) => (
                    <tr key={c.category}>
                      <td className="px-4 py-2.5 font-bold text-[#101D32]">{c.category}</td>
                      <td className="px-4 py-2.5 text-center">{c.catalog_items_count}</td>
                      <td className="px-4 py-2.5 text-right">{formatCurrency(c.avg_item_price)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{c.items_sold}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-[#101D32]">{formatCurrency(c.revenue)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">{c.revenue_share_percent}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 font-heading text-base font-bold text-[#101D32]">Slow-Moving Menu Items</h2>
            <p className="mb-3 text-xs text-[#64748B]">Opportunities for promotional bundles & menu spotlights</p>
            <div className="space-y-2">
              {(insights.slow_moving_items || []).slice(0, 6).map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-semibold text-[#101D32]">{s.name}</p>
                    <p className="text-[11px] text-[#64748B]">{s.category} • {formatCurrency(s.price)}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                    {s.quantity_sold} sold
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* D. Inventory Shortage & Restock Forecast */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-5 w-5 text-[#10B981]" />
            <h2 className="font-heading text-base font-bold text-[#101D32]">AI Inventory Shortage & Restock Forecast</h2>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">AI PREDICTION</span>
          </div>
          {inventoryPred?.summary && (
            <span className="text-xs font-semibold text-[#101D32]">
              Est. Restock Budget: {formatCurrency(inventoryPred.summary.estimated_total_restock_cost)}
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-2.5">Ingredient</th>
                <th className="px-5 py-2.5 text-right">Current</th>
                <th className="px-5 py-2.5 text-right">Daily Burn</th>
                <th className="px-5 py-2.5 text-right">Est. Days Left</th>
                <th className="px-5 py-2.5">Risk</th>
                <th className="px-5 py-2.5 text-right">AI Restock Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(inventoryPred?.predictions || []).slice(0, 10).map((item) => (
                <tr key={item.ingredient_id}>
                  <td className="px-5 py-2.5 font-semibold text-[#101D32]">{item.name}</td>
                  <td className="px-5 py-2.5 text-right text-xs">{item.current_stock} {item.unit}</td>
                  <td className="px-5 py-2.5 text-right text-xs">{item.avg_daily_consumption} {item.unit}/day</td>
                  <td className="px-5 py-2.5 text-right font-semibold">{item.estimated_days_remaining} days</td>
                  <td className="px-5 py-2.5"><StatusBadge status={item.shortage_risk} /></td>
                  <td className="px-5 py-2.5 text-right font-bold text-[#101D32]">
                    {item.recommended_restock_qty > 0 ? `+${item.recommended_restock_qty} ${item.unit}` : 'Sufficient'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* E. Peak Hours & Recommended Promotions */}
      {insights && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#101D32]" />
                <h2 className="font-heading text-base font-bold text-[#101D32]">Peak Ordering Hours</h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">HISTORICAL FACT</span>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={insights.peak_ordering_times?.hourly_distribution || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="orders" fill="#101D32" radius={[6, 6, 0, 0]} name="Orders" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card space-y-3 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-[#F59E0B]" />
                <h2 className="font-heading text-base font-bold text-[#101D32]">AI-Recommended Promotions</h2>
              </div>
              <span className="text-xs font-semibold text-emerald-700">
                7d Growth: {insights.sales_growth?.weekly_growth_percent}%
              </span>
            </div>
            <div className="space-y-2.5">
              {(insights.recommended_promotions || []).map((promo, i) => (
                <div key={i} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-sm font-bold text-[#101D32]">{promo.title}</h3>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      {promo.impact} Impact
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{promo.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
