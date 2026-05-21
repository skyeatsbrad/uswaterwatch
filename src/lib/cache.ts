import { LRUCache } from 'lru-cache';

const cache = new LRUCache<string, object>({
  max: 500,
  ttl: 15 * 60 * 1000, // 15 minutes default
});

export function getCached<T>(key: string): T | undefined {
  return cache.get(key) as T | undefined;
}

export function setCache<T extends object>(key: string, value: T, ttlMs?: number): void {
  cache.set(key, value, { ttl: ttlMs });
}

export function cacheKey(...parts: (string | number | undefined)[]): string {
  return parts.filter(Boolean).join(':');
}
