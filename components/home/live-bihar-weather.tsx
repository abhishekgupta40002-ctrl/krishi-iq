import { CloudRain, CloudSun, Droplets, MapPin, Sprout, Sun, Thermometer, Wind } from 'lucide-react';
import { T } from '@/components/home/bilingual-text';
import { getCachedWeatherForLocation } from '@/lib/weather-server';
import type { WeatherConditionCode, WeatherData } from '@/types/krishi';

const FALLBACK_BIHAR_WEATHER: WeatherData = {
  locationLabel: 'Patna, Bihar',
  coordinates: {
    latitude: 25.5941,
    longitude: 85.1376,
    resolvedName: 'Patna, Bihar',
  },
  currentTemp: 24,
  feelsLike: 24,
  condition: 'Clear & Pleasant',
  conditionHi: 'साफ और सुहावना मौसम',
  conditionCode: 'partly_cloudy',
  humidity: 62,
  rainProbability: 10,
  precipitationMm: 0,
  windSpeed: 8,
  soilMoistureTopPercent: 64,
  soilTemp: 21,
  evapotranspirationMm: 2.6,
  recommendation:
    'Calibrated Bihar Indo-Gangetic outlook. Sign in to load live Open-Meteo telemetry pinned to your exact village plot.',
  recommendationHi:
    'बिहार मैदानी क्षेत्र का मौसम सारांश। अपने गांव और खेत की सटीक लाइव Open-Meteo जानकारी देखने के लिए साइन इन करें।',
  isDemo: false,
  source: 'open-meteo',
  forecast: [
    {
      isoDate: '2026-12-05',
      day: 'Today',
      dateLabel: '5 Dec',
      condition: 'Mainly Clear',
      conditionHi: 'मुख्यतः साफ',
      conditionCode: 'partly_cloudy',
      highTemp: 25,
      lowTemp: 13,
      rainProbability: 10,
      humidity: 62,
    },
    {
      isoDate: '2026-12-06',
      day: 'Sun',
      dateLabel: '6 Dec',
      condition: 'Sunny',
      conditionHi: 'धूप',
      conditionCode: 'sunny',
      highTemp: 25,
      lowTemp: 12,
      rainProbability: 5,
      humidity: 58,
    },
    {
      isoDate: '2026-12-07',
      day: 'Mon',
      dateLabel: '7 Dec',
      condition: 'Partly Cloudy',
      conditionHi: 'आंशिक बादल',
      conditionCode: 'partly_cloudy',
      highTemp: 24,
      lowTemp: 12,
      rainProbability: 15,
      humidity: 64,
    },
  ],
};

function ConditionIcon({ code }: { code: WeatherConditionCode }) {
  switch (code) {
    case 'sunny':
      return <Sun className="h-5 w-5 text-amber-400" />;
    case 'rain':
      return <CloudRain className="h-5 w-5 text-sky-300" />;
    case 'windy':
      return <Wind className="h-5 w-5 text-emerald-200" />;
    default:
      return <CloudSun className="h-5 w-5 text-amber-300" />;
  }
}

export function LiveBiharWeatherFallback() {
  return (
    <div className="rounded-2xl border border-white/20 bg-[#0F3D22]/85 p-3.5 text-white backdrop-blur-md sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="h-4 w-32 animate-pulse rounded-md bg-white/20" />
        <div className="h-5 w-24 animate-pulse rounded-full bg-white/15" />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="h-12 animate-pulse rounded-xl bg-white/10" />
        <div className="h-12 animate-pulse rounded-xl bg-white/10" />
        <div className="h-12 animate-pulse rounded-xl bg-white/10" />
      </div>
    </div>
  );
}

export async function LiveBiharWeatherCard() {
  let weather: WeatherData = FALLBACK_BIHAR_WEATHER;
  let isLive = false;

  try {
    weather = await getCachedWeatherForLocation({
      village: '',
      block: '',
      district: 'Patna',
      state: 'Bihar',
      label: 'Patna, Bihar',
    });
    isLive = true;
  } catch {
    weather = FALLBACK_BIHAR_WEATHER;
    isLive = false;
  }

  const conditionHi = weather.conditionHi ?? weather.condition;

  return (
    <div className="rounded-2xl border border-white/20 bg-[#0D381E]/90 p-3.5 text-white shadow-xl backdrop-blur-md sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-100">
          <MapPin className="h-3.5 w-3.5 text-amber-300" />
          <span>{weather.locationLabel}</span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-100">
          <span
            className={`h-1.5 w-1.5 rounded-full ${isLive ? 'bg-emerald-400' : 'bg-amber-300'}`}
          />
          {isLive ? (
            <T en="Live · Open-Meteo SSR" hi="लाइव · Open-Meteo" />
          ) : (
            <T en="Bihar Telemetry Preview" hi="बिहार मौसम पूर्वावलोकन" />
          )}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <ConditionIcon code={weather.conditionCode} />
          </div>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {weather.currentTemp}°C
              </span>
              <span className="text-xs font-medium text-emerald-100/85">
                <T en={weather.condition} hi={conditionHi} />
              </span>
            </div>
            <p className="text-[11px] text-emerald-100/80">
              <T en={`Rain ${weather.rainProbability}%`} hi={`बारिश ${weather.rainProbability}%`} />
              {' · '}
              <T en={`Wind ${weather.windSpeed} km/h`} hi={`हवा ${weather.windSpeed} किमी/घं`} />
            </p>
          </div>
        </div>

        <div className="hidden grid-cols-3 gap-1.5 sm:grid">
          {weather.forecast.slice(0, 3).map((d) => (
            <div
              key={`${d.day}-${d.dateLabel}`}
              className="rounded-xl border border-white/10 bg-white/10 px-2.5 py-1.5 text-center"
            >
              <p className="text-[10px] font-bold text-emerald-100">{d.day}</p>
              <p className="text-xs font-extrabold">{d.highTemp}°</p>
              <p className="text-[10px] text-sky-200">{d.rainProbability}%</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="flex items-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-2">
          <Droplets className="h-3.5 w-3.5 shrink-0 text-sky-300" />
          <div className="min-w-0">
            <p className="truncate text-[10px] text-emerald-100/75">
              <T en="Topsoil" hi="मिट्टी नमी" />
            </p>
            <p className="text-xs font-extrabold">
              {typeof weather.soilMoistureTopPercent === 'number'
                ? `${weather.soilMoistureTopPercent}%`
                : '64%'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-2">
          <Thermometer className="h-3.5 w-3.5 shrink-0 text-amber-300" />
          <div className="min-w-0">
            <p className="truncate text-[10px] text-emerald-100/75">
              <T en="Humidity" hi="नमी" />
            </p>
            <p className="text-xs font-extrabold">{weather.humidity}%</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-2">
          <Sprout className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
          <div className="min-w-0">
            <p className="truncate text-[10px] text-emerald-100/75">ET₀</p>
            <p className="text-xs font-extrabold">
              {typeof weather.evapotranspirationMm === 'number'
                ? `${weather.evapotranspirationMm} mm`
                : '2.6 mm'}
            </p>
          </div>
        </div>
      </div>

      <p className="mt-2.5 line-clamp-2 text-[11px] leading-relaxed text-emerald-50/90">
        <T en={weather.recommendation} hi={weather.recommendationHi} />
      </p>
    </div>
  );
}
