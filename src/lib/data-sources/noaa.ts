import type { MonitoringLocation, Reading, SearchParams, SourceAdapter } from './types';
import { getCached, setCache, cacheKey } from '../cache';

const BASE_URL = 'https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi';
const DATA_URL = 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter';

interface NOAAStation {
  id: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  greatlakes?: boolean;
  shefcode?: string;
  details?: { self: string };
}

interface NOAADataPoint {
  t: string; // timestamp
  v: string; // value
  q?: string; // quality
  f?: string; // flags
}

export const noaaAdapter: SourceAdapter = {
  source: 'noaa',

  async searchLocations(params: SearchParams): Promise<MonitoringLocation[]> {
    const key = cacheKey('noaa', 'stations', params.state, params.query);
    const cached = getCached<MonitoringLocation[]>(key);
    if (cached) return cached;

    const url = `${BASE_URL}/stations.json?type=waterlevels`;
    const res = await fetch(url);
    if (!res.ok) return [];

    const data = await res.json();
    let stations: NOAAStation[] = data.stations || [];

    // Filter by state
    if (params.state) {
      stations = stations.filter(
        s => s.state?.toUpperCase() === params.state!.toUpperCase()
      );
    }

    // Filter by query
    if (params.query) {
      const q = params.query.toLowerCase();
      stations = stations.filter(
        s => s.name.toLowerCase().includes(q) || s.id.includes(q)
      );
    }

    // Filter by bounds
    if (params.bounds) {
      const { north, south, east, west } = params.bounds;
      stations = stations.filter(
        s =>
          s.lat >= south &&
          s.lat <= north &&
          s.lng >= west &&
          s.lng <= east
      );
    }

    const limit = params.limit || 100;
    const locations: MonitoringLocation[] = stations.slice(0, limit).map(s => ({
      id: `noaa:${s.id}`,
      source: 'noaa',
      sourceId: s.id,
      name: s.name,
      type: s.greatlakes ? 'lake' : 'coastal',
      latitude: s.lat,
      longitude: s.lng,
      state: s.state || '',
      availableParameters: ['waterLevel'],
      metadata: {
        shefcode: s.shefcode || '',
        greatlakes: s.greatlakes ? 'true' : 'false',
      },
    }));

    setCache(key, locations, 24 * 60 * 60 * 1000); // cache station list for 24h
    return locations;
  },

  async getLocation(sourceId: string): Promise<MonitoringLocation | null> {
    const key = cacheKey('noaa', 'station', sourceId);
    const cached = getCached<MonitoringLocation>(key);
    if (cached) return cached;

    const url = `${BASE_URL}/stations/${sourceId}.json`;
    const res = await fetch(url);
    if (!res.ok) return null;

    const data = await res.json();
    const s = data.stations?.[0];
    if (!s) return null;

    const location: MonitoringLocation = {
      id: `noaa:${s.id}`,
      source: 'noaa',
      sourceId: s.id,
      name: s.name,
      type: s.greatlakes ? 'lake' : 'coastal',
      latitude: s.lat,
      longitude: s.lng,
      state: s.state || '',
      availableParameters: ['waterLevel'],
      metadata: {
        shefcode: s.shefcode || '',
        greatlakes: s.greatlakes ? 'true' : 'false',
      },
    };

    setCache(key, location, 24 * 60 * 60 * 1000);
    return location;
  },

  async getLatestReadings(sourceId: string): Promise<Reading[]> {
    const key = cacheKey('noaa', 'latest', sourceId);
    const cached = getCached<Reading[]>(key);
    if (cached) return cached;

    const params = new URLSearchParams({
      station: sourceId,
      date: 'latest',
      product: 'water_level',
      datum: 'STND',
      units: 'english',
      time_zone: 'gmt',
      format: 'json',
      application: 'USWaterWatch',
    });

    const res = await fetch(`${DATA_URL}?${params}`);
    if (!res.ok) return [];

    const data = await res.json();
    const readings: Reading[] = (data.data || []).map((d: NOAADataPoint) => ({
      timestamp: d.t,
      parameter: 'waterLevel',
      value: parseFloat(d.v),
      unit: 'ft',
      datum: 'STND',
      qualifiers: d.q ? [d.q] : undefined,
    })).filter((r: Reading) => !isNaN(r.value));

    setCache(key, readings, 6 * 60 * 1000); // 6 min (NOAA updates every 6 min)
    return readings;
  },

  async getTimeSeries(
    sourceId: string,
    params: { parameter?: string; startDate?: string; endDate?: string; period?: string }
  ): Promise<Reading[]> {
    const key = cacheKey('noaa', 'ts', sourceId, params.startDate, params.endDate);
    const cached = getCached<Reading[]>(key);
    if (cached) return cached;

    const queryParams = new URLSearchParams({
      station: sourceId,
      product: 'water_level',
      datum: 'STND',
      units: 'english',
      time_zone: 'gmt',
      format: 'json',
      application: 'USWaterWatch',
    });

    if (params.startDate && params.endDate) {
      queryParams.set('begin_date', params.startDate.replace(/-/g, ''));
      queryParams.set('end_date', params.endDate.replace(/-/g, ''));
    } else {
      queryParams.set('range', '168'); // 7 days in hours
    }

    const res = await fetch(`${DATA_URL}?${queryParams}`);
    if (!res.ok) return [];

    const data = await res.json();
    const readings: Reading[] = (data.data || []).map((d: NOAADataPoint) => ({
      timestamp: d.t,
      parameter: 'waterLevel',
      value: parseFloat(d.v),
      unit: 'ft',
      datum: 'STND',
      qualifiers: d.q ? [d.q] : undefined,
    })).filter((r: Reading) => !isNaN(r.value));

    setCache(key, readings, 15 * 60 * 1000);
    return readings;
  },
};
