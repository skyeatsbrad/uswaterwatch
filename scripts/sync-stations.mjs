/**
 * Sync script — fetches all active USGS real-time sites and NOAA water level
 * stations and stores them in the local SQLite database for fast map queries.
 *
 * Usage: node scripts/sync-stations.mjs
 */

import Database from 'better-sqlite3';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = resolve(__dirname, '..', 'prisma', 'dev.db');

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
  'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY',
  'DC','PR','VI','GU','AS',
];

// USGS site type code → our type
const USGS_TYPE_MAP = {
  'ST': 'stream',
  'LK': 'lake',
  'SP': 'spring',
  'GW': 'well',
  'ES': 'estuary',
  'OC': 'coastal',
  'AT': 'atmospheric',
  'WE': 'wetland',
};

function parseRDB(text) {
  const lines = text.split('\n');
  const dataLines = lines.filter(l => !l.startsWith('#') && l.trim());
  if (dataLines.length < 2) return [];

  const headers = dataLines[0].split('\t').map(h => h.trim());
  // Skip format line (second line)
  const rows = [];
  for (let i = 2; i < dataLines.length; i++) {
    const values = dataLines[i].split('\t');
    const row = {};
    headers.forEach((h, j) => { row[h] = values[j]?.trim() || ''; });
    rows.push(row);
  }
  return rows;
}

async function fetchUSGSState(stateCd) {
  const params = new URLSearchParams({
    format: 'rdb',
    stateCd,
    siteOutput: 'expanded',
    siteStatus: 'active',
    hasDataTypeCd: 'iv', // only sites with real-time data
    siteType: 'ST,LK,SP,ES,OC,WE', // water body types
  });
  const url = `https://waterservices.usgs.gov/nwis/site/?${params}`;

  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const text = await res.text();
    const rows = parseRDB(text);

    return rows.map(r => ({
      id: `usgs:${r.site_no}`,
      source: 'usgs',
      sourceId: r.site_no,
      name: r.station_nm || r.site_no,
      type: USGS_TYPE_MAP[r.site_tp_cd] || 'other',
      latitude: parseFloat(r.dec_lat_va) || 0,
      longitude: parseFloat(r.dec_long_va) || 0,
      state: r.state_cd || stateCd,
      county: r.county_cd || null,
      huc: r.huc_cd || null,
      elevation: r.alt_va ? parseFloat(r.alt_va) : null,
      drainageArea: r.drain_area_va ? parseFloat(r.drain_area_va) : null,
      availableParams: '["waterLevel","discharge","temperature"]',
      metadata: JSON.stringify({
        siteType: r.site_tp_cd || '',
        agency: r.agency_cd || 'USGS',
      }),
    })).filter(s => s.latitude !== 0 && s.longitude !== 0);
  } catch (e) {
    console.error(`  ✗ ${stateCd}: ${e.message}`);
    return [];
  }
}

async function fetchNOAAStations() {
  const url = 'https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=waterlevels';
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  const stations = data.stations || [];

  return stations.map(s => ({
    id: `noaa:${s.id}`,
    source: 'noaa',
    sourceId: s.id,
    name: s.name,
    type: s.greatlakes ? 'lake' : 'coastal',
    latitude: s.lat || 0,
    longitude: s.lng || 0,
    state: s.state || '',
    county: null,
    huc: null,
    elevation: null,
    drainageArea: null,
    availableParams: '["waterLevel"]',
    metadata: JSON.stringify({
      shefcode: s.shefcode || '',
      greatlakes: s.greatlakes ? 'true' : 'false',
    }),
  })).filter(s => s.latitude !== 0 && s.longitude !== 0);
}

async function main() {
  console.log('🌊 US Water Watch — Station Sync');
  console.log(`   Database: ${DB_PATH}\n`);

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');

  const insert = db.prepare(`
    INSERT OR REPLACE INTO Station
    (id, source, sourceId, name, type, latitude, longitude, state, county, huc,
     elevation, drainageArea, availableParams, metadata, lastSyncedAt)
    VALUES
    (@id, @source, @sourceId, @name, @type, @latitude, @longitude, @state, @county, @huc,
     @elevation, @drainageArea, @availableParams, @metadata, datetime('now'))
  `);

  const insertMany = db.transaction((stations) => {
    for (const s of stations) insert.run(s);
  });

  // --- NOAA ---
  console.log('📡 Fetching NOAA stations...');
  const noaaStations = await fetchNOAAStations();
  insertMany(noaaStations);
  console.log(`   ✓ ${noaaStations.length} NOAA stations saved\n`);

  // --- USGS (state by state, 5 concurrent) ---
  console.log('📡 Fetching USGS sites (state by state)...');
  let totalUSGS = 0;
  const concurrency = 5;

  for (let i = 0; i < US_STATES.length; i += concurrency) {
    const batch = US_STATES.slice(i, i + concurrency);
    const results = await Promise.allSettled(
      batch.map(async (st) => {
        const sites = await fetchUSGSState(st);
        return { state: st, sites };
      })
    );

    for (const r of results) {
      if (r.status === 'fulfilled' && r.value.sites.length > 0) {
        insertMany(r.value.sites);
        totalUSGS += r.value.sites.length;
        console.log(`   ✓ ${r.value.state}: ${r.value.sites.length} sites`);
      } else if (r.status === 'fulfilled') {
        console.log(`   - ${r.value.state}: 0 sites`);
      }
    }
  }

  console.log(`\n✅ Sync complete: ${noaaStations.length} NOAA + ${totalUSGS} USGS = ${noaaStations.length + totalUSGS} total stations`);

  const count = db.prepare('SELECT COUNT(*) as count FROM Station').get();
  console.log(`   Database has ${count.count} stations indexed.`);

  db.close();
}

main().catch(e => { console.error(e); process.exit(1); });
