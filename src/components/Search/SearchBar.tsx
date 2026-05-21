'use client';

import { useState, useEffect, useRef } from 'react';
import type { MonitoringLocation } from '@/lib/data-sources/types';

const SOURCE_LABELS: Record<string, string> = {
  usgs: 'USGS',
  noaa: 'NOAA',
  usbr: 'USBR',
  usace: 'USACE',
  epa: 'EPA',
};

const TYPE_COLORS: Record<string, string> = {
  lake: 'bg-blue-100 text-blue-800',
  reservoir: 'bg-indigo-100 text-indigo-800',
  river: 'bg-sky-100 text-sky-800',
  stream: 'bg-cyan-100 text-cyan-800',
  coastal: 'bg-teal-100 text-teal-800',
  other: 'bg-gray-100 text-gray-800',
};

interface SearchBarProps {
  onSearch: (query: string) => void;
  onLocationSelect: (location: MonitoringLocation) => void;
  results: MonitoringLocation[];
  isLoading: boolean;
}

export default function SearchBar({
  onSearch,
  onLocationSelect,
  results,
  isLoading,
}: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, onSearch]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div ref={wrapperRef} className="relative w-full max-w-lg">
      <div className="relative">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          type="text"
          value={query}
          onChange={e => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search lakes, rivers, reservoirs..."
          className="w-full pl-10 pr-4 py-2.5 bg-white/95 backdrop-blur-md border border-gray-200/60 rounded-xl shadow-lg
            text-sm text-gray-900 placeholder-gray-400
            focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-300 focus:bg-white
            transition-all"
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      {isOpen && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-80 overflow-y-auto z-50">
          {results.map(loc => (
            <button
              key={loc.id}
              className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center gap-3 border-b border-gray-50 last:border-0 transition-colors"
              onClick={() => {
                onLocationSelect(loc);
                setIsOpen(false);
                setQuery(loc.name);
              }}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{loc.name}</p>
                <p className="text-xs text-gray-500">
                  {loc.state}{loc.county ? `, ${loc.county}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${TYPE_COLORS[loc.type] || TYPE_COLORS.other}`}>
                  {loc.type}
                </span>
                <span className="text-xs px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium">
                  {SOURCE_LABELS[loc.source] || loc.source}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
