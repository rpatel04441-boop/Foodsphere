import React from 'react';

export default function BrandLogo({
  variant = 'dark',
  size = 40,
  showText = true,
  showTagline = false,
  className = '',
}) {
  const isDarkBg = variant === 'dark';
  const primaryStroke = isDarkBg ? '#FFFFFF' : '#101D32';
  const sphereBg = isDarkBg ? '#182A46' : '#FFFFFF';
  const outerRing = isDarkBg ? '#F59E0B' : '#101D32';
  const textColor = isDarkBg ? 'text-white' : 'text-[#101D32]';
  const tagColor = isDarkBg ? 'text-amber-300/90' : 'text-[#64748B]';

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-label="FoodSphere Vector Logo"
      >
        <circle cx="32" cy="32" r="29" fill={sphereBg} stroke={outerRing} strokeWidth="1.5" />
        <circle cx="32" cy="32" r="22.5" stroke="#F59E0B" strokeWidth="2.3" strokeDasharray="11 4" />
        <circle cx="32" cy="32" r="16.5" stroke="#10B981" strokeWidth="1.4" opacity="0.75" />
        {/* Connected AI Circuit Nodes */}
        <line x1="32" y1="9.5" x2="32" y2="15.5" stroke="#F59E0B" strokeWidth="1.4" />
        <circle cx="32" cy="9.5" r="2.8" fill="#F59E0B" />
        <circle cx="53" cy="27" r="2.5" fill="#10B981" />
        <circle cx="13" cy="41" r="2.5" fill="#F59E0B" />
        {/* Minimalist Fork */}
        <path
          d="M25 20V28C25 29.6 26.2 30.8 27.5 31V45M23 20V27M27 20V27M29 20V27"
          stroke={primaryStroke}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Minimalist Spoon */}
        <path
          d="M38.5 20C36.6 20 35 22.1 35 24.8C35 27.2 36.4 29 38.5 29.3V45M38.5 20C40.4 20 42 22.1 42 24.8C42 27.2 40.6 29 38.5 29.3"
          stroke="#F59E0B"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showText && (
        <div className="leading-tight">
          <div className={`font-heading text-lg font-bold tracking-tight ${textColor}`}>
            Food<span className="text-[#F59E0B]">Sphere</span>
          </div>
          {showTagline && (
            <div className={`text-[11px] font-medium tracking-wide ${tagColor}`}>
              Smarter Dining. Better Management.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
