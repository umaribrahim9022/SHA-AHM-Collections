import React from 'react';

const GridViewToggle = ({ value = 4, onChange }) => {
  const options = [
    {
      cols: 2,
      label: '2 columns view',
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="16" height="16" stroke="currentColor" strokeWidth="1.5" />
          <line x1="10" y1="2" x2="10" y2="18" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      ),
    },
    {
      cols: 4,
      label: '4 columns view',
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="16" height="16" stroke="currentColor" strokeWidth="1.5" />
          <line x1="10" y1="2" x2="10" y2="18" stroke="currentColor" strokeWidth="1.5" />
          <line x1="2" y1="10" x2="18" y2="10" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      ),
    },
    {
      cols: 6,
      label: '6 columns view',
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="16" height="16" stroke="currentColor" strokeWidth="1.4" />
          <line x1="10" y1="2" x2="10" y2="18" stroke="currentColor" strokeWidth="1.4" />
          <line x1="2" y1="7.33" x2="18" y2="7.33" stroke="currentColor" strokeWidth="1.4" />
          <line x1="2" y1="12.66" x2="18" y2="12.66" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      ),
    },
  ];

  return (
    <div
      role="group"
      aria-label="Grid layout view"
      className="inline-flex items-center gap-1.5 shrink-0"
    >
      {options.map((opt) => {
        const isActive = value === opt.cols;
        return (
          <button
            key={opt.cols}
            type="button"
            onClick={() => onChange(opt.cols)}
            aria-label={opt.label}
            aria-pressed={isActive}
            title={opt.label}
            className={`p-1.5 rounded-lg transition-all cursor-pointer ${
              isActive
                ? 'text-gray-900 bg-gray-100 ring-1 ring-gray-300'
                : 'text-gray-400 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            {opt.icon}
          </button>
        );
      })}
    </div>
  );
};

export default GridViewToggle;

