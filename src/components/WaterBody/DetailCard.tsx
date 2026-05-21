'use client';

import type { MonitoringLocation, Reading } from '@/lib/data-sources/types';
import { relativeTime, formatNumber } from '@/lib/utils';

const SOURCE_LABELS: Record<string, string> = {
  usgs: 'USGS',
  noaa: 'NOAA',
  usbr: 'Bureau of Reclamation',
  usace: 'Army Corps of Engineers',
  epa: 'EPA',
};

const TYPE_COLORS: Record<string, string> = {
  lake: 'bg-blue-100 text-blue-800',
  reservoir: 'bg-indigo-100 text-indigo-800',
  river: 'bg-sky-100 text-sky-800',
  stream: 'bg-cyan-100 text-cyan-800',
  coastal: 'bg-teal-100 text-teal-800',
  wetland: 'bg-green-100 text-green-800',
  spring: 'bg-purple-100 text-purple-800',
  well: 'bg-amber-100 text-amber-800',
  estuary: 'bg-emerald-100 text-emerald-800',
  other: 'bg-gray-100 text-gray-800',
};

interface DetailCardProps {
  location: MonitoringLocation;
  readings: Reading[];
}

export default function DetailCard({ location, readings }: DetailCardProps) {
  // Get unique latest readings by parameter
  const latestByParam = new Map<string, Reading>();
  for (const r of readings) {
    const existing = latestByParam.get(r.parameter);
    if (!existing || new Date(r.timestamp) > new Date(existing.timestamp)) {
      latestByParam.set(r.parameter, r);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{location.name}</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {location.state}{location.county ? `, ${location.county}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${TYPE_COLORS[location.type] || TYPE_COLORS.other}`}>
              {location.type}
            </span>
            <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 font-medium">
              {SOURCE_LABELS[location.source]}
            </span>
          </div>
        </div>
      </div>

      {/* Metadata Grid */}
      <div className="px-6 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetaItem label="Site ID" value={location.sourceId} />
        <MetaItem label="Coordinates" value={`${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`} />
        {location.elevation && (
          <MetaItem label="Elevation" value={`${formatNumber(location.elevation, 1)} ft`} />
        )}
        {location.drainageArea && (
          <MetaItem label="Drainage Area" value={`${formatNumber(location.drainageArea, 1)} mi²`} />
        )}
        {location.huc && <MetaItem label="HUC" value={location.huc} />}
      </div>

      {/* Latest Readings */}
      {latestByParam.size > 0 && (
        <div className="px-6 py-4 border-t border-gray-100">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Latest Readings</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Array.from(latestByParam.entries()).map(([param, reading]) => (
              <div key={param} className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 uppercase tracking-wide">{param}</p>
                <p className="text-lg font-bold text-gray-900 mt-0.5">
                  {formatNumber(reading.value)}
                  <span className="text-xs text-gray-400 ml-1 font-normal">{reading.unit}</span>
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{relativeTime(reading.timestamp)}</p>
                {reading.qualifiers && reading.qualifiers.length > 0 && (
                  <p className="text-xs text-amber-600 mt-0.5">
                    {reading.qualifiers.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
      <p className="text-sm text-gray-900 font-medium mt-0.5">{value}</p>
    </div>
  );
}
