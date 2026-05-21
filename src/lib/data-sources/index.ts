import type { MonitoringLocation, Reading, SearchParams, SourceAdapter } from './types';
import { usgsAdapter } from './usgs';
import { noaaAdapter } from './noaa';

const adapters: SourceAdapter[] = [usgsAdapter, noaaAdapter];

function getAdapter(source: string): SourceAdapter | undefined {
  return adapters.find(a => a.source === source);
}

export async function searchAllSources(params: SearchParams): Promise<MonitoringLocation[]> {
  if (params.source) {
    const adapter = getAdapter(params.source);
    if (!adapter) return [];
    return adapter.searchLocations(params);
  }

  // Query all sources in parallel
  const results = await Promise.allSettled(
    adapters.map(a => a.searchLocations(params))
  );

  const locations: MonitoringLocation[] = [];
  for (const result of results) {
    if (result.status === 'fulfilled') {
      locations.push(...result.value);
    }
  }

  return locations;
}

export async function getLocation(
  source: string,
  sourceId: string
): Promise<MonitoringLocation | null> {
  const adapter = getAdapter(source);
  if (!adapter) return null;
  return adapter.getLocation(sourceId);
}

export async function getLatestReadings(
  source: string,
  sourceId: string
): Promise<Reading[]> {
  const adapter = getAdapter(source);
  if (!adapter) return [];
  return adapter.getLatestReadings(sourceId);
}

export async function getTimeSeries(
  source: string,
  sourceId: string,
  params: { parameter?: string; startDate?: string; endDate?: string; period?: string }
): Promise<Reading[]> {
  const adapter = getAdapter(source);
  if (!adapter) return [];
  return adapter.getTimeSeries(sourceId, params);
}

export { usgsAdapter, noaaAdapter };
