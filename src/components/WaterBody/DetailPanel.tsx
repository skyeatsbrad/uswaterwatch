'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import type { MonitoringLocation, Reading } from '@/lib/data-sources/types';
import { formatNumber, relativeTime } from '@/lib/utils';

const WaterLevelChart = dynamic(() => import('@/components/Charts/WaterLevelChart'), {
  ssr: false,
  loading: () => <div className="h-[200px] bg-gray-50 rounded-lg animate-pulse" />,
});

const TYPE_ICONS: Record<string, string> = {
  stream: '🏞️',
  lake: '🏊',
  river: '🌊',
  coastal: '⚓',
  spring: '💧',
  well: '🕳️',
  wetland: '🌿',
  estuary: '🦀',
  reservoir: '🏗️',
  other: '📍',
};

const SOURCE_LABELS: Record<string, string> = {
  usgs: 'USGS',
  noaa: 'NOAA',
};

type TimeRange = 'P1D' | 'P7D' | 'P30D';

interface DetailPanelProps {
  location: MonitoringLocation;
  onClose: () => void;
}

export default function DetailPanel({ location, onClose }: DetailPanelProps) {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [timeSeries, setTimeSeries] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(true);
  const [tsLoading, setTsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>('P7D');
  const [visible, setVisible] = useState(false);

  // Animate in
  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  // Fetch latest readings
  useEffect(() => {
    setLoading(true);
    fetch(`/api/water-body/${location.source}/${location.sourceId}?mode=detail`)
      .then(r => r.json())
      .then(data => {
        setReadings(data.readings || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [location.source, location.sourceId]);

  // Fetch time series
  useEffect(() => {
    setTsLoading(true);
    fetch(`/api/water-body/${location.source}/${location.sourceId}?mode=timeseries&period=${timeRange}`)
      .then(r => r.json())
      .then(data => {
        setTimeSeries(data.readings || []);
        setTsLoading(false);
      })
      .catch(() => setTsLoading(false));
  }, [location.source, location.sourceId, timeRange]);

  // Latest readings by parameter
  const latestByParam = new Map<string, Reading>();
  for (const r of readings) {
    const existing = latestByParam.get(r.parameter);
    if (!existing || new Date(r.timestamp) > new Date(existing.timestamp)) {
      latestByParam.set(r.parameter, r);
    }
  }

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 300);
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/20 z-[1001] transition-opacity duration-300 ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={handleClose}
      />

      {/* Panel */}
      <div
        className={`absolute top-0 right-0 bottom-0 w-full sm:w-[420px] bg-white z-[1002] shadow-2xl
          flex flex-col transform transition-transform duration-300 ease-out
          ${visible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Panel Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-4 text-white shrink-0">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 pr-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">{TYPE_ICONS[location.type] || TYPE_ICONS.other}</span>
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-medium">
                  {location.type}
                </span>
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-medium">
                  {SOURCE_LABELS[location.source] || location.source}
                </span>
              </div>
              <h2 className="text-base font-bold leading-tight truncate">
                {location.name}
              </h2>
              <p className="text-blue-100 text-xs mt-1">
                {location.state} · {location.latitude.toFixed(4)}°, {location.longitude.toFixed(4)}°
              </p>
            </div>
            <button
              onClick={handleClose}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors shrink-0"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Latest Readings */}
          <div className="px-5 py-4">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Latest Readings
            </h3>
            {loading ? (
              <div className="grid grid-cols-2 gap-3">
                {[1, 2].map(i => (
                  <div key={i} className="h-20 bg-gray-50 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : latestByParam.size > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {Array.from(latestByParam.entries()).map(([param, reading]) => (
                  <div key={param} className="bg-gradient-to-br from-gray-50 to-blue-50/30 rounded-xl p-3.5 border border-gray-100">
                    <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">{param}</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1 tabular-nums">
                      {formatNumber(reading.value)}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-gray-400">{reading.unit}</span>
                      <span className="text-[10px] text-gray-400">{relativeTime(reading.timestamp)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 bg-gray-50 rounded-xl">
                <p className="text-gray-400 text-sm">No recent readings available</p>
              </div>
            )}
          </div>

          {/* Time Series Chart */}
          <div className="px-5 pb-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Time Series
              </h3>
              <div className="flex bg-gray-100 rounded-lg p-0.5">
                {([
                  { label: '24h', value: 'P1D' },
                  { label: '7d', value: 'P7D' },
                  { label: '30d', value: 'P30D' },
                ] as { label: string; value: TimeRange }[]).map(tr => (
                  <button
                    key={tr.value}
                    onClick={() => setTimeRange(tr.value)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all ${
                      timeRange === tr.value
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {tr.label}
                  </button>
                ))}
              </div>
            </div>
            {tsLoading ? (
              <div className="h-[200px] bg-gray-50 rounded-xl animate-pulse" />
            ) : (
              <div className="bg-gray-50/50 rounded-xl p-3 border border-gray-100">
                <WaterLevelChart readings={timeSeries} height={200} />
              </div>
            )}
          </div>

          {/* Station Info */}
          <div className="px-5 pb-4">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Station Info
            </h3>
            <div className="bg-gray-50 rounded-xl divide-y divide-gray-100">
              <InfoRow label="Site ID" value={location.sourceId} />
              <InfoRow label="Source" value={SOURCE_LABELS[location.source] || location.source} />
              <InfoRow label="Type" value={location.type} />
              <InfoRow label="State" value={location.state} />
              {location.elevation && (
                <InfoRow label="Elevation" value={`${formatNumber(location.elevation, 1)} ft`} />
              )}
              {location.drainageArea && (
                <InfoRow label="Drainage Area" value={`${formatNumber(location.drainageArea, 1)} mi²`} />
              )}
              {location.huc && <InfoRow label="HUC" value={location.huc} />}
            </div>
          </div>

          {/* External Link */}
          <div className="px-5 pb-6">
            <a
              href={location.source === 'usgs'
                ? `https://waterdata.usgs.gov/nwis/uv?site_no=${location.sourceId}`
                : `https://tidesandcurrents.noaa.gov/stationhome.html?id=${location.sourceId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-colors"
            >
              View on {SOURCE_LABELS[location.source] || location.source} website
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>

          {/* Attribution */}
          <div className="px-5 pb-4 text-center">
            <p className="text-[10px] text-gray-300">
              Data may be provisional and subject to revision
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-xs text-gray-900 font-medium font-mono">{value}</span>
    </div>
  );
}
