'use client';

import { useState } from 'react';
import {
  AlertCircle,
  Cloud,
  CloudFog,
  CloudRain,
  CloudSun,
  Compass,
  Droplets,
  Flame,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Sprout,
  Sun,
  Thermometer,
  Umbrella,
  Wind,
  X,
} from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useKrishi } from '@/context/krishi-context';
import { useIsClient } from '@/lib/use-is-client';
import { cn } from '@/lib/utils';
import type { ForecastDay, WeatherConditionCode, WeatherData } from '@/types/krishi';

interface PlaceSearchResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  label: string;
}

export function WeatherGlyph({
  code,
  className,
}: {
  code: WeatherConditionCode;
  className?: string;
}) {
  switch (code) {
    case 'sunny':
      return <Sun className={cn('text-amber-500', className)} />;
    case 'partly_cloudy':
      return <CloudSun className={cn('text-amber-500', className)} />;
    case 'rain':
      return <CloudRain className={cn('text-sky-600', className)} />;
    case 'mist':
      return <CloudFog className={cn('text-slate-500', className)} />;
    case 'windy':
      return <Wind className={cn('text-teal-600', className)} />;
    default:
      return <Cloud className={cn('text-slate-500', className)} />;
  }
}

export function ForecastCard({
  day,
  isToday = false,
}: {
  day: ForecastDay;
  isToday?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex min-w-[96px] flex-1 flex-col items-center justify-between rounded-2xl border px-3 py-3 text-center transition-colors',
        isToday
          ? 'border-[#86EFAC] bg-[#F0FDF4]'
          : 'border-[#E6EFE4] bg-[#FAFDF9] hover:border-[#BBF7D0]'
      )}
    >
      <div>
        <p className="text-xs font-bold text-[#14281D]">{day.day}</p>
        <p className="text-[11px] text-[#5E7467]">{day.dateLabel}</p>
      </div>
      <div className="my-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-2xs">
        <WeatherGlyph code={day.conditionCode} className="h-5 w-5" />
      </div>
      <div className="w-full space-y-0.5">
        <p className="text-xs font-extrabold text-[#14281D]">
          {day.highTemp}° <span className="font-medium text-[#6C8275]">/ {day.lowTemp}°</span>
        </p>
        <p className="inline-flex items-center justify-center gap-0.5 text-[11px] font-semibold text-sky-700">
          <Umbrella className="h-3 w-3" />
          {day.rainProbability}%
          {day.precipitationMm && day.precipitationMm > 0 ? (
            <span className="text-[10px] text-[#52665A]">· {day.precipitationMm}mm</span>
          ) : null}
        </p>
      </div>
    </div>
  );
}

export function WeatherCard({
  weather,
  loading = false,
  error = null,
  onRefresh,
}: {
  weather: WeatherData | null;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
}) {
  const {
    language,
    copy,
    weatherLocationOverride,
    setWeatherLocation,
    refreshWeather,
    showToast,
  } = useKrishi();
  const chartMounted = useIsClient();

  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState<PlaceSearchResult[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  const handleRefresh = () => {
    if (onRefresh) {
      onRefresh();
    } else {
      void refreshWeather(true);
    }
  };

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('GPS unavailable', 'Your browser does not support geolocation.', 'warning');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        setWeatherLocation({
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
          label: `GPS (${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°)`,
        });
        setLocationPickerOpen(false);
        showToast('Weather updated to GPS location', 'Loaded Open-Meteo forecast for your current coordinates.');
      },
      () => {
        setGpsLoading(false);
        showToast('Location permission denied', 'Allow location access or search your village/district manually.', 'warning');
      },
      { timeout: 8000 }
    );
  };

  const handleSearchPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = placeQuery.trim();
    if (q.length < 2) return;
    setSearchingPlaces(true);
    try {
      const res = await fetch(`/api/weather?action=geocode&q=${encodeURIComponent(q)}&count=6`);
      const data = (await res.json()) as { results?: PlaceSearchResult[] };
      setPlaceResults(Array.isArray(data.results) ? data.results : []);
    } catch {
      setPlaceResults([]);
    } finally {
      setSearchingPlaces(false);
    }
  };

  if (loading && !weather) {
    return (
      <Card className="overflow-hidden border-[#DCE9D8] bg-gradient-to-br from-white via-[#F9FCF7] to-[#EFF8EE] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                {copy.home.weatherHeading}
              </span>
              <Badge variant="default" className="text-[11px]">
                {copy.liveWeatherLabel}
              </Badge>
            </div>
            <p className="flex items-center gap-2 text-sm font-medium text-[#52665A]">
              <Loader2 className="h-4 w-4 animate-spin text-[#15803D]" />
              <span>{copy.home.weatherLoading}</span>
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-16 animate-pulse rounded-xl bg-[#E7F2E4]" />
          ))}
        </div>
        <div className="mt-4 h-28 animate-pulse rounded-2xl bg-[#E7F2E4]" />
      </Card>
    );
  }

  if (error && !weather) {
    return (
      <Card className="overflow-hidden border-amber-200 bg-amber-50/60 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#14281D]">{copy.home.weatherError}</p>
              <p className="mt-0.5 text-xs text-[#52665A]">{error}</p>
            </div>
          </div>
          <Button type="button" size="sm" onClick={handleRefresh} className="shrink-0 rounded-xl">
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            <span>{copy.home.retry}</span>
          </Button>
        </div>
      </Card>
    );
  }

  if (!weather) return null;

  const chartData = weather.forecast.map((d) => ({
    day: d.day,
    temp: d.highTemp,
    rain: d.rainProbability,
  }));

  const conditionText =
    language === 'hi' && weather.conditionHi ? weather.conditionHi : weather.condition;

  return (
    <Card className="overflow-hidden border-[#DCE9D8] bg-gradient-to-br from-white via-[#F9FCF7] to-[#EFF8EE]">
      <div className="p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start justify-between gap-3 sm:flex-1">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                  {copy.home.weatherHeading}
                </span>
                <Badge variant="default" className="gap-1.5 text-[10px] sm:text-[11px]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                  <span>{copy.liveWeatherLabel}</span>
                </Badge>
                {weatherLocationOverride ? (
                  <button
                    type="button"
                    onClick={() => {
                      setWeatherLocation(null);
                      showToast('Reset location', 'Showing weather for your profile village & district.', 'info');
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-[#DCE6DA] bg-white px-2 py-0.5 text-[10px] font-bold text-[#52665A] hover:text-[#14281D] cursor-pointer"
                    title="Reset to profile location"
                  >
                    <X className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                ) : null}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <p className="flex items-center gap-1 text-sm font-semibold text-[#41584A]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                  <span className="truncate">{weather.locationLabel}</span>
                </p>
                {weather.coordinates ? (
                  <span className="text-[11px] font-medium text-[#6C8275]">
                    ({weather.coordinates.latitude.toFixed(2)}°N, {weather.coordinates.longitude.toFixed(2)}°E)
                  </span>
                ) : null}
              </div>
            </div>

            {/* Mobile inline temperature hero */}
            <div className="flex shrink-0 items-center gap-2.5 rounded-2xl border border-[#DCE9D8] bg-white/95 px-3 py-2 shadow-2xs sm:hidden">
              <WeatherGlyph code={weather.conditionCode} className="h-7 w-7" />
              <div>
                <span className="text-xl font-extrabold tracking-tight text-[#14281D]">
                  {weather.currentTemp}°C
                </span>
                <p className="max-w-[96px] truncate text-[11px] font-medium text-[#52665A]">
                  {conditionText}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleUseGps}
                disabled={gpsLoading}
                className="h-8.5 rounded-xl px-2.5 text-xs font-semibold sm:h-8"
                title="Use current GPS coordinates"
              >
                {gpsLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#15803D]" />
                ) : (
                  <Compass className="h-3.5 w-3.5 text-[#15803D]" />
                )}
                <span>{copy.home.useGps}</span>
              </Button>

              <Button
                type="button"
                size="sm"
                variant={locationPickerOpen ? 'secondary' : 'outline'}
                onClick={() => setLocationPickerOpen((v) => !v)}
                className="h-8.5 rounded-xl px-2.5 text-xs font-semibold sm:h-8"
                title="Search location via Open-Meteo Geocoding"
              >
                <Search className="h-3.5 w-3.5 text-[#15803D]" />
                <span className="sm:hidden">Search</span>
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleRefresh}
                disabled={loading}
                className="h-8.5 rounded-xl px-2.5 text-xs font-semibold sm:h-8"
                title={copy.home.refreshWeather}
              >
                <RefreshCw className={cn('h-3.5 w-3.5 text-[#15803D]', loading && 'animate-spin')} />
                <span className="sm:hidden">Sync</span>
              </Button>
            </div>

            {/* Desktop temperature hero */}
            <div className="hidden items-center gap-3 rounded-2xl border border-[#DCE9D8] bg-white/90 px-3.5 py-2 shadow-2xs sm:flex">
              <WeatherGlyph code={weather.conditionCode} className="h-9 w-9" />
              <div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold tracking-tight text-[#14281D]">
                    {weather.currentTemp}°C
                  </span>
                </div>
                <p className="text-xs font-medium text-[#52665A]">{conditionText}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Inline Open-Meteo Geocoding Place Search */}
        {locationPickerOpen ? (
          <div className="mt-3 rounded-2xl border border-[#CBE2C8] bg-white p-3">
            <form onSubmit={handleSearchPlace} className="flex gap-2">
              <Input
                value={placeQuery}
                onChange={(e) => setPlaceQuery(e.target.value)}
                placeholder="Search village, town, or district (e.g. Gaya, Sabour, Pusa)..."
                className="h-9 text-xs"
              />
              <Button type="submit" size="sm" disabled={searchingPlaces} className="h-9 rounded-xl">
                {searchingPlaces ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Find'}
              </Button>
            </form>
            {placeResults.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {placeResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setWeatherLocation({
                        latitude: p.latitude,
                        longitude: p.longitude,
                        label: p.label,
                      });
                      setLocationPickerOpen(false);
                      setPlaceResults([]);
                      setPlaceQuery('');
                      showToast('Location updated', `Weather loaded for ${p.label}.`);
                    }}
                    className="rounded-full border border-[#DCE6DA] bg-[#FAFDF9] px-3 py-1 text-xs font-semibold text-[#14532D] hover:border-[#15803D] hover:bg-[#DCFCE7] cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Standard Weather Metrics */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="flex items-center gap-2.5 rounded-xl border border-[#E6EFE4] bg-white/85 px-3 py-2.5">
            <Thermometer className="h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="text-[11px] text-[#5E7467]">{copy.home.feelsLike}</p>
              <p className="text-sm font-bold text-[#14281D]">{weather.feelsLike}°C</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-[#E6EFE4] bg-white/85 px-3 py-2.5">
            <Droplets className="h-4 w-4 shrink-0 text-sky-600" />
            <div>
              <p className="text-[11px] text-[#5E7467]">{copy.home.humidity}</p>
              <p className="text-sm font-bold text-[#14281D]">{weather.humidity}%</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-[#E6EFE4] bg-white/85 px-3 py-2.5">
            <Umbrella className="h-4 w-4 shrink-0 text-indigo-600" />
            <div>
              <p className="text-[11px] text-[#5E7467]">{copy.home.rainChance}</p>
              <p className="text-sm font-bold text-[#14281D]">
                {weather.rainProbability}%
                {typeof weather.precipitationMm === 'number' && weather.precipitationMm > 0
                  ? ` (${weather.precipitationMm}mm)`
                  : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-[#E6EFE4] bg-white/85 px-3 py-2.5">
            <Wind className="h-4 w-4 shrink-0 text-[#15803D]" />
            <div>
              <p className="text-[11px] text-[#5E7467]">{copy.home.wind}</p>
              <p className="text-sm font-bold text-[#14281D]">{weather.windSpeed} km/h</p>
            </div>
          </div>
        </div>

        {/* Open-Meteo Agronomic Soil & ET0 Telemetry */}
        {(typeof weather.soilMoistureTopPercent === 'number' ||
          typeof weather.soilTemp === 'number' ||
          typeof weather.evapotranspirationMm === 'number') && (
          <div className="mt-2.5 grid grid-cols-3 gap-2 sm:gap-2.5">
            <div className="flex flex-col items-start gap-1 rounded-xl border border-[#DCEAD8] bg-[#F4FAF2] p-2.5 sm:flex-row sm:items-center sm:gap-2 sm:px-3 sm:py-2">
              <Sprout className="h-4 w-4 shrink-0 text-[#15803D]" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold leading-tight text-[#5E7467]">
                  {copy.home.soilMoisture}
                </p>
                <p className="text-xs font-extrabold text-[#14532D] sm:text-sm">
                  {weather.soilMoistureTopPercent ?? '—'}%
                  {typeof weather.soilMoistureRaw === 'number' ? (
                    <span className="ml-1 hidden text-[10px] font-medium text-[#52665A] sm:inline">
                      ({weather.soilMoistureRaw} m³/m³)
                    </span>
                  ) : null}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start gap-1 rounded-xl border border-[#DCEAD8] bg-[#F4FAF2] p-2.5 sm:flex-row sm:items-center sm:gap-2 sm:px-3 sm:py-2">
              <Thermometer className="h-4 w-4 shrink-0 text-amber-700" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold leading-tight text-[#5E7467]">
                  {copy.home.soilTemp}
                </p>
                <p className="text-xs font-extrabold text-[#14281D] sm:text-sm">
                  {typeof weather.soilTemp === 'number' ? `${weather.soilTemp}°C` : '—'}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start gap-1 rounded-xl border border-[#DCEAD8] bg-[#F4FAF2] p-2.5 sm:flex-row sm:items-center sm:gap-2 sm:px-3 sm:py-2">
              <Flame className="h-4 w-4 shrink-0 text-orange-600" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold leading-tight text-[#5E7467]">
                  {copy.home.evapotranspiration}
                </p>
                <p className="text-xs font-extrabold text-[#14281D] sm:text-sm">
                  {typeof weather.evapotranspirationMm === 'number'
                    ? `${weather.evapotranspirationMm} mm`
                    : '—'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Weather-based farming recommendation */}
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#BBF7D0] bg-[#DCFCE7]/60 px-4 py-3">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <p className="text-xs sm:text-sm font-medium leading-relaxed text-[#14532D]">
            {language === 'hi' ? weather.recommendationHi : weather.recommendation}
          </p>
        </div>

        {/* 5-day forecast + compact trend chart */}
        <div className="mt-5">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-[#52665A]">
              {copy.home.fiveDayForecast}
            </p>
            <span className="text-[11px] font-medium text-[#6C8275]">
              Temp (°C) & Rain (%)
            </span>
          </div>

          <div className="-mx-4 flex gap-2.5 overflow-x-auto snap-x px-4 pb-1 no-scrollbar sm:mx-0 sm:px-0">
            {weather.forecast.map((day, idx) => (
              <ForecastCard key={day.isoDate ?? day.day} day={day} isToday={idx === 0} />
            ))}
          </div>

          <div className="mt-3 rounded-2xl border border-[#E6EFE4] bg-white/80 px-3 pt-2.5 pb-1">
            <div className="h-24 w-full min-w-0">
              {chartMounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 6, right: 8, left: 8, bottom: 0 }}>
                    <defs>
                      <linearGradient id="rainFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0284C7" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#15803D" stopOpacity={0.24} />
                        <stop offset="95%" stopColor="#15803D" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#52665A' }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #DCE6DA',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="temp"
                      name="High Temp (°C)"
                      stroke="#15803D"
                      strokeWidth={2}
                      fill="url(#tempFill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="rain"
                      name="Rain Prob (%)"
                      stroke="#0284C7"
                      strokeWidth={2}
                      fill="url(#rainFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full animate-pulse rounded-xl bg-[#EEF4EC]" />
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
