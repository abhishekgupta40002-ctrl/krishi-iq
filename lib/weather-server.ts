import { cacheLife } from 'next/cache';
import {
  getWeatherForLocation,
  searchOpenMeteoPlaces,
  type LocationQuery,
} from '@/lib/open-meteo';
import type { WeatherData } from '@/types/krishi';

export async function getCachedWeatherForLocation(params: {
  village: string;
  block: string;
  district: string;
  state: string;
  latitude?: number;
  longitude?: number;
  label: string;
}): Promise<WeatherData> {
  'use cache';
  cacheLife({
    stale: 300, // 5 minutes client cache
    revalidate: 900, // 15 minutes server revalidation aligned with Open-Meteo 15-min intervals
    expire: 3600, // 1 hour max cache lifetime
  });

  const query: LocationQuery = {
    village: params.village || undefined,
    block: params.block || undefined,
    district: params.district || undefined,
    state: params.state || undefined,
    latitude: params.latitude,
    longitude: params.longitude,
    label: params.label || undefined,
  };

  return getWeatherForLocation(query);
}

export async function getCachedPlacesSearch(query: string, count: number) {
  'use cache';
  cacheLife('days');
  return searchOpenMeteoPlaces(query, count);
}
