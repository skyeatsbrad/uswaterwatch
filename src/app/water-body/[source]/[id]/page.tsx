'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useWaterBodyDetail, useTimeSeries } from '@/hooks/useReadings';
import DetailCard from '@/components/WaterBody/DetailCard';
import ReadingsTable from '@/components/WaterBody/ReadingsTable';
import Loading from '@/components/ui/Loading';
import { use } from 'react';

const WaterLevelChart = dynamic(() => import('@/components/Charts/WaterLevelChart'), {
  ssr: false,
  loading: () => <div className="h-[300px] bg-gray-50 rounded-lg animate-pulse" />,
});

const WaterMap = dynamic(() => import('@/components/Map/WaterMap'), {
  ssr: false,
  loading: () => <div className="h-[300px] bg-gray-100 rounded-lg animate-pulse" />,
});

type TimeRange = 'P1D' | 'P7D' | 'P30D' | 'P365D';

const TIME_RANGES: { label: string; value: TimeRange }[] = [
  { label: '24h', value: 'P1D' },
  { label: '7 days', value: 'P7D' },
  { label: '30 days', value: 'P30D' },
  { label: '1 year', value: 'P365D' },
];

export default function WaterBodyPage({
  params,
}: {
  params: Promise<{ source: string; id: string }>;
}) {
  const { source, id } = use(params);
  const [timeRange, setTimeRange] = useState<TimeRange>('P7D');
  const [activeTab, setActiveTab] = useState<'chart' | 'table'>('chart');

  const { location, readings, isLoading, error } = useWaterBodyDetail(source, id);
  const { readings: timeSeriesData, isLoading: tsLoading } = useTimeSeries(
    source, id, { period: timeRange }
  );

  if (isLoading) return <Loading />;

  if (error || !location) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Not Found</h2>
          <p className="text-gray-500">Could not find this monitoring location.</p>
          <a href="/" className="mt-4 inline-block text-blue-600 hover:text-blue-800 text-sm font-medium">
            ← Back to Map
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Back link */}
        <a href="/" className="text-sm text-blue-600 hover:text-blue-800 font-medium">
          ← Back to Map
        </a>

        {/* Detail Card */}
        <DetailCard location={location} readings={readings} />

        {/* Mini Map */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="h-[250px]">
            <WaterMap
              locations={[location]}
              center={[location.latitude, location.longitude]}
              zoom={12}
              selectedId={location.id}
            />
          </div>
        </div>

        {/* Time Series Section */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-semibold text-gray-700">Time Series</h2>
              {/* Tab switcher */}
              <div className="flex bg-gray-100 rounded-lg p-0.5">
                <button
                  onClick={() => setActiveTab('chart')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    activeTab === 'chart' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
                  }`}
                >
                  Chart
                </button>
                <button
                  onClick={() => setActiveTab('table')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    activeTab === 'table' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
                  }`}
                >
                  Table
                </button>
              </div>
            </div>

            {/* Time range picker */}
            <div className="flex bg-gray-100 rounded-lg p-0.5">
              {TIME_RANGES.map(tr => (
                <button
                  key={tr.value}
                  onClick={() => setTimeRange(tr.value)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    timeRange === tr.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
                  }`}
                >
                  {tr.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {tsLoading ? (
              <div className="h-[300px] flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : activeTab === 'chart' ? (
              <WaterLevelChart readings={timeSeriesData} />
            ) : (
              <ReadingsTable readings={timeSeriesData} />
            )}
          </div>
        </div>

        {/* Source Attribution */}
        <div className="text-center text-xs text-gray-400 pb-6">
          Data provided by {location.source.toUpperCase()}. Values may be provisional and subject to revision.
        </div>
      </div>
    </div>
  );
}
