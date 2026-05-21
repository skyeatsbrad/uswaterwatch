'use client';

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import SearchBar from '@/components/Search/SearchBar';
import DetailPanel from '@/components/WaterBody/DetailPanel';
import { useSearchLocations, useMapLocations } from '@/hooks/useWaterBodies';
import type { MonitoringLocation } from '@/lib/data-sources/types';

const WaterMap = dynamic(() => import('@/components/Map/WaterMap'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-gradient-to-b from-blue-50 to-gray-100">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-gray-400 font-medium">Loading map...</p>
      </div>
    </div>
  ),
});

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [bounds, setBounds] = useState<{
    north: number; south: number; east: number; west: number;
  } | null>(null);
  const [flyTo, setFlyTo] = useState<[number, number] | undefined>();
  const [selectedLocation, setSelectedLocation] = useState<MonitoringLocation | null>(null);

  const { locations: searchResults, isLoading: searchLoading } = useSearchLocations(
    searchQuery,
    { bounds: bounds || undefined }
  );
  const { locations: mapLocations, isLoading: mapLoading } = useMapLocations(bounds);

  const allLocations = searchQuery.length >= 2 ? searchResults : mapLocations;

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const handleLocationSelect = useCallback((location: MonitoringLocation) => {
    setFlyTo([location.latitude, location.longitude]);
  }, []);

  const handleLocationClick = useCallback((location: MonitoringLocation) => {
    setSelectedLocation(location);
  }, []);

  const handleBoundsChange = useCallback((newBounds: {
    north: number; south: number; east: number; west: number;
  }) => {
    setBounds(newBounds);
  }, []);

  return (
    <div className="relative" style={{ height: 'calc(100vh - 49px)' }}>
      {/* Search overlay */}
      <div className="absolute top-3 left-3 right-3 z-[1000] flex justify-center pointer-events-none">
        <div className="pointer-events-auto w-full max-w-md">
          <SearchBar
            onSearch={handleSearch}
            onLocationSelect={handleLocationSelect}
            results={searchResults}
            isLoading={searchLoading}
          />
        </div>
      </div>

      {/* Map */}
      <WaterMap
        locations={allLocations}
        onBoundsChange={handleBoundsChange}
        onLocationClick={handleLocationClick}
        selectedId={selectedLocation?.id}
        center={flyTo}
      />

      {/* Bottom info bar */}
      <div className="absolute bottom-3 left-3 z-[1000]">
        <div className="bg-white/95 backdrop-blur-sm rounded-xl px-4 py-2 text-xs text-gray-500 shadow-md border border-gray-200/60 flex items-center gap-2">
          {mapLoading && (
            <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          )}
          {allLocations.length > 0 ? (
            <>
              <span className="font-semibold text-gray-700">{allLocations.length.toLocaleString()}</span>
              <span>monitoring stations</span>
              <span className="text-gray-300">·</span>
              <span>Click a marker for details</span>
            </>
          ) : (
            <span>Zoom in or search to find water monitoring stations</span>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="absolute bottom-3 right-3 z-[1000]">
        <div className="bg-white/95 backdrop-blur-sm rounded-xl px-3 py-2 shadow-md border border-gray-200/60">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            {[
              { color: '#06b6d4', label: 'Stream' },
              { color: '#3b82f6', label: 'Lake' },
              { color: '#14b8a6', label: 'Coastal' },
              { color: '#22c55e', label: 'Wetland' },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm" style={{ background: item.color }} />
                <span className="text-[10px] text-gray-500">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detail Panel (slide-out) */}
      {selectedLocation && (
        <DetailPanel
          location={selectedLocation}
          onClose={() => setSelectedLocation(null)}
        />
      )}
    </div>
  );
}
