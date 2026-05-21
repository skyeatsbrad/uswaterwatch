import type { MonitoringLocation, Reading, SearchParams, SourceAdapter } from './types';
import { getCached, setCache, cacheKey } from '../cache';
import { usgsTypeToWaterBodyType, usgsParamInfo, fipsToState, STATE_FIPS } from '../utils';

const BASE_URL = 'https://waterservices.usgs.gov/nwis';

interface USGSSiteResponse {
  value: {
    timeSeries: USGSTimeSeries[];
  };
}

interface USGSTimeSeries {
  sourceInfo: {
    siteName: string;
    siteCode: { value: string; network: string }[];
    geoLocation: {
      geogLocation: { latitude: number; longitude: number };
    };
    siteProperty: { name: string; value: string }[];
  };
  variable: {
    variableCode: { value: string }[];
    variableName: string;
    unit: { unitCode: string };
    noDataValue: number;
  };
  values: {
    value: { value: string; dateTime: string; qualifiers: string[] }[];
  }[];
}

interface USGSSiteListResponse {
  value: {
    timeSeries: USGSTimeSeries[];
  };
}

// Site service returns tab-delimited (RDB) format
async function fetchSites(params: URLSearchParams): Promise<MonitoringLocation[]> {
  const url = `${BASE_URL}/site/?${params.toString()}&format=rdb&siteOutput=expanded`;
  const key = cacheKey('usgs', 'sites', url);
  const cached = getCached<MonitoringLocation[]>(key);
  if (cached) return cached;

  const res = await fetch(url, {
    headers: { 'Accept-Encoding': 'gzip' },
  });
  if (!res.ok) {
    console.error(`USGS site fetch failed: ${res.status} ${res.statusText}`);
    return [];
  }

  const text = await res.text();
  const locations = parseRdbSites(text);
  setCache(key, locations, 60 * 60 * 1000); // 1 hour for site metadata
  return locations;
}

function parseRdbSites(rdb: string): MonitoringLocation[] {
  const lines = rdb.split('\n');
  // Find header line (first non-comment, non-empty line)
  let headerIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line && !line.startsWith('#')) {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) return [];

  const headers = lines[headerIdx].split('\t').map(h => h.trim());
  // Skip the format line (line after headers)
  const dataStart = headerIdx + 2;

  const locations: MonitoringLocation[] = [];
  for (let i = dataStart; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const fields = line.split('\t');
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = fields[idx] || '';
    });

    const siteNo = row['site_no'];
    const lat = parseFloat(row['dec_lat_va']);
    const lng = parseFloat(row['dec_long_va']);
    if (!siteNo || isNaN(lat) || isNaN(lng)) continue;

    const siteType = row['site_tp_cd'] || 'OT';
    const stateCode = row['state_cd'] || '';

    locations.push({
      id: `usgs:${siteNo}`,
      source: 'usgs',
      sourceId: siteNo,
      name: row['station_nm'] || `USGS ${siteNo}`,
      type: usgsTypeToWaterBodyType(siteType),
      latitude: lat,
      longitude: lng,
      state: fipsToState(stateCode),
      county: row['county_nm'] || undefined,
      huc: row['huc_cd'] || undefined,
      elevation: row['alt_va'] ? parseFloat(row['alt_va']) : undefined,
      drainageArea: row['drain_area_va'] ? parseFloat(row['drain_area_va']) : undefined,
      availableParameters: [],
      metadata: {
        siteType,
        agency: row['agency_cd'] || 'USGS',
        altDatum: row['alt_datum_cd'] || '',
        coordDatum: row['coord_datum_cd'] || '',
      },
    });
  }
  return locations;
}

async function fetchInstantaneousValues(
  siteId: string,
  parameterCd?: string
): Promise<Reading[]> {
  const params = new URLSearchParams({
    format: 'json',
    sites: siteId,
    siteStatus: 'active',
  });
  if (parameterCd) {
    params.set('parameterCd', parameterCd);
  }

  const url = `${BASE_URL}/iv/?${params.toString()}`;
  const key = cacheKey('usgs', 'iv', siteId, parameterCd);
  const cached = getCached<Reading[]>(key);
  if (cached) return cached;

  const res = await fetch(url);
  if (!res.ok) return [];

  const data: USGSSiteResponse = await res.json();
  const readings = parseTimeSeriesResponse(data);
  setCache(key, readings, 15 * 60 * 1000); // 15 min for real-time
  return readings;
}

async function fetchDailyValues(
  siteId: string,
  parameterCd?: string,
  startDate?: string,
  endDate?: string,
  period?: string
): Promise<Reading[]> {
  const params = new URLSearchParams({
    format: 'json',
    sites: siteId,
  });
  if (parameterCd) params.set('parameterCd', parameterCd);
  if (startDate) params.set('startDT', startDate);
  if (endDate) params.set('endDT', endDate);
  if (period && !startDate) params.set('period', period);

  const url = `${BASE_URL}/dv/?${params.toString()}`;
  const key = cacheKey('usgs', 'dv', siteId, parameterCd, startDate, endDate, period);
  const cached = getCached<Reading[]>(key);
  if (cached) return cached;

  const res = await fetch(url);
  if (!res.ok) return [];

  const data: USGSSiteResponse = await res.json();
  const readings = parseTimeSeriesResponse(data, 'daily_mean');
  setCache(key, readings, 60 * 60 * 1000); // 1 hour for daily values
  return readings;
}

function parseTimeSeriesResponse(
  data: USGSSiteResponse,
  defaultStat: Reading['statistic'] = 'instantaneous'
): Reading[] {
  const readings: Reading[] = [];

  for (const ts of data.value?.timeSeries || []) {
    const paramCode = ts.variable?.variableCode?.[0]?.value || '';
    const paramInfo = usgsParamInfo(paramCode);
    const noData = ts.variable?.noDataValue ?? -999999;
    const unitCode = ts.variable?.unit?.unitCode || paramInfo.unit;

    for (const valueSet of ts.values || []) {
      for (const v of valueSet.value || []) {
        const numVal = parseFloat(v.value);
        if (isNaN(numVal) || numVal === noData) continue;

        readings.push({
          timestamp: v.dateTime,
          parameter: paramInfo.name,
          value: numVal,
          unit: unitCode,
          sourceParameterCode: paramCode,
          statistic: defaultStat,
          qualifiers: v.qualifiers?.length ? v.qualifiers : undefined,
        });
      }
    }
  }

  return readings;
}

export const usgsAdapter: SourceAdapter = {
  source: 'usgs',

  async searchLocations(params: SearchParams): Promise<MonitoringLocation[]> {
    const searchParams = new URLSearchParams({
      siteStatus: 'active',
      hasDataTypeCd: 'iv', // only sites with instantaneous values
    });

    if (params.query) {
      if (/^\d+$/.test(params.query)) {
        searchParams.set('sites', params.query);
      } else {
        searchParams.set('siteNameMatchOperator', 'any');
        searchParams.set('siteName', params.query);
        // USGS requires a major filter (state, bBox, or sites) alongside name search.
        // If no state or bounds given, we can't search by name alone.
        if (!params.state && !params.bounds) {
          return [];
        }
      }
    }

    // If no query and no bounds and no state, nothing to search
    if (!params.query && !params.bounds && !params.state) {
      return [];
    }

    if (params.state) {
      const fips = STATE_FIPS[params.state.toUpperCase()];
      if (fips) searchParams.set('stateCd', params.state.toUpperCase());
    }

    if (params.type) {
      const typeMap: Record<string, string> = {
        lake: 'LK',
        reservoir: 'LK',
        stream: 'ST',
        river: 'ST',
        spring: 'SP',
        well: 'GW',
        wetland: 'WE',
        estuary: 'ES',
        coastal: 'OC',
      };
      const usgsType = typeMap[params.type];
      if (usgsType) searchParams.set('siteType', usgsType);
    }

    if (params.bounds) {
      // USGS has strict bBox limits that vary by latitude.
      // Skip if either dimension exceeds ~4 degrees to be safe.
      const latRange = params.bounds.north - params.bounds.south;
      const lngRange = Math.abs(params.bounds.east - params.bounds.west);
      if (latRange > 4 || lngRange > 4) {
        return [];
      }
      searchParams.set('bBox', [
        params.bounds.west,
        params.bounds.south,
        params.bounds.east,
        params.bounds.north,
      ].join(','));
    }

    const limit = params.limit || 100;

    const locations = await fetchSites(searchParams);
    return locations.slice(0, limit);
  },

  async getLocation(sourceId: string): Promise<MonitoringLocation | null> {
    const params = new URLSearchParams({
      sites: sourceId,
      siteStatus: 'all',
    });
    const locations = await fetchSites(params);
    return locations[0] || null;
  },

  async getLatestReadings(sourceId: string): Promise<Reading[]> {
    return fetchInstantaneousValues(sourceId);
  },

  async getTimeSeries(
    sourceId: string,
    params: { parameter?: string; startDate?: string; endDate?: string; period?: string }
  ): Promise<Reading[]> {
    if (params.startDate || params.endDate || params.period) {
      return fetchDailyValues(
        sourceId,
        params.parameter,
        params.startDate,
        params.endDate,
        params.period
      );
    }
    return fetchInstantaneousValues(sourceId, params.parameter);
  },
};
