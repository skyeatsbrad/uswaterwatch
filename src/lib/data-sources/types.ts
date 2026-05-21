// Unified data types for all water monitoring sources

export type DataSource = 'usgs' | 'noaa' | 'usbr' | 'usace' | 'epa';

export type WaterBodyType =
  | 'lake'
  | 'reservoir'
  | 'river'
  | 'stream'
  | 'coastal'
  | 'wetland'
  | 'spring'
  | 'well'
  | 'estuary'
  | 'other';

export interface MonitoringLocation {
  id: string; // source-prefixed: "usgs:01646500"
  source: DataSource;
  sourceId: string;
  name: string;
  type: WaterBodyType;
  latitude: number;
  longitude: number;
  state: string;
  county?: string;
  huc?: string;
  elevation?: number;
  drainageArea?: number;
  availableParameters: string[];
  latestReadings?: Reading[];
  metadata: Record<string, string>;
}

export interface Reading {
  timestamp: string;
  parameter: string;
  value: number;
  unit: string;
  sourceParameterCode?: string;
  statistic?: 'instantaneous' | 'daily_mean' | 'min' | 'max';
  datum?: string;
  qualifiers?: string[];
}

export interface SearchParams {
  query?: string;
  state?: string;
  type?: WaterBodyType;
  source?: DataSource;
  bounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  limit?: number;
}

export interface SearchResult {
  locations: MonitoringLocation[];
  total: number;
  source: DataSource;
}

export interface TimeSeriesParams {
  locationId: string;
  source: DataSource;
  parameter?: string;
  startDate?: string;
  endDate?: string;
  period?: string; // e.g. "P7D" for 7 days
}

// Source adapter interface — each data source implements this
export interface SourceAdapter {
  source: DataSource;
  searchLocations(params: SearchParams): Promise<MonitoringLocation[]>;
  getLocation(sourceId: string): Promise<MonitoringLocation | null>;
  getLatestReadings(sourceId: string): Promise<Reading[]>;
  getTimeSeries(sourceId: string, params: Omit<TimeSeriesParams, 'locationId' | 'source'>): Promise<Reading[]>;
}
