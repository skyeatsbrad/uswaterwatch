import useSWR from 'swr';
import type { MonitoringLocation, Reading } from '@/lib/data-sources/types';

const fetcher = (url: string) => fetch(url).then(r => r.json());

interface DetailResponse {
  location: MonitoringLocation;
  readings: Reading[];
}

interface ReadingsResponse {
  readings: Reading[];
}

export function useWaterBodyDetail(source: string, id: string) {
  const { data, error, isLoading } = useSWR<DetailResponse>(
    source && id ? `/api/water-body/${source}/${id}?mode=detail` : null,
    fetcher
  );

  return {
    location: data?.location,
    readings: data?.readings || [],
    isLoading,
    error,
  };
}

export function useTimeSeries(
  source: string,
  id: string,
  options?: { parameter?: string; period?: string; startDate?: string; endDate?: string }
) {
  const params = new URLSearchParams({ mode: 'timeseries' });
  if (options?.parameter) params.set('parameter', options.parameter);
  if (options?.period) params.set('period', options.period);
  if (options?.startDate) params.set('startDate', options.startDate);
  if (options?.endDate) params.set('endDate', options.endDate);

  const { data, error, isLoading } = useSWR<ReadingsResponse>(
    source && id ? `/api/water-body/${source}/${id}?${params.toString()}` : null,
    fetcher,
    { dedupingInterval: 10000 }
  );

  return {
    readings: data?.readings || [],
    isLoading,
    error,
  };
}
