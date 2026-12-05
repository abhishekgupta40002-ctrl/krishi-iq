import { cacheLife } from 'next/cache';
import {
  computeAlertCounts,
  CROP_ALERTS_CACHE_TTL_MS,
  generateCropAndWeatherAlerts,
} from '@/lib/crop-alerts';
import { getCachedWeatherForLocation } from '@/lib/weather-server';
import type {
  Crop,
  CropAlertsSummaryCounts,
  DiagnosisReport,
  WeatherAlert,
  WeatherData,
} from '@/types/krishi';

export interface CropAlertsRequestPayload {
  location: {
    village: string;
    block: string;
    district: string;
    state: string;
    latitude?: number;
    longitude?: number;
    label: string;
  };
  crops: Crop[];
  diagnoses: DiagnosisReport[];
  todayIso: string;
}

export interface CropAlertsCacheResponse {
  alerts: WeatherAlert[];
  counts: CropAlertsSummaryCounts;
  weather: WeatherData;
  generatedAt: number;
  expiresAt: number;
  cacheTtlSeconds: number;
}

export async function generateLiveCropAlerts(
  payload: CropAlertsRequestPayload
): Promise<CropAlertsCacheResponse> {
  const weather = await getCachedWeatherForLocation(payload.location);
  const alerts = generateCropAndWeatherAlerts({
    weather,
    crops: payload.crops,
    diagnoses: payload.diagnoses,
    todayIso: payload.todayIso,
  });
  const generatedAt = Date.now();

  return {
    alerts,
    counts: computeAlertCounts(alerts),
    weather,
    generatedAt,
    expiresAt: generatedAt + CROP_ALERTS_CACHE_TTL_MS,
    cacheTtlSeconds: CROP_ALERTS_CACHE_TTL_MS / 1000,
  };
}

/**
 * Generates non-database-based Crop & Weather Alerts cached for 1 hour (3600s)
 * via Next.js Cache Components (`use cache` + `cacheLife`).
 */
export async function getCachedCropAlertsBundle(
  serializedPayload: string
): Promise<CropAlertsCacheResponse> {
  'use cache';
  cacheLife({
    stale: 3600,
    revalidate: 3600,
    expire: 7200,
  });

  const payload = JSON.parse(serializedPayload) as CropAlertsRequestPayload;
  return generateLiveCropAlerts(payload);
}
