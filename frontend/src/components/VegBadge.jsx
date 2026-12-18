import React from 'react';

export default function VegBadge({ isVeg, showLabel = true }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold shadow-sm ${
        isVeg ? 'text-emerald-700' : 'text-rose-700'
      }`}
    >
      <span
        className={`flex h-3.5 w-3.5 items-center justify-center rounded-sm border ${
          isVeg ? 'border-emerald-600' : 'border-rose-600'
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${isVeg ? 'bg-emerald-600' : 'bg-rose-600'}`}
        />
      </span>
      {showLabel && <span>{isVeg ? 'Veg' : 'Non-Veg'}</span>}
    </span>
  );
}
