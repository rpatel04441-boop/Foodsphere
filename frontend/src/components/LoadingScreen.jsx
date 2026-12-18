import React from 'react';
import BrandLogo from './BrandLogo';

export default function LoadingScreen({ message = 'Loading FoodSphere workspace...' }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#101D32] text-white">
      <div className="animate-pulse">
        <BrandLogo variant="dark" size={72} showText={true} showTagline={true} />
      </div>
      <div className="mt-6 flex items-center gap-2 text-sm text-slate-300">
        <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#F59E0B]" />
        <span>{message}</span>
      </div>
    </div>
  );
}
