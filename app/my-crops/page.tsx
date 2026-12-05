'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Archive,
  Cloud,
  Droplets,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sprout,
  Wind,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { CropCard } from '@/components/crop-card';
import { EmptyState } from '@/components/empty-state';
import { PageLoadingSkeleton } from '@/components/loading-skeleton';
import { WeatherGlyph } from '@/components/weather-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useKrishi } from '@/context/krishi-context';
import { cn } from '@/lib/utils';

export default function MyCropsPage() {
  const {
    hydrated,
    uid,
    dbStatus,
    cropsLoading,
    copy,
    profile,
    weather,
    weatherLoading,
    refreshWeather,
    activeCrops,
    archivedCrops,
    refreshCropsFromDb,
    restoreSampleCrops,
    showToast,
  } = useKrishi();

  const [showArchived, setShowArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (hydrated && uid) {
      void refreshCropsFromDb();
    }
  }, [hydrated, uid, refreshCropsFromDb]);

  if (!hydrated) {
    return (
      <AppShell title={copy.nav.myCrops}>
        <PageLoadingSkeleton />
      </AppShell>
    );
  }

  const baseList = showArchived ? archivedCrops : activeCrops;
  const q = searchQuery.trim().toLowerCase();
  const displayedCrops = q
    ? baseList.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.variety.toLowerCase().includes(q) ||
          c.fieldName.toLowerCase().includes(q) ||
          c.season.toLowerCase().includes(q)
      )
    : baseList;

  return (
    <AppShell
      title={copy.nav.myCrops}
      subtitle={`${activeCrops.length} active · ${profile.village}, ${profile.district}`}
    >
      <div className="space-y-5">
        {/* Focused My Crops Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold tracking-tight text-[#14281D]">
                {copy.home.myCropsHeading}
              </h2>
              <Badge variant={uid && dbStatus === 'synced' ? 'default' : 'amber'}>
                <Cloud className="h-3 w-3" />
                <span>
                  {cropsLoading
                    ? 'Loading from DB...'
                    : uid && dbStatus === 'synced'
                      ? 'MongoDB Synced'
                      : 'Local Cache'}
                </span>
              </Badge>
            </div>
            <p className="mt-0.5 text-xs sm:text-sm text-[#52665A]">
              Manage your registered fields, track growth stages, and ask AI about any crop.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {uid ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void refreshCropsFromDb()}
                disabled={cropsLoading}
                className="rounded-xl"
                title="Refresh crops from MongoDB"
              >
                <RefreshCw
                  className={cn('h-4 w-4 text-[#15803D]', cropsLoading && 'animate-spin')}
                />
                <span className="hidden sm:inline">Sync</span>
              </Button>
            ) : null}

            {archivedCrops.length > 0 ? (
              <Button
                type="button"
                size="sm"
                variant={showArchived ? 'secondary' : 'outline'}
                onClick={() => setShowArchived((v) => !v)}
                className="rounded-xl"
              >
                <Archive className="h-4 w-4" />
                <span>
                  {showArchived
                    ? `Active (${activeCrops.length})`
                    : `Archived (${archivedCrops.length})`}
                </span>
              </Button>
            ) : null}
            <Button asChild className="rounded-xl">
              <Link href="/my-crops/add">
                <Plus className="h-4 w-4" />
                <span>{copy.home.addCrop}</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Live Open-Meteo Weather Bar for Crops */}
        {weather ? (
          <Card className="flex flex-wrap items-center justify-between gap-3 border-[#DCE9D8] bg-gradient-to-r from-[#F6FAF4] to-white px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-2xs border border-[#E6EFE4]">
                <WeatherGlyph code={weather.conditionCode} className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-extrabold text-[#14281D]">
                    {weather.currentTemp}°C · {weather.condition}
                  </p>
                  <Badge variant="default" className="text-[10px]">
                    {copy.liveWeatherLabel}
                  </Badge>
                </div>
                <p className="text-xs text-[#52665A]">
                  {weather.locationLabel} · Rain {weather.rainProbability}%
                  {typeof weather.soilMoistureTopPercent === 'number'
                    ? ` · Topsoil ${weather.soilMoistureTopPercent}%`
                    : ''}
                  {typeof weather.evapotranspirationMm === 'number'
                    ? ` · ET₀ ${weather.evapotranspirationMm} mm/day`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-semibold text-[#355241]">
              <span className="inline-flex items-center gap-1">
                <Droplets className="h-3.5 w-3.5 text-sky-600" />
                {weather.humidity}% RH
              </span>
              <span className="inline-flex items-center gap-1">
                <Wind className="h-3.5 w-3.5 text-[#15803D]" />
                {weather.windSpeed} km/h
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void refreshWeather(true)}
                disabled={weatherLoading}
                className="h-8 rounded-xl px-2.5"
                title={copy.home.refreshWeather}
              >
                <RefreshCw
                  className={cn('h-3.5 w-3.5 text-[#15803D]', weatherLoading && 'animate-spin')}
                />
              </Button>
            </div>
          </Card>
        ) : null}

        {baseList.length > 0 ? (
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#6D8275]" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter crops by name, variety, field, or season..."
              className="pl-10"
            />
          </div>
        ) : null}

        {/* Crops Grid or Empty State */}
        {cropsLoading && baseList.length === 0 ? (
          <PageLoadingSkeleton />
        ) : displayedCrops.length === 0 ? (
          <EmptyState
            icon={Sprout}
            title={
              q
                ? 'No crops match your search'
                : showArchived
                  ? 'No archived crops'
                  : copy.home.noCropsTitle
            }
            description={
              q
                ? 'Try clearing your filter or search for another crop or field name.'
                : showArchived
                  ? 'Any crops you archive from your fields will appear here.'
                  : copy.home.noCropsDesc
            }
            action={
              q ? (
                <Button type="button" variant="outline" onClick={() => setSearchQuery('')}>
                  Clear Search
                </Button>
              ) : !showArchived ? (
                <Button asChild size="lg">
                  <Link href="/my-crops/add">
                    <Plus className="h-5 w-5" />
                    <span>{copy.home.addFirstCrop}</span>
                  </Link>
                </Button>
              ) : (
                <Button type="button" onClick={() => setShowArchived(false)}>
                  View Active Crops
                </Button>
              )
            }
            secondaryAction={
              !q && !showArchived ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    restoreSampleCrops();
                    showToast('Sample crops restored', 'Wheat, Mustard & Potato added back.');
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{copy.home.restoreDemoCrops}</span>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {displayedCrops.map((crop) => (
              <CropCard key={crop.id} crop={crop} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
