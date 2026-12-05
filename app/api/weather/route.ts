import { NextResponse, type NextRequest } from 'next/server';
import { getWeatherForLocation } from '@/lib/open-meteo';
import {
  getCachedPlacesSearch,
  getCachedWeatherForLocation,
} from '@/lib/weather-server';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const action = searchParams.get('action')?.trim();
  const q = searchParams.get('q')?.trim() ?? '';
  const countParam = Number.parseInt(searchParams.get('count') ?? '6', 10);

  const village = searchParams.get('village')?.trim() ?? '';
  const block = searchParams.get('block')?.trim() ?? '';
  const district = searchParams.get('district')?.trim() ?? '';
  const state = searchParams.get('state')?.trim() ?? 'Bihar';
  const label = searchParams.get('label')?.trim() ?? '';
  const latStr = searchParams.get('lat')?.trim();
  const lonStr = searchParams.get('lon')?.trim();
  const refresh = searchParams.get('refresh') === '1';

  const parsedLat = latStr ? Number.parseFloat(latStr) : undefined;
  const parsedLon = lonStr ? Number.parseFloat(lonStr) : undefined;
  const hasValidCoords =
    typeof parsedLat === 'number' &&
    Number.isFinite(parsedLat) &&
    typeof parsedLon === 'number' &&
    Number.isFinite(parsedLon) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLon >= -180 &&
    parsedLon <= 180;

  try {
    if (action === 'geocode') {
      if (q.length < 2) {
        return NextResponse.json({ results: [] });
      }
      const results = await getCachedPlacesSearch(
        q,
        Number.isFinite(countParam) ? countParam : 6
      );
      return NextResponse.json({ results });
    }

    const args = {
      village,
      block,
      district: district || (!hasValidCoords && !village && !block ? 'Patna' : ''),
      state,
      latitude: hasValidCoords ? parsedLat : undefined,
      longitude: hasValidCoords ? parsedLon : undefined,
      label,
    };

    const weather = refresh
      ? await getWeatherForLocation(args)
      : await getCachedWeatherForLocation(args);

    return NextResponse.json({ weather });
  } catch (err) {
    console.error('GET /api/weather failed:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to retrieve live weather data from Open-Meteo.',
      },
      { status: 502 }
    );
  }
}
