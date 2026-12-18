import React from 'react';

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'navy', trend }) {
  const iconBg = {
    navy: 'bg-[#101D32] text-white',
    orange: 'bg-amber-500/15 text-amber-600',
    green: 'bg-emerald-500/15 text-emerald-600',
    blue: 'bg-sky-500/15 text-sky-600',
    rose: 'bg-rose-500/15 text-rose-600',
  }[accent] || 'bg-[#101D32] text-white';

  return (
    <div className="card p-5 hover:shadow-elevated">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">{title}</p>
          <h3 className="mt-2 font-heading text-2xl font-bold text-[#101D32]">{value}</h3>
          {subtitle && <p className="mt-1 text-xs text-[#64748B]">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {trend !== undefined && (
        <div className="mt-3 border-t border-slate-100 pt-2.5 text-xs font-medium text-emerald-600">
          {trend}
        </div>
      )}
    </div>
  );
}
