import { NextRequest } from 'next/server';
import { searchAllSources } from '@/lib/data-sources';
import { getCached, setCache, cacheKey } from '@/lib/cache';
import type { DataSource, WaterBodyType, SearchParams, MonitoringLocation } from '@/lib/data-sources/types';

// Use better-sqlite3 directly for fast bounds queries (avoids Prisma overhead)
let db: ReturnType<typeof import('better-sqlite3')> | null = null;
function getDB() {
  if (!db) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Database = require('better-sqlite3');
      const path = require('path');
      db = new Database(path.join(process.cwd(), 'prisma', 'dev.db'), { readonly: true });
    } catch {
      return null;
    }
  }
  return db;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = searchParams.get('q') || '';
  const state = searchParams.get('state') || undefined;
  const type = searchParams.get('type') as WaterBodyType | undefined;
  const source = searchParams.get('source') as DataSource | undefined;
  const limit = parseInt(searchParams.get('limit') || '50', 10);

  const north = searchParams.get('north');
  const south = searchParams.get('south');
  const east = searchParams.get('east');
  const west = searchParams.get('west');

  // Round bounds to reduce cache cardinality (1 decimal ≈ 11km)
  const roundedBounds = north && south && east && west ? {
    north: Math.round(parseFloat(north) * 10) / 10,
    south: Math.round(parseFloat(south) * 10) / 10,
    east: Math.round(parseFloat(east) * 10) / 10,
    west: Math.round(parseFloat(west) * 10) / 10,
  } : null;

  // Check server-side cache first
  const ck = cacheKey('search', query, state, type, source,
    roundedBounds ? `${roundedBounds.north},${roundedBounds.south},${roundedBounds.east},${roundedBounds.west}` : '');
  const cached = getCached<MonitoringLocation[]>(ck);
  if (cached) {
    return Response.json({ locations: cached, total: cached.length, cached: true });
  }

  // Try local SQLite for bounds-based queries (fast, no network)
  if (roundedBounds) {
    const localDb = getDB();
    if (localDb) {
      try {
        const conditions = [
          'latitude >= ? AND latitude <= ? AND longitude >= ? AND longitude <= ?',
        ];
        const queryParams: (string | number)[] = [
          roundedBounds.south, roundedBounds.north,
          roundedBounds.west, roundedBounds.east,
        ];

        if (query) {
          conditions.push('name LIKE ?');
          queryParams.push(`%${query}%`);
        }
        if (state) {
          conditions.push('state = ?');
          queryParams.push(state.toUpperCase());
        }
        if (type) {
          conditions.push('type = ?');
          queryParams.push(type);
        }
        if (source) {
          conditions.push('source = ?');
          queryParams.push(source);
        }

        const whereClause = conditions.join(' AND ');

        // Get total count in viewport
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const totalInView = ((localDb as any).prepare(
          `SELECT COUNT(*) as c FROM Station WHERE ${whereClause}`
        ).get(...queryParams) as { c: number })?.c || 0;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let rows: any[];
        if (totalInView <= limit) {
          rows = (localDb as any).prepare(
            `SELECT * FROM Station WHERE ${whereClause}`
          ).all(...queryParams);
        } else {
          // Grid-based sampling: hash lat+lng into a pseudo-random order
          // This spreads results evenly across both dimensions
          const step = Math.max(1, Math.floor(totalInView / limit));
          rows = (localDb as any).prepare(
            `SELECT * FROM (
              SELECT *, ROW_NUMBER() OVER (
                ORDER BY CAST(latitude * 7 + longitude * 13 AS INTEGER) % 9973, latitude
              ) as _rn
              FROM Station WHERE ${whereClause}
            ) WHERE (_rn - 1) % ? = 0 LIMIT ?`
          ).all(...queryParams, step, limit);
        }

        if (rows.length > 0) {
          // Return minimal fields for map view to reduce payload size
          const locations = rows.map(s => ({
            id: s.id,
            source: s.source as DataSource,
            sourceId: s.sourceId,
            name: s.name,
            type: s.type as WaterBodyType,
            latitude: s.latitude,
            longitude: s.longitude,
            state: s.state,
            availableParameters: [] as string[],
            metadata: {},
          }));

          setCache(ck, locations, 5 * 60 * 1000);
          return Response.json({ locations, total: locations.length, cached: false, source: 'local' });
        }
      } catch {
        // DB query failed, fall through to live API
      }
    }
  }

  // Fall back to live API queries
  const apiParams: SearchParams = { query, state, type, source, limit };
  if (roundedBounds) {
    apiParams.bounds = roundedBounds;
  }

  const locations = await searchAllSources(apiParams);
  setCache(ck, locations, 2 * 60 * 1000);
  return Response.json({ locations, total: locations.length, cached: false });
}
