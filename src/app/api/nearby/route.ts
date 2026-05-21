import { NextRequest } from 'next/server';
import { searchAllSources } from '@/lib/data-sources';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const lat = parseFloat(searchParams.get('lat') || '0');
  const lng = parseFloat(searchParams.get('lng') || '0');
  const radius = parseFloat(searchParams.get('radius') || '0.5'); // degrees
  const limit = parseInt(searchParams.get('limit') || '20', 10);

  if (!lat || !lng) {
    return Response.json({ error: 'lat and lng required' }, { status: 400 });
  }

  const locations = await searchAllSources({
    bounds: {
      north: lat + radius,
      south: lat - radius,
      east: lng + radius,
      west: lng - radius,
    },
    limit,
  });

  return Response.json({ locations, total: locations.length });
}
