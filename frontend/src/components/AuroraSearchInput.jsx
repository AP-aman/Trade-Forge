/*
 * From Uiverse.io by Lakshay-art - https://uiverse.io/Lakshay-art/curvy-earwig-22
 * MIT License, Copyright (c) Lakshay-art (Lakshay Gupta)
 */
'use client';

import { useId } from 'react';

/**
 * Obsidian + Emerald Aurora animated search bar with glowing conic-gradient layers
 * and an integrated filter button.
 */
export default function AuroraSearchInput({
  value,
  onChange,
  placeholder = 'Search...',
  onFilterClick,
  filterActive = false,
  filterTitle = 'Toggle filter',
  ariaLabel,
  className = '',
}) {
  const gradId = useId().replace(/:/g, '');
  const circleGradId = `${gradId}-search`;
  const lineGradId = `${gradId}-searchl`;

  return (
    <div className={`tf-aurora-search-poda ${className}`}>
      <div className="tf-aurora-search-grid" aria-hidden="true" />
      <div className="tf-aurora-search-glow" aria-hidden="true" />
      <div className="tf-aurora-search-dark-border" aria-hidden="true" />
      <div className="tf-aurora-search-dark-border" aria-hidden="true" />
      <div className="tf-aurora-search-dark-border" aria-hidden="true" />
      <div className="tf-aurora-search-white" aria-hidden="true" />
      <div className="tf-aurora-search-border" aria-hidden="true" />

      <div className="tf-aurora-search-main">
        <input
          type="text"
          name="search"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          aria-label={ariaLabel || placeholder}
          className="tf-aurora-search-input"
        />
        {!value && <div className="tf-aurora-search-input-mask" aria-hidden="true" />}
        <div className="tf-aurora-search-accent-mask" aria-hidden="true" />
        <div className="tf-aurora-search-filter-border" aria-hidden="true" />

        <button
          type="button"
          onClick={onFilterClick}
          title={filterTitle}
          aria-label={filterTitle}
          aria-pressed={filterActive}
          className="tf-aurora-search-filter-btn"
        >
          <svg
            preserveAspectRatio="none"
            height="27"
            width="27"
            viewBox="4.8 4.56 14.832 15.408"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M8.16 6.65002H15.83C16.47 6.65002 16.99 7.17002 16.99 7.81002V9.09002C16.99 9.56002 16.7 10.14 16.41 10.43L13.91 12.64C13.56 12.93 13.33 13.51 13.33 13.98V16.48C13.33 16.83 13.1 17.29 12.81 17.47L12 17.98C11.24 18.45 10.2 17.92 10.2 16.99V13.91C10.2 13.5 9.97 12.98 9.73 12.69L7.52 10.36C7.23 10.08 7 9.55002 7 9.20002V7.87002C7 7.17002 7.52 6.65002 8.16 6.65002Z"
              stroke={filterActive ? '#5ef316' : '#e2ffc8'}
              strokeWidth="1.2"
              strokeMiterlimit="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div className="tf-aurora-search-icon" aria-hidden="true">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="none"
          >
            <circle stroke={`url(#${circleGradId})`} r="8" cy="11" cx="11" />
            <line stroke={`url(#${lineGradId})`} y2="16.65" y1="22" x2="16.65" x1="22" />
            <defs>
              <linearGradient gradientTransform="rotate(50)" id={circleGradId}>
                <stop stopColor="#e2ffc8" offset="0%" />
                <stop stopColor="#5ef316" offset="60%" />
              </linearGradient>
              <linearGradient id={lineGradId}>
                <stop stopColor="#5ef316" offset="0%" />
                <stop stopColor="#36b505" offset="70%" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
    </div>
  );
}
