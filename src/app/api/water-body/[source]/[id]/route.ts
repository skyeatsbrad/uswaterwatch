import { NextRequest } from 'next/server';
import { getLocation, getLatestReadings, getTimeSeries } from '@/lib/data-sources';
import type { DataSource } from '@/lib/data-sources/types';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ source: string; id: string }> }
) {
  const { source, id } = await params;
  const { searchParams } = request.nextUrl;

  const validSources: DataSource[] = ['usgs', 'noaa', 'usbr', 'usace', 'epa'];
  if (!validSources.includes(source as DataSource)) {
    return Response.json({ error: 'Invalid source' }, { status: 400 });
  }

  const mode = searchParams.get('mode') || 'detail'; // detail | readings | timeseries

  if (mode === 'detail') {
    const [location, readings] = await Promise.all([
      getLocation(source, id),
      getLatestReadings(source, id),
    ]);

    if (!location) {
      return Response.json({ error: 'Not found' }, { status: 404 });
    }

    return Response.json({ location, readings });
  }

  if (mode === 'readings') {
    const readings = await getLatestReadings(source, id);
    return Response.json({ readings });
  }

  if (mode === 'timeseries') {
    const parameter = searchParams.get('parameter') || undefined;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;
    const period = searchParams.get('period') || 'P7D';

    const readings = await getTimeSeries(source, id, {
      parameter,
      startDate,
      endDate,
      period,
    });

    return Response.json({ readings });
  }

  return Response.json({ error: 'Invalid mode' }, { status: 400 });
}
