'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { MonitoringLocation } from '@/lib/data-sources/types';
import { WaterBodyMarker } from './WaterBodyMarker';

// Fix Leaflet default icon path issue in Next.js
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface WaterMapProps {
  locations: MonitoringLocation[];
  onBoundsChange?: (bounds: { north: number; south: number; east: number; west: number }) => void;
  onLocationClick?: (location: MonitoringLocation) => void;
  selectedId?: string;
  center?: [number, number];
  zoom?: number;
}

function BoundsWatcher({ onBoundsChange }: {
  onBoundsChange?: (bounds: { north: number; south: number; east: number; west: number }) => void;
}) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const emitBounds = useCallback((map: L.Map) => {
    if (!onBoundsChange) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const bounds = map.getBounds();
      onBoundsChange({
        north: bounds.getNorth(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        west: bounds.getWest(),
      });
    }, 600);
  }, [onBoundsChange]);

  const map = useMapEvents({
    moveend: () => emitBounds(map),
    zoomend: () => emitBounds(map),
  });

  useEffect(() => {
    if (!onBoundsChange) return;
    // Initial bounds emit (no debounce)
    const bounds = map.getBounds();
    onBoundsChange({
      north: bounds.getNorth(),
      south: bounds.getSouth(),
      east: bounds.getEast(),
      west: bounds.getWest(),
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

function FlyToLocation({ center, zoom }: { center?: [number, number]; zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom || map.getZoom(), { duration: 1.5 });
    }
  }, [map, center, zoom]);
  return null;
}

export default function WaterMap({
  locations,
  onBoundsChange,
  onLocationClick,
  selectedId,
  center: initialCenter,
  zoom: initialZoom,
}: WaterMapProps) {
  const [center] = useState<[number, number]>(initialCenter || [39.8283, -98.5795]);
  const [zoom] = useState(initialZoom || 5);

  const handleBoundsChange = useCallback(
    (bounds: { north: number; south: number; east: number; west: number }) => {
      onBoundsChange?.(bounds);
    },
    [onBoundsChange]
  );

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      className="h-full w-full"
      zoomControl={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <BoundsWatcher onBoundsChange={handleBoundsChange} />
      {initialCenter && <FlyToLocation center={initialCenter} zoom={initialZoom} />}

      <MarkerClusterGroup
        chunkedLoading
        maxClusterRadius={60}
        spiderfyOnMaxZoom
        showCoverageOnHover={false}
      >
        {locations.map(loc => (
          <WaterBodyMarker
            key={loc.id}
            location={loc}
            isSelected={loc.id === selectedId}
            onClick={() => onLocationClick?.(loc)}
          />
        ))}
      </MarkerClusterGroup>
    </MapContainer>
  );
}
