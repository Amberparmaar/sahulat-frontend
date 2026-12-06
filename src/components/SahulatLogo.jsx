import React from 'react';

export function SahulatLogo({ size = 36, showWordmark = true, light = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none shrink-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="16" cy="20" r="11" fill={light ? '#7C6EF6' : '#0B044B'} fillOpacity="0.92" />
        <circle cx="25" cy="20" r="11" fill="#10B981" fillOpacity="0.82" />
        <path
          d="M20.5 11.4C18.05 13.42 16.5 16.52 16.5 20C16.5 23.48 18.05 26.58 20.5 28.6C22.95 26.58 24.5 23.48 24.5 20C24.5 16.52 22.95 13.42 20.5 11.4Z"
          fill={light ? '#FFFFFF' : '#5B4CE2'}
          fillOpacity="0.88"
        />
      </svg>
      {showWordmark && (
        <span
          className={`font-display text-lg font-bold tracking-tight whitespace-nowrap ${
            light ? 'text-white' : 'text-[#0B044B]'
          }`}
        >
          Sahulat
        </span>
      )}
    </div>
  );
}
