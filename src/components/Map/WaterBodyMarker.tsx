'use client';

import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import type { MonitoringLocation } from '@/lib/data-sources/types';

const TYPE_COLORS: Record<string, string> = {
  lake: '#3b82f6',       // blue
  reservoir: '#6366f1',  // indigo
  river: '#0ea5e9',      // sky
  stream: '#06b6d4',     // cyan
  coastal: '#14b8a6',    // teal
  wetland: '#22c55e',    // green
  spring: '#a855f7',     // purple
  well: '#f59e0b',       // amber
  estuary: '#10b981',    // emerald
  other: '#6b7280',      // gray
};

const SOURCE_LABELS: Record<string, string> = {
  usgs: 'USGS',
  noaa: 'NOAA',
  usbr: 'Bureau of Reclamation',
  usace: 'Army Corps',
  epa: 'EPA',
};

function createIcon(type: string, isSelected: boolean) {
  const color = TYPE_COLORS[type] || TYPE_COLORS.other;
  const size = isSelected ? 16 : 12;
  const border = isSelected ? '3px solid #fff' : '2px solid rgba(255,255,255,0.9)';
  const shadow = isSelected
    ? '0 0 0 2px rgba(59,130,246,0.5), 0 2px 6px rgba(0,0,0,0.3)'
    : '0 1px 4px rgba(0,0,0,0.25)';

  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      width: ${size}px;
      height: ${size}px;
      border-radius: 50%;
      background: ${color};
      border: ${border};
      box-shadow: ${shadow};
      transition: transform 0.15s;
    "></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

interface WaterBodyMarkerProps {
  location: MonitoringLocation;
  isSelected: boolean;
  onClick: () => void;
}

export function WaterBodyMarker({ location, isSelected, onClick }: WaterBodyMarkerProps) {
  return (
    <Marker
      position={[location.latitude, location.longitude]}
      icon={createIcon(location.type, isSelected)}
      eventHandlers={{ click: onClick }}
    >
      <Popup>
        <div className="min-w-[200px]">
          <h3 className="font-semibold text-sm mb-1">{location.name}</h3>
          <div className="text-xs text-gray-600 space-y-0.5">
            <p>
              <span className="inline-block w-2 h-2 rounded-full mr-1" style={{
                backgroundColor: TYPE_COLORS[location.type] || TYPE_COLORS.other,
              }} />
              {location.type} · {SOURCE_LABELS[location.source] || location.source}
            </p>
            <p>{location.state}{location.county ? `, ${location.county}` : ''}</p>
            <p className="text-gray-400">
              {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
            </p>
          </div>
          <a
            href={`/water-body/${location.source}/${location.sourceId}`}
            className="mt-2 inline-block text-xs text-blue-600 hover:text-blue-800 font-medium"
          >
            View Details →
          </a>
        </div>
      </Popup>
    </Marker>
  );
}
