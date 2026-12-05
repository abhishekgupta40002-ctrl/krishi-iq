import type {
  Crop,
  CropWeatherInsights,
  ForecastDay,
  MoisturePoint,
  SoilMoistureHistoryPoint,
  WeatherAlert,
  WeatherConditionCode,
  WeatherData,
} from '@/types/krishi';

export const OPEN_METEO_FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
export const OPEN_METEO_GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

export interface Coordinates {
  latitude: number;
  longitude: number;
  resolvedName?: string;
}

export interface LocationQuery {
  village?: string;
  block?: string;
  district?: string;
  state?: string;
  latitude?: number;
  longitude?: number;
  label?: string;
}

/**
 * Fallback coordinates for major Bihar districts and blocks when
 * Open-Meteo Geocoding API has no match for a very small hamlet.
 */
export const BIHAR_COORDINATES_FALLBACK: Record<string, Coordinates> = {
  bihta: { latitude: 25.5588, longitude: 84.8714, resolvedName: 'Bihta, Patna, Bihar' },
  patna: { latitude: 25.5941, longitude: 85.1376, resolvedName: 'Patna, Bihar' },
  muzaffarpur: { latitude: 26.1209, longitude: 85.3647, resolvedName: 'Muzaffarpur, Bihar' },
  nalanda: { latitude: 25.1357, longitude: 85.443, resolvedName: 'Nalanda, Bihar' },
  'bihar sharif': { latitude: 25.1982, longitude: 85.5239, resolvedName: 'Bihar Sharif, Nalanda, Bihar' },
  darbhanga: { latitude: 26.1542, longitude: 85.8918, resolvedName: 'Darbhanga, Bihar' },
  gaya: { latitude: 24.7914, longitude: 85.0002, resolvedName: 'Gaya, Bihar' },
  bhagalpur: { latitude: 25.2425, longitude: 86.9842, resolvedName: 'Bhagalpur, Bihar' },
  sabour: { latitude: 25.2392, longitude: 87.0439, resolvedName: 'Sabour, Bhagalpur, Bihar' },
  begusarai: { latitude: 25.4182, longitude: 86.1272, resolvedName: 'Begusarai, Bihar' },
  samastipur: { latitude: 25.8629, longitude: 85.781, resolvedName: 'Samastipur, Bihar' },
  pusa: { latitude: 25.9806, longitude: 85.6725, resolvedName: 'Pusa, Samastipur, Bihar' },
  purnia: { latitude: 25.7771, longitude: 87.4753, resolvedName: 'Purnia, Bihar' },
  vaishali: { latitude: 25.6892, longitude: 85.2116, resolvedName: 'Hajipur, Vaishali, Bihar' },
  hajipur: { latitude: 25.6892, longitude: 85.2116, resolvedName: 'Hajipur, Vaishali, Bihar' },
  rohtas: { latitude: 24.9531, longitude: 84.0114, resolvedName: 'Sasaram, Rohtas, Bihar' },
  sasaram: { latitude: 24.9531, longitude: 84.0114, resolvedName: 'Sasaram, Rohtas, Bihar' },
  madhubani: { latitude: 26.3537, longitude: 86.0715, resolvedName: 'Madhubani, Bihar' },
  saran: { latitude: 25.781, longitude: 84.7453, resolvedName: 'Chapra, Saran, Bihar' },
  chapra: { latitude: 25.781, longitude: 84.7453, resolvedName: 'Chapra, Saran, Bihar' },
  'east champaran': { latitude: 26.647, longitude: 84.9089, resolvedName: 'Motihari, East Champaran, Bihar' },
  motihari: { latitude: 26.647, longitude: 84.9089, resolvedName: 'Motihari, East Champaran, Bihar' },
  'west champaran': { latitude: 26.802, longitude: 84.502, resolvedName: 'Bettiah, West Champaran, Bihar' },
  bettiah: { latitude: 26.802, longitude: 84.502, resolvedName: 'Bettiah, West Champaran, Bihar' },
};

interface OpenMeteoGeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  country_code?: string;
  country?: string;
  admin1?: string;
  admin2?: string;
  admin3?: string;
  timezone?: string;
  population?: number;
}

interface OpenMeteoGeocodingResponse {
  results?: OpenMeteoGeocodingResult[];
}

interface OpenMeteoForecastResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current?: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
    is_day?: number;
  };
  hourly?: {
    time: string[];
    temperature_2m?: (number | null)[];
    relative_humidity_2m?: (number | null)[];
    precipitation_probability?: (number | null)[];
    precipitation?: (number | null)[];
    weather_code?: (number | null)[];
    soil_moisture_0_to_7cm?: (number | null)[];
    soil_moisture_7_to_28cm?: (number | null)[];
    soil_temperature_0_to_7cm?: (number | null)[];
    et0_fao_evapotranspiration?: (number | null)[];
  };
  daily?: {
    time: string[];
    weather_code?: (number | null)[];
    temperature_2m_max?: (number | null)[];
    temperature_2m_min?: (number | null)[];
    precipitation_sum?: (number | null)[];
    precipitation_probability_max?: (number | null)[];
    wind_speed_10m_max?: (number | null)[];
    et0_fao_evapotranspiration?: (number | null)[];
    relative_humidity_2m_mean?: (number | null)[];
  };
}

export interface WmoConditionMapping {
  condition: string;
  conditionHi: string;
  conditionCode: WeatherConditionCode;
}

/**
 * Maps official WMO weather interpretation codes from Open-Meteo
 * (0-99) to KrishiIQ UI glyphs and bilingual labels.
 */
export function mapWmoCode(
  code: number,
  windSpeedKmh = 0,
  isDay = 1
): WmoConditionMapping {
  if (code === 0) {
    if (windSpeedKmh >= 20) {
      return {
        condition: isDay ? 'Breezy & Clear' : 'Breezy Clear Night',
        conditionHi: 'तेज हवा और साफ आसमान',
        conditionCode: 'windy',
      };
    }
    return {
      condition: isDay ? 'Clear Sky' : 'Clear Night',
      conditionHi: isDay ? 'साफ धूप' : 'साफ रात',
      conditionCode: 'sunny',
    };
  }
  if (code === 1 || code === 2) {
    if (windSpeedKmh >= 22) {
      return {
        condition: 'Breezy & Partly Cloudy',
        conditionHi: 'हवा और हल्के बादल',
        conditionCode: 'windy',
      };
    }
    return {
      condition: code === 1 ? 'Mainly Clear' : 'Partly Cloudy',
      conditionHi: code === 1 ? 'मुख्यतः साफ' : 'आंशिक बादल',
      conditionCode: 'partly_cloudy',
    };
  }
  if (code === 3) {
    return {
      condition: 'Overcast',
      conditionHi: 'घने बादल',
      conditionCode: 'cloudy',
    };
  }
  if (code === 45 || code === 48) {
    return {
      condition: code === 48 ? 'Dense Rime Fog' : 'Fog / Morning Mist',
      conditionHi: 'घना कोहरा / धुंध',
      conditionCode: 'mist',
    };
  }
  if (code >= 51 && code <= 57) {
    return {
      condition: code >= 56 ? 'Freezing Drizzle' : 'Light Drizzle',
      conditionHi: 'हल्की फुहार / बूंदाबांदी',
      conditionCode: 'rain',
    };
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    const heavy = code === 65 || code === 67 || code === 82;
    const moderate = code === 63 || code === 81;
    return {
      condition: heavy ? 'Heavy Rain' : moderate ? 'Moderate Rain' : 'Light Rain',
      conditionHi: heavy ? 'भारी बारिश' : moderate ? 'मध्यम बारिश' : 'हल्की बारिश',
      conditionCode: 'rain',
    };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return {
      condition: 'Wintry / Snow Showers',
      conditionHi: 'बर्फीली बारिश',
      conditionCode: 'cloudy',
    };
  }
  if (code >= 95) {
    return {
      condition: code >= 96 ? 'Thunderstorm & Hail' : 'Thunderstorm',
      conditionHi: code >= 96 ? 'आंधी और ओलावृष्टि' : 'आंधी-तूफान',
      conditionCode: 'rain',
    };
  }

  return {
    condition: 'Partly Cloudy',
    conditionHi: 'आंशिक बादल',
    conditionCode: 'partly_cloudy',
  };
}

/**
 * Converts Open-Meteo volumetric soil water content (m³/m³ for 0-7 cm depth)
 * to a normalized 0-100% agricultural moisture index.
 */
export function volumetricMoistureToPercent(vwc: number, soilType = ''): number {
  const lower = soilType.toLowerCase();
  // Saturation varies slightly by soil texture (sandy ~0.40, clay ~0.48, alluvial loam ~0.44)
  const saturation = lower.includes('sandy') ? 0.4 : lower.includes('clay') ? 0.48 : 0.44;
  const pct = (vwc / saturation) * 100;
  return Math.max(5, Math.min(100, Math.round(pct)));
}

function formatDayShort(isoDate: string, isToday: boolean): string {
  if (isToday) return 'Today';
  const dt = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(dt);
}

function formatDateLabelShort(isoDate: string): string {
  const dt = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(dt);
}

function formatLocationLabel(query: LocationQuery, resolved?: OpenMeteoGeocodingResult): string {
  if (query.label?.trim()) return query.label.trim();
  const parts = [
    query.village?.trim() || resolved?.name,
    query.district?.trim() || resolved?.admin2?.replace(/\s+district$/i, ''),
    query.state?.trim() || resolved?.admin1,
  ].filter(Boolean);

  // Deduplicate adjacent identical segments (e.g., Patna, Patna, Bihar)
  const unique: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (!unique.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
      unique.push(part);
    }
  }
  return unique.join(', ') || 'Patna, Bihar';
}

function scoreGeocodingCandidate(
  candidate: OpenMeteoGeocodingResult,
  query: LocationQuery
): number {
  let score = 0;
  const targetState = (query.state ?? 'Bihar').trim().toLowerCase();
  const targetDistrict = (query.district ?? '').trim().toLowerCase();
  const targetVillage = (query.village ?? '').trim().toLowerCase();
  const targetBlock = (query.block ?? '').trim().toLowerCase();

  if (candidate.country_code === 'IN') score += 40;
  if (candidate.admin1 && candidate.admin1.toLowerCase().includes(targetState)) score += 35;
  if (
    targetDistrict &&
    ((candidate.admin2 && candidate.admin2.toLowerCase().includes(targetDistrict)) ||
      candidate.name.toLowerCase().includes(targetDistrict))
  ) {
    score += 25;
  }
  if (targetVillage && candidate.name.toLowerCase().includes(targetVillage)) score += 15;
  if (targetBlock && candidate.admin3?.toLowerCase().includes(targetBlock)) score += 10;
  if (candidate.population) score += Math.min(10, Math.log10(candidate.population + 1));
  return score;
}

async function searchGeocodingTerm(term: string): Promise<OpenMeteoGeocodingResult[]> {
  const clean = term.trim();
  if (clean.length < 2) return [];
  const url = new URL(OPEN_METEO_GEOCODING_URL);
  url.searchParams.set('name', clean);
  url.searchParams.set('count', '10');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return [];
  const data = (await res.json()) as OpenMeteoGeocodingResponse;
  return Array.isArray(data.results) ? data.results : [];
}

/**
 * Resolves a village/block/district/state into coordinates via the
 * Open-Meteo Geocoding API (/v1/search), with Bihar district fallback.
 */
export async function geocodeOpenMeteoLocation(
  query: LocationQuery
): Promise<Coordinates & { locationLabel: string }> {
  if (
    typeof query.latitude === 'number' &&
    Number.isFinite(query.latitude) &&
    typeof query.longitude === 'number' &&
    Number.isFinite(query.longitude)
  ) {
    return {
      latitude: query.latitude,
      longitude: query.longitude,
      resolvedName: query.label,
      locationLabel: formatLocationLabel(query),
    };
  }

  const candidateTerms = Array.from(
    new Set(
      [query.village, query.block, query.district, query.state]
        .map((v) => v?.trim() ?? '')
        .filter((v) => v.length >= 2)
    )
  );

  let bestResult: OpenMeteoGeocodingResult | undefined;
  let bestScore = -1;

  for (const term of candidateTerms) {
    try {
      const results = await searchGeocodingTerm(term);
      for (const candidate of results) {
        const s = scoreGeocodingCandidate(candidate, query);
        if (s > bestScore) {
          bestScore = s;
          bestResult = candidate;
        }
      }
      // Accept if it matches India and the requested state/district strongly
      if (bestScore >= 75) break;
    } catch {
      // Continue trying fallback terms / local Bihar coordinate map
    }
  }

  if (bestResult && bestScore >= 40) {
    return {
      latitude: bestResult.latitude,
      longitude: bestResult.longitude,
      resolvedName: [bestResult.name, bestResult.admin2, bestResult.admin1]
        .filter(Boolean)
        .join(', '),
      locationLabel: formatLocationLabel(query, bestResult),
    };
  }

  // Fallback to accurate known Bihar coordinates
  for (const term of candidateTerms) {
    const known = BIHAR_COORDINATES_FALLBACK[term.toLowerCase()];
    if (known) {
      return {
        ...known,
        locationLabel: formatLocationLabel(query),
      };
    }
  }

  return {
    ...BIHAR_COORDINATES_FALLBACK.patna,
    locationLabel: formatLocationLabel(query),
  };
}

/**
 * Searches Open-Meteo Geocoding API for place suggestions (used in location picker).
 */
export async function searchOpenMeteoPlaces(name: string, count = 6) {
  const clean = name.trim();
  if (clean.length < 2) return [];
  const url = new URL(OPEN_METEO_GEOCODING_URL);
  url.searchParams.set('name', clean);
  url.searchParams.set('count', String(Math.min(20, Math.max(1, count))));
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Open-Meteo Geocoding API failed (${res.status})`);
  }
  const data = (await res.json()) as OpenMeteoGeocodingResponse;
  return (data.results ?? []).map((item) => ({
    id: item.id,
    name: item.name,
    latitude: item.latitude,
    longitude: item.longitude,
    admin1: item.admin1 ?? '',
    admin2: item.admin2 ?? '',
    country: item.country ?? '',
    countryCode: item.country_code ?? '',
    label: [item.name, item.admin2?.replace(/\s+district$/i, ''), item.admin1]
      .filter(Boolean)
      .join(', '),
  }));
}

/**
 * Builds bilingual (EN + HI) actionable agricultural guidance directly
 * from real Open-Meteo forecast metrics.
 */
export function buildWeatherFarmingRecommendation(params: {
  currentTemp: number;
  humidity: number;
  rainProbability: number;
  precipitationMm: number;
  windSpeed: number;
  soilMoistureTopPercent?: number;
  evapotranspirationMm?: number;
  forecast: ForecastDay[];
}): { en: string; hi: string } {
  const nextRainDay = params.forecast.find(
    (d, idx) => idx > 0 && (d.rainProbability >= 50 || (d.precipitationMm ?? 0) >= 4)
  );
  const maxTemp = Math.max(...params.forecast.map((d) => d.highTemp), params.currentTemp);
  const minTemp = Math.min(...params.forecast.map((d) => d.lowTemp), params.currentTemp);
  const soilPct = params.soilMoistureTopPercent ?? 60;
  const et0 = params.evapotranspirationMm ?? 2.8;

  if (params.rainProbability >= 60 || params.precipitationMm >= 5) {
    return {
      en: `Rain likely (${params.rainProbability}% chance, ${params.precipitationMm.toFixed(1)} mm expected). Keep field bund drainage outlets clear and hold Urea top-dressing or foliar sprays until rain settles.`,
      hi: `बारिश की प्रबल संभावना (${params.rainProbability}%, ${params.precipitationMm.toFixed(1)} मिमी)। खेत की मेड़ व जल निकासी साफ रखें और यूरिया छिड़काव अभी रोक दें।`,
    };
  }

  if (nextRainDay) {
    return {
      en: `Good conditions today (${params.currentTemp}°C, ${params.humidity}% RH, ET₀ ${et0.toFixed(1)} mm/day). Rain (${nextRainDay.rainProbability}%) is expected by ${nextRainDay.day} (${nextRainDay.dateLabel})—plan fertilizer and drainage checks ahead.`,
      hi: `आज खेत कार्य अनुकूल (${params.currentTemp}°C, नमी ${params.humidity}%)। ${nextRainDay.dateLabel} को बारिश (${nextRainDay.rainProbability}%) संभावित है—जल निकासी और खाद समय पर निपटाएं।`,
    };
  }

  if (params.windSpeed >= 18) {
    return {
      en: `Breezy conditions (${params.windSpeed} km/h wind). Avoid foliar pesticide or nutrient spraying during peak afternoon gusts; schedule sprays early morning below 10 km/h.`,
      hi: `तेज हवा (${params.windSpeed} किमी/घंटा) चल रही है। दोपहर में छिड़काव से बचें और सुबह शांत हवा में ही छिड़काव करें।`,
    };
  }

  if (maxTemp >= 36) {
    return {
      en: `Warm spell ahead (up to ${maxTemp}°C, ET₀ ${et0.toFixed(1)} mm/day). Irrigate in early morning or evening hours to reduce evaporation loss and protect flowering crops.`,
      hi: `आगे तेज गर्मी (अधिकतम ${maxTemp}°C, वाष्पीकरण ${et0.toFixed(1)} मिमी/दिन)। वाष्पीकरण घटाने के लिए सिंचाई सुबह या शाम में करें।`,
    };
  }

  if (minTemp <= 9) {
    return {
      en: `Cool nights ahead (down to ${minTemp}°C) with ${params.humidity}% humidity. Light topsoil moisture (${soilPct}%) helps buffer roots; scout tender foliage for fog-borne blight or rust.`,
      hi: `आगामी रातें ठंडी (न्यूनतम ${minTemp}°C) रहेंगी। हल्की नमी (${soilPct}%) जड़ों को ठंड से बचाती है; पत्तियों में झुलसा व रतुआ की जांच करें।`,
    };
  }

  if (soilPct < 45) {
    return {
      en: `Dry clear outlook (${params.currentTemp}°C, ET₀ ${et0.toFixed(1)} mm/day) and low topsoil moisture (${soilPct}%). Good window to schedule light irrigation and timely weeding.`,
      hi: `मौसम साफ व शुष्क (${params.currentTemp}°C) और ऊपरी मिट्टी की नमी कम (${soilPct}%) है। हल्की सिंचाई और निराई-गुड़ाई के लिए उपयुक्त समय है।`,
    };
  }

  return {
    en: `Favorable dry field window (${params.currentTemp}°C, ${params.humidity}% RH, topsoil moisture ${soilPct}%, ET₀ ${et0.toFixed(1)} mm/day). Ideal for weeding, scouting, split top-dressing, and safe spraying.`,
    hi: `खेत कार्यों के लिए उत्तम मौसम (${params.currentTemp}°C, नमी ${params.humidity}%, मिट्टी नमी ${soilPct}%)। निराई, निरीक्षण, खाद और छिड़काव के लिए अनुकूल दिन।`,
  };
}

function getLocalIsoDateForOffset(baseIsoDate: string): string {
  return baseIsoDate.slice(0, 10);
}

function findNearestHourlyNumber(
  arr: (number | null)[] | undefined,
  targetIdx: number
): number | undefined {
  if (!arr || arr.length === 0) return undefined;
  const direct = arr[targetIdx];
  if (typeof direct === 'number' && Number.isFinite(direct)) return direct;
  for (let offset = 1; offset <= 6; offset += 1) {
    const prev = arr[targetIdx - offset];
    if (typeof prev === 'number' && Number.isFinite(prev)) return prev;
    const next = arr[targetIdx + offset];
    if (typeof next === 'number' && Number.isFinite(next)) return next;
  }
  return undefined;
}

/**
 * Fetches live current, hourly (soil moisture/temp/ET0), and daily forecast data
 * from Open-Meteo Forecast API (/v1/forecast) using coordinates.
 */
export async function fetchOpenMeteoForecast(params: {
  latitude: number;
  longitude: number;
  locationLabel: string;
  resolvedName?: string;
  pastDays?: number;
  forecastDays?: number;
}): Promise<WeatherData> {
  const pastDays = params.pastDays ?? 4;
  const forecastDays = params.forecastDays ?? 6;

  const url = new URL(OPEN_METEO_FORECAST_URL);
  url.searchParams.set('latitude', params.latitude.toFixed(4));
  url.searchParams.set('longitude', params.longitude.toFixed(4));
  url.searchParams.set(
    'current',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'precipitation',
      'weather_code',
      'wind_speed_10m',
      'is_day',
    ].join(',')
  );
  url.searchParams.set(
    'hourly',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'precipitation_probability',
      'precipitation',
      'weather_code',
      'soil_moisture_0_to_7cm',
      'soil_moisture_7_to_28cm',
      'soil_temperature_0_to_7cm',
      'et0_fao_evapotranspiration',
    ].join(',')
  );
  url.searchParams.set(
    'daily',
    [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
      'et0_fao_evapotranspiration',
      'relative_humidity_2m_mean',
    ].join(',')
  );
  url.searchParams.set('past_days', String(pastDays));
  url.searchParams.set('forecast_days', String(forecastDays));
  url.searchParams.set('timezone', 'auto');

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Open-Meteo API error (${res.status})${errText ? `: ${errText}` : ''}`);
  }

  const raw = (await res.json()) as OpenMeteoForecastResponse;

  if (!raw.current || !raw.daily?.time?.length) {
    throw new Error('Open-Meteo returned an incomplete forecast payload.');
  }

  const currentIsoDate = getLocalIsoDateForOffset(raw.current.time);
  const currentHourPrefix = raw.current.time.slice(0, 13); // YYYY-MM-DDTHH

  // Locate closest hourly slot for soil moisture, soil temp, and current precipitation probability
  const hourlyTimes = raw.hourly?.time ?? [];
  let currentHourIndex = hourlyTimes.findIndex((t) => t.startsWith(currentHourPrefix));
  if (currentHourIndex < 0) {
    currentHourIndex = Math.max(0, hourlyTimes.findIndex((t) => t >= raw.current!.time));
  }

  const currentSoilRaw = findNearestHourlyNumber(
    raw.hourly?.soil_moisture_0_to_7cm,
    currentHourIndex
  );
  const currentRootSoilRaw = findNearestHourlyNumber(
    raw.hourly?.soil_moisture_7_to_28cm,
    currentHourIndex
  );
  const currentSoilTemp = findNearestHourlyNumber(
    raw.hourly?.soil_temperature_0_to_7cm,
    currentHourIndex
  );
  const currentHourRainProb = findNearestHourlyNumber(
    raw.hourly?.precipitation_probability,
    currentHourIndex
  );

  // Build 5-day forecast starting from today (currentIsoDate)
  const dailyTimes = raw.daily.time;
  const todayIdx = Math.max(
    0,
    dailyTimes.findIndex((d) => d >= currentIsoDate)
  );

  const forecast: ForecastDay[] = [];
  for (let i = todayIdx; i < Math.min(dailyTimes.length, todayIdx + 5); i += 1) {
    const isoDate = dailyTimes[i];
    const wmoCode = Math.round(raw.daily.weather_code?.[i] ?? 0);
    const windMax = Math.round(raw.daily.wind_speed_10m_max?.[i] ?? 0);
    const mapped = mapWmoCode(wmoCode, windMax, 1);

    forecast.push({
      isoDate,
      day: formatDayShort(isoDate, i === todayIdx),
      dateLabel: formatDateLabelShort(isoDate),
      condition: mapped.condition,
      conditionHi: mapped.conditionHi,
      conditionCode: mapped.conditionCode,
      weatherCode: wmoCode,
      highTemp: Math.round(raw.daily.temperature_2m_max?.[i] ?? raw.current.temperature_2m),
      lowTemp: Math.round(raw.daily.temperature_2m_min?.[i] ?? raw.current.temperature_2m),
      rainProbability: Math.round(raw.daily.precipitation_probability_max?.[i] ?? 0),
      precipitationMm: Number((raw.daily.precipitation_sum?.[i] ?? 0).toFixed(1)),
      humidity: Math.round(
        raw.daily.relative_humidity_2m_mean?.[i] ?? raw.current.relative_humidity_2m
      ),
      windMaxKmh: windMax,
      et0Mm: Number((raw.daily.et0_fao_evapotranspiration?.[i] ?? 0).toFixed(2)),
    });
  }

  // Build 5-day soil moisture history (past 4 days + today) from Open-Meteo hourly + daily
  const soilMoistureHistory: SoilMoistureHistoryPoint[] = [];
  const historyStartIdx = Math.max(0, todayIdx - 4);
  for (let i = historyStartIdx; i <= todayIdx && i < dailyTimes.length; i += 1) {
    const isoDate = dailyTimes[i];
    const dayHourIndices: number[] = [];
    for (let h = 0; h < hourlyTimes.length; h += 1) {
      if (hourlyTimes[h].startsWith(isoDate)) {
        dayHourIndices.push(h);
      }
    }

    const avg = (arr?: (number | null)[]) => {
      if (!arr || dayHourIndices.length === 0) return undefined;
      const vals = dayHourIndices
        .map((idx) => arr[idx])
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      if (vals.length === 0) return undefined;
      return vals.reduce((sum, v) => sum + v, 0) / vals.length;
    };

    const moistureRaw = avg(raw.hourly?.soil_moisture_0_to_7cm) ?? currentSoilRaw ?? 0.28;
    const rootMoistureRaw =
      avg(raw.hourly?.soil_moisture_7_to_28cm) ?? currentRootSoilRaw ?? 0.3;
    const soilTemp = avg(raw.hourly?.soil_temperature_0_to_7cm) ?? currentSoilTemp ?? 20;

    soilMoistureHistory.push({
      isoDate,
      day: i === todayIdx ? 'Today' : formatDateLabelShort(isoDate),
      moisturePercent: volumetricMoistureToPercent(moistureRaw),
      moistureRaw: Number(moistureRaw.toFixed(3)),
      rootMoistureRaw: Number(rootMoistureRaw.toFixed(3)),
      soilTemp: Number(soilTemp.toFixed(1)),
      rainMm: Number((raw.daily.precipitation_sum?.[i] ?? 0).toFixed(1)),
    });
  }

  const currentWmo = Math.round(raw.current.weather_code ?? 0);
  const currentWind = Math.round(raw.current.wind_speed_10m ?? 0);
  const currentMapped = mapWmoCode(currentWmo, currentWind, raw.current.is_day ?? 1);
  const todayForecast = forecast[0];
  const todayRainProb = Math.max(
    Math.round(currentHourRainProb ?? 0),
    todayForecast?.rainProbability ?? 0
  );
  const todayRainMm = Math.max(
    Number((raw.current.precipitation ?? 0).toFixed(1)),
    todayForecast?.precipitationMm ?? 0
  );
  const soilMoistureTopPercent =
    typeof currentSoilRaw === 'number' ? volumetricMoistureToPercent(currentSoilRaw) : undefined;
  const todayEt0 = todayForecast?.et0Mm;

  const recommendation = buildWeatherFarmingRecommendation({
    currentTemp: Math.round(raw.current.temperature_2m),
    humidity: Math.round(raw.current.relative_humidity_2m),
    rainProbability: todayRainProb,
    precipitationMm: todayRainMm,
    windSpeed: currentWind,
    soilMoistureTopPercent,
    evapotranspirationMm: todayEt0,
    forecast,
  });

  return {
    locationLabel: params.locationLabel,
    coordinates: {
      latitude: raw.latitude,
      longitude: raw.longitude,
      resolvedName: params.resolvedName,
    },
    timezone: raw.timezone,
    updatedAt: raw.current.time,
    currentTemp: Math.round(raw.current.temperature_2m),
    feelsLike: Math.round(raw.current.apparent_temperature),
    condition: currentMapped.condition,
    conditionHi: currentMapped.conditionHi,
    conditionCode: currentMapped.conditionCode,
    weatherCode: currentWmo,
    humidity: Math.round(raw.current.relative_humidity_2m),
    rainProbability: todayRainProb,
    precipitationMm: todayRainMm,
    windSpeed: currentWind,
    soilMoistureTopPercent,
    soilMoistureRaw:
      typeof currentSoilRaw === 'number' ? Number(currentSoilRaw.toFixed(3)) : undefined,
    soilMoistureRootRaw:
      typeof currentRootSoilRaw === 'number'
        ? Number(currentRootSoilRaw.toFixed(3))
        : undefined,
    soilTemp: typeof currentSoilTemp === 'number' ? Number(currentSoilTemp.toFixed(1)) : undefined,
    evapotranspirationMm: todayEt0,
    recommendation: recommendation.en,
    recommendationHi: recommendation.hi,
    isDemo: false,
    source: 'open-meteo',
    forecast,
    soilMoistureHistory,
  };
}

/**
 * Convenience entry point: resolves location coordinates (if needed) via Open-Meteo
 * Geocoding API and fetches live weather + soil telemetry from Open-Meteo Forecast API.
 */
export async function getWeatherForLocation(query: LocationQuery): Promise<WeatherData> {
  const geo = await geocodeOpenMeteoLocation(query);
  return fetchOpenMeteoForecast({
    latitude: geo.latitude,
    longitude: geo.longitude,
    locationLabel: geo.locationLabel,
    resolvedName: geo.resolvedName,
  });
}

function getCropOptimalMoistureTarget(cropKey: string): number {
  const k = cropKey.toLowerCase();
  if (k.includes('rice') || k.includes('makhana')) return 78;
  if (k.includes('potato') || k.includes('vegetable')) return 70;
  if (k.includes('mustard') || k.includes('lentil')) return 56;
  return 65; // Wheat, Maize, Sugarcane, etc.
}

/**
 * Computes crop-specific weather impact, live soil moisture status,
 * 5-day moisture curve, and irrigation/spray suitability from Open-Meteo data.
 */
export function deriveCropWeatherInsights(
  crop: Crop,
  weather: WeatherData
): CropWeatherInsights {
  const optimalTarget = getCropOptimalMoistureTarget(crop.cropKey);
  const rawSoil = weather.soilMoistureRaw ?? 0.28;
  const calibratedPct = volumetricMoistureToPercent(rawSoil, crop.location.soilType);
  const diff = calibratedPct - optimalTarget;

  const soilMoistureStatus: CropWeatherInsights['soilMoistureStatus'] =
    diff > 18 ? 'Excess' : diff >= -10 ? 'Optimal' : diff >= -22 ? 'Moderate' : 'Low';

  const moistureHistory: MoisturePoint[] =
    weather.soilMoistureHistory && weather.soilMoistureHistory.length > 0
      ? weather.soilMoistureHistory.map((pt) => ({
          day: pt.day,
          moisture: volumetricMoistureToPercent(pt.moistureRaw, crop.location.soilType),
          optimal: optimalTarget,
        }))
      : crop.management.irrigation.moistureHistory;

  const next48h = weather.forecast.slice(0, 2);
  const maxRainProb48h = Math.max(...next48h.map((d) => d.rainProbability), weather.rainProbability);
  const totalRain48h = Number(
    next48h.reduce((sum, d) => sum + (d.precipitationMm ?? 0), 0).toFixed(1)
  );
  const maxHumidity5d = Math.max(...weather.forecast.map((d) => d.humidity), weather.humidity);
  const minTemp5d = Math.min(...weather.forecast.map((d) => d.lowTemp), weather.currentTemp);
  const maxTemp5d = Math.max(...weather.forecast.map((d) => d.highTemp), weather.currentTemp);
  const maxWind5d = Math.max(...weather.forecast.map((d) => d.windMaxKmh ?? 0), weather.windSpeed);
  const et0 = weather.evapotranspirationMm ?? weather.forecast[0]?.et0Mm ?? 2.8;
  const soilTemp = weather.soilTemp ?? weather.currentTemp;

  const cropLower = crop.cropKey.toLowerCase();
  const isPoorDrainage =
    crop.location.drainage.toLowerCase().includes('poor') ||
    crop.location.floodSusceptibility.toLowerCase().includes('high');

  const risks: string[] = [];
  const precautions: string[] = [];

  if (maxRainProb48h >= 55 || totalRain48h >= 8) {
    risks.push(
      isPoorDrainage
        ? `Elevated waterlogging risk in ${crop.fieldName} (${maxRainProb48h}% rain chance, ~${totalRain48h} mm)`
        : `Rain spell ahead (${maxRainProb48h}% probability, ~${totalRain48h} mm over 48h) may leach freshly broadcast fertilizer`
    );
    precautions.push('Clear outer bund drainage outlets before rainfall arrives');
    precautions.push('Pause irrigation and hold Urea top-dressing until surface water drains');
  }

  if (
    maxHumidity5d >= 75 &&
    (cropLower.includes('potato') ||
      cropLower.includes('tomato') ||
      cropLower.includes('vegetable') ||
      cropLower.includes('wheat') ||
      cropLower.includes('mustard'))
  ) {
    const pestTarget = cropLower.includes('potato')
      ? 'Late Blight (Jhulsa)'
      : cropLower.includes('mustard')
        ? 'Mustard Aphid & Alternaria Blight'
        : cropLower.includes('wheat')
          ? 'Yellow Stripe Rust in humid morning dew'
          : 'Humid foliar fungal spots';
    risks.push(`High humidity (${maxHumidity5d}%) favors ${pestTarget}`);
    precautions.push('Scout lower foliage early morning and scan any suspicious spots in Diagnosis');
  }

  if (maxWind5d >= 18) {
    risks.push(`Gusty winds up to ${maxWind5d} km/h can cause spray drift or lodging in tall stands`);
    precautions.push('Schedule any foliar sprays early morning when wind drops below 10 km/h');
  }

  if (maxTemp5d >= 36 || (et0 >= 4.8 && maxRainProb48h < 25)) {
    risks.push(`High evapotranspiration (ET₀ ${et0.toFixed(1)} mm/day) & heat up to ${maxTemp5d}°C`);
    precautions.push('Irrigate during cool morning/evening hours to minimize evaporation loss');
  }

  if (minTemp5d <= 9) {
    risks.push(`Chilly nights down to ${minTemp5d}°C may slow root uptake in sensitive stages`);
    precautions.push('Maintain light topsoil moisture to buffer root-zone temperature');
  }

  if (risks.length === 0) {
    risks.push(
      `Stable weather window (${minTemp5d}–${maxTemp5d}°C, max rain chance ${maxRainProb48h}%) with low weather hazard`
    );
  }

  if (precautions.length === 0) {
    precautions.push('Good dry conditions for field scouting, weeding, and scheduled nutrient care');
    precautions.push(
      soilMoistureStatus === 'Low'
        ? `Topsoil moisture (${calibratedPct}%) is below target (${optimalTarget}%)—plan light irrigation`
        : `Topsoil moisture (${calibratedPct}%) aligns well with ${crop.name} needs`
    );
  }

  const irrigationAdvice =
    maxRainProb48h >= 55 || totalRain48h >= 8
      ? `Hold irrigation — ${maxRainProb48h}% rain (${totalRain48h} mm) expected within 48h`
      : soilMoistureStatus === 'Excess'
        ? `Hold irrigation — topsoil is saturated (${calibratedPct}%, ${rawSoil.toFixed(3)} m³/m³)`
        : soilMoistureStatus === 'Low'
          ? `Irrigate soon — topsoil at ${calibratedPct}% vs ${optimalTarget}% target (ET₀ ${et0.toFixed(1)} mm/day)`
          : `Moisture optimal (${calibratedPct}%) · ET₀ loss ${et0.toFixed(1)} mm/day`;

  const upcomingWeather = `Today ${weather.currentTemp}°C (${weather.condition}), ${weather.humidity}% RH · Next 48h rain chance ${maxRainProb48h}% (~${totalRain48h} mm) · 5-day range ${minTemp5d}°–${maxTemp5d}°C · ET₀ ${et0.toFixed(1)} mm/day.`;

  const spraySuitable = weather.windSpeed < 15 && maxRainProb48h < 45;
  const weatherChipLabel = `${weather.currentTemp}°C · ${weather.condition} · Soil ${calibratedPct}%`;

  return {
    locationLabel: weather.locationLabel,
    upcomingWeather,
    risks,
    precautions,
    soilMoisturePercent: calibratedPct,
    soilMoistureRaw: rawSoil,
    soilTemp,
    et0Mm: et0,
    soilMoistureStatus,
    irrigationAdvice,
    moistureHistory,
    weatherChipLabel,
    spraySuitable,
  };
}

/**
 * Generates live WeatherAlert items directly from Open-Meteo forecast telemetry
 * and matches them against the farmer's active crops.
 */
export function deriveWeatherAlertsFromForecast(
  weather: WeatherData,
  crops: Crop[]
): WeatherAlert[] {
  const alerts: WeatherAlert[] = [];
  const todayIso = weather.forecast[0]?.isoDate ?? new Date().toISOString().slice(0, 10);
  const firstCrop = crops[0];
  const allCropsLabel =
    crops.length > 0
      ? crops.map((c) => c.name).slice(0, 3).join(' & ')
      : 'All Farm Plots';

  const rainyDay = weather.forecast.find(
    (d) => d.rainProbability >= 50 || (d.precipitationMm ?? 0) >= 5
  );
  if (rainyDay) {
    const heavy = (rainyDay.precipitationMm ?? 0) >= 15 || rainyDay.rainProbability >= 75;
    const hasFloodProneCrop = crops.some(
      (c) =>
        c.location.drainage.toLowerCase().includes('poor') ||
        c.location.floodSusceptibility.toLowerCase().includes('high')
    );
    alerts.push({
      id: `om-rain-${rainyDay.isoDate ?? todayIso}`,
      type: 'rain',
      priority: heavy || hasFloodProneCrop ? 'high' : 'medium',
      category: 'Weather',
      dueBadge: rainyDay.day === 'Today' ? 'Today' : rainyDay.dateLabel,
      sourceTag: 'open-meteo',
      title: `${heavy ? 'Significant' : 'Moderate'} Rain Expected (${rainyDay.dateLabel})`,
      affectedCrop: allCropsLabel,
      cropId: firstCrop?.id,
      expectedDateTime: `${rainyDay.day} (${rainyDay.dateLabel}) · ${rainyDay.rainProbability}% probability`,
      severity: heavy ? 'Warning' : 'Watch',
      explanation: `Open-Meteo forecasts ${rainyDay.rainProbability}% rainfall probability with ~${rainyDay.precipitationMm ?? 0} mm precipitation across ${weather.locationLabel}.`,
      suggestedAction:
        'Keep field drainage channels open and delay Urea broadcast or spraying until fields drain.',
      read: false,
      createdAt: todayIso,
    });
  }

  const humidDay = weather.forecast.find((d) => d.humidity >= 76);
  const blightCrop =
    crops.find((c) => ['potato', 'mustard', 'wheat', 'vegetables'].includes(c.cropKey)) ??
    firstCrop;
  if (humidDay) {
    const highRisk =
      humidDay.humidity >= 85 ||
      crops.some((c) => c.cropKey === 'potato' || c.cropKey === 'mustard');
    alerts.push({
      id: `om-humidity-${humidDay.isoDate ?? todayIso}`,
      type: 'waterlogging',
      priority: highRisk ? 'high' : 'medium',
      category: 'Crop Health',
      dueBadge: humidDay.day === 'Today' ? 'Today' : humidDay.dateLabel,
      sourceTag: 'open-meteo',
      title: `High Humidity & Fungal Watch (${humidDay.humidity}% RH)`,
      affectedCrop: blightCrop ? `${blightCrop.name} (${blightCrop.variety})` : allCropsLabel,
      cropId: blightCrop?.id,
      expectedDateTime: `${humidDay.day} (${humidDay.dateLabel}) · ${humidDay.lowTemp}°–${humidDay.highTemp}°C`,
      severity: humidDay.humidity >= 85 ? 'Watch' : 'Advisory',
      explanation: `Relative humidity near ${humidDay.humidity}% with ${humidDay.lowTemp}°C minimum temperatures increases pressure for blight, rust, and aphids.`,
      suggestedAction:
        'Inspect lower leaves early morning and use Diagnosis to scan any suspicious spots promptly.',
      read: false,
      createdAt: todayIso,
    });
  }

  const windyDay = weather.forecast.find((d) => (d.windMaxKmh ?? 0) >= 18);
  if (windyDay) {
    const veryWindy = (windyDay.windMaxKmh ?? 0) >= 28;
    alerts.push({
      id: `om-wind-${windyDay.isoDate ?? todayIso}`,
      type: 'wind',
      priority: veryWindy ? 'high' : 'medium',
      category: 'Weather',
      dueBadge: windyDay.day === 'Today' ? 'Today' : windyDay.dateLabel,
      sourceTag: 'open-meteo',
      title: `Breezy Wind Window (${windyDay.windMaxKmh} km/h)`,
      affectedCrop: allCropsLabel,
      cropId: firstCrop?.id,
      expectedDateTime: `${windyDay.day} (${windyDay.dateLabel}) · Peak afternoon`,
      severity: veryWindy ? 'Watch' : 'Advisory',
      explanation: `Open-Meteo forecasts peak 10m winds up to ${windyDay.windMaxKmh} km/h in ${weather.locationLabel}, which can cause spray drift.`,
      suggestedAction:
        'Apply any preventive sprays before 9:00 AM when wind stays calm.',
      read: false,
      createdAt: todayIso,
    });
  }

  const coldDay = weather.forecast.find((d) => d.lowTemp <= 10);
  if (coldDay) {
    alerts.push({
      id: `om-cold-${coldDay.isoDate ?? todayIso}`,
      type: 'cold',
      priority: coldDay.lowTemp <= 5 ? 'high' : coldDay.lowTemp <= 8 ? 'medium' : 'low',
      category: 'Weather',
      dueBadge: coldDay.day === 'Today' ? 'Tonight' : coldDay.dateLabel,
      sourceTag: 'open-meteo',
      title: `Cool Night Minimum (${coldDay.lowTemp}°C)`,
      affectedCrop: allCropsLabel,
      cropId: firstCrop?.id,
      expectedDateTime: `${coldDay.day} (${coldDay.dateLabel}) · Night / Dawn`,
      severity: coldDay.lowTemp <= 6 ? 'Warning' : 'Advisory',
      explanation: `Nighttime temperatures are forecast to dip to ${coldDay.lowTemp}°C in ${weather.locationLabel}.`,
      suggestedAction:
        'Maintain balanced topsoil moisture so roots buffer overnight cooling stress.',
      read: false,
      createdAt: todayIso,
    });
  }

  const hotDay = weather.forecast.find((d) => d.highTemp >= 35 || (d.et0Mm ?? 0) >= 5.2);
  if (hotDay) {
    const extremeHeat = hotDay.highTemp >= 39 || (hotDay.et0Mm ?? 0) >= 6;
    alerts.push({
      id: `om-heat-${hotDay.isoDate ?? todayIso}`,
      type: 'heat',
      priority: extremeHeat ? 'high' : 'medium',
      category: 'Weather',
      dueBadge: hotDay.day === 'Today' ? 'Today' : hotDay.dateLabel,
      sourceTag: 'open-meteo',
      title: `High Heat & ET₀ Demand (${hotDay.highTemp}°C)`,
      affectedCrop: allCropsLabel,
      cropId: firstCrop?.id,
      expectedDateTime: `${hotDay.day} (${hotDay.dateLabel}) · Midday`,
      severity: hotDay.highTemp >= 40 ? 'Warning' : 'Watch',
      explanation: `High temperature (${hotDay.highTemp}°C) with daily ET₀ of ${hotDay.et0Mm ?? 5} mm accelerates soil moisture depletion.`,
      suggestedAction:
        'Irrigate early morning or evening and mulch exposed ridges where practical.',
      read: false,
      createdAt: todayIso,
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      id: `om-clear-${todayIso}`,
      type: 'heat',
      priority: 'low',
      category: 'Weather',
      dueBadge: 'Today',
      sourceTag: 'open-meteo',
      title: `Clear & Stable Field Window (${weather.currentTemp}°C)`,
      affectedCrop: allCropsLabel,
      cropId: firstCrop?.id,
      expectedDateTime: `Today (${weather.forecast[0]?.dateLabel ?? todayIso}) · ${weather.locationLabel}`,
      severity: 'Advisory',
      explanation: `Open-Meteo shows calm ${weather.condition.toLowerCase()} weather (${weather.humidity}% humidity, ${weather.windSpeed} km/h wind, topsoil moisture ${weather.soilMoistureTopPercent ?? 60}%).`,
      suggestedAction:
        'Ideal window for field inspection, weeding, and scheduled nutrient applications.',
      read: false,
      createdAt: todayIso,
    });
  }

  return alerts;
}
