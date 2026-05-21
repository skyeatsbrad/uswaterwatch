import type { WaterBodyType } from './data-sources/types';

// Map USGS site type codes to our unified types
const USGS_SITE_TYPE_MAP: Record<string, WaterBodyType> = {
  'ST': 'stream',
  'ST-CA': 'stream',
  'ST-DCH': 'stream',
  'ST-TS': 'stream',
  'LK': 'lake',
  'SP': 'spring',
  'GW': 'well',
  'GW-MW': 'well',
  'WE': 'wetland',
  'ES': 'estuary',
  'OC': 'coastal',
  'OC-CO': 'coastal',
  'AT': 'other',
  'FA': 'other',
};

export function usgsTypeToWaterBodyType(siteType: string): WaterBodyType {
  return USGS_SITE_TYPE_MAP[siteType] || 'other';
}

// Map USGS parameter codes to human-readable names
const USGS_PARAM_MAP: Record<string, { name: string; unit: string }> = {
  '00060': { name: 'discharge', unit: 'cfs' },
  '00065': { name: 'waterLevel', unit: 'ft' },
  '00010': { name: 'temperature', unit: '°C' },
  '00045': { name: 'precipitation', unit: 'in' },
  '00300': { name: 'dissolvedOxygen', unit: 'mg/L' },
  '00400': { name: 'pH', unit: 'standard units' },
  '63680': { name: 'turbidity', unit: 'FNU' },
  '00095': { name: 'specificConductance', unit: 'µS/cm' },
};

export function usgsParamInfo(code: string): { name: string; unit: string } {
  return USGS_PARAM_MAP[code] || { name: `param_${code}`, unit: 'unknown' };
}

export function formatStateName(stateCode: string): string {
  const states: Record<string, string> = {
    AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
    CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
    HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
    KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
    MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
    MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
    NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
    OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
    SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
    VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
    DC: 'District of Columbia', PR: 'Puerto Rico', VI: 'Virgin Islands',
    GU: 'Guam', AS: 'American Samoa', MP: 'Northern Mariana Islands',
  };
  return states[stateCode] || stateCode;
}

// USGS state FIPS codes
export const STATE_FIPS: Record<string, string> = {
  AL: '01', AK: '02', AZ: '04', AR: '05', CA: '06',
  CO: '08', CT: '09', DE: '10', DC: '11', FL: '12',
  GA: '13', HI: '15', ID: '16', IL: '17', IN: '18',
  IA: '19', KS: '20', KY: '21', LA: '22', ME: '23',
  MD: '24', MA: '25', MI: '26', MN: '27', MS: '28',
  MO: '29', MT: '30', NE: '31', NV: '32', NH: '33',
  NJ: '34', NM: '35', NY: '36', NC: '37', ND: '38',
  OH: '39', OK: '40', OR: '41', PA: '42', PR: '72',
  RI: '44', SC: '45', SD: '46', TN: '47', TX: '48',
  UT: '49', VT: '50', VA: '51', VI: '78', WA: '53',
  WV: '54', WI: '55', WY: '56',
};

export function fipsToState(fips: string): string {
  const entry = Object.entries(STATE_FIPS).find(([, v]) => v === fips);
  return entry ? entry[0] : fips;
}

export function formatNumber(n: number, decimals = 2): string {
  return n.toLocaleString('en-US', { maximumFractionDigits: decimals });
}

export function relativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
