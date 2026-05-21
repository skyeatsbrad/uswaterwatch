import useSWR from 'swr';
import type { MonitoringLocation } from '@/lib/data-sources/types';

const fetcher = (url: string) => fetch(url).then(r => r.json());

interface SearchResponse {
  locations: MonitoringLocation[];
  total: number;
  cached: boolean;
}

export function useSearchLocations(query: string, filters?: {
  state?: string;
  type?: string;
  source?: string;
  bounds?: { north: number; south: number; east: number; west: number };
}) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (filters?.state) params.set('state', filters.state);
  if (filters?.type) params.set('type', filters.type);
  if (filters?.source) params.set('source', filters.source);
  if (filters?.bounds) {
    params.set('north', filters.bounds.north.toString());
    params.set('south', filters.bounds.south.toString());
    params.set('east', filters.bounds.east.toString());
    params.set('west', filters.bounds.west.toString());
  }

  const shouldFetch = query.length >= 2 || filters?.state || filters?.source;
  const url = `/api/search?${params.toString()}`;

  const { data, error, isLoading } = useSWR<SearchResponse>(
    shouldFetch ? url : null,
    fetcher,
    { dedupingInterval: 2000 }
  );

  return {
    locations: data?.locations || [],
    total: data?.total || 0,
    isLoading,
    error,
  };
}

export function useMapLocations(bounds: {
  north: number;
  south: number;
  east: number;
  west: number;
} | null) {
  const params = new URLSearchParams();
  if (bounds) {
    params.set('north', bounds.north.toString());
    params.set('south', bounds.south.toString());
    params.set('east', bounds.east.toString());
    params.set('west', bounds.west.toString());
    params.set('limit', '15000');
  }

  const { data, error, isLoading } = useSWR<SearchResponse>(
    bounds ? `/api/search?${params.toString()}` : null,
    fetcher,
    {
      dedupingInterval: 10000,
      keepPreviousData: true,
      revalidateOnFocus: false,
    }
  );

  return {
    locations: data?.locations || [],
    isLoading,
    error,
  };
}
