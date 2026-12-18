import React from 'react';

const STYLES = {
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  AVAILABLE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SAFE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CONFIRMED: 'bg-sky-50 text-sky-700 border-sky-200',
  RESERVED: 'bg-sky-50 text-sky-700 border-sky-200',
  PREPARING: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  ON_LEAVE: 'bg-amber-50 text-amber-700 border-amber-200',
  MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
  READY: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  SERVED: 'bg-purple-50 text-purple-700 border-purple-200',
  SEATED: 'bg-purple-50 text-purple-700 border-purple-200',
  OCCUPIED: 'bg-slate-800 text-amber-300 border-slate-700',
  HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
  TERMINATED: 'bg-rose-50 text-rose-700 border-rose-200',
  CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
  NO_SHOW: 'bg-rose-50 text-rose-700 border-rose-200',
  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function StatusBadge({ status }) {
  const key = String(status || '').toUpperCase();
  const cls = STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {key.replaceAll('_', ' ')}
    </span>
  );
}
