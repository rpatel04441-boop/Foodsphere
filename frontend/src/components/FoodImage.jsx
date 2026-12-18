import React, { useEffect, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

const CATEGORY_GRADIENTS = {
  'North Indian': 'from-[#101D32] via-[#243B55] to-[#B45309]',
  'South Indian': 'from-[#0F3D3E] via-[#1B5E4F] to-[#D97706]',
  Chinese: 'from-[#2A1B3D] via-[#44318D] to-[#D97706]',
  'Fast Food': 'from-[#1E293B] via-[#334155] to-[#F59E0B]',
  Beverages: 'from-[#0C4A6E] via-[#0369A1] to-[#10B981]',
  Desserts: 'from-[#3B0764] via-[#6B21A8] to-[#F59E0B]',
  Starters: 'from-[#101D32] via-[#1E3A5F] to-[#F59E0B]',
  'Main Course': 'from-[#101D32] via-[#1A2C4A] to-[#10B981]',
};

export default function FoodImage({ src, alt, category, className = 'h-48 w-full' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const gradient = CATEGORY_GRADIENTS[category] || 'from-[#101D32] to-[#1E3A5F]';

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br ${gradient} text-white select-none ${className}`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm">
          <UtensilsCrossed className="h-6 w-6 text-[#F59E0B]" />
        </div>
        <span className="mt-2 px-3 text-center text-[11px] font-semibold uppercase tracking-wider text-white/85">
          {category || 'FoodSphere Kitchen'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
