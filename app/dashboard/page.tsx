'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  ChevronRight,
  Clock,
  Droplets,
  LandPlot,
  MapPin,
  Plus,
  ScanLine,
  ShieldAlert,
  Sprout,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { PageLoadingSkeleton } from '@/components/loading-skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { WeatherCard } from '@/components/weather-card';
import { useKrishi } from '@/context/krishi-context';
import { fromAcres, toAcres } from '@/data/bihar-locations';
import { deriveCropWeatherInsights } from '@/lib/open-meteo';
import { useIsClient } from '@/lib/use-is-client';
import { cn, formatLiveDisplayDate, formatReadableDate, getGreetingPeriod } from '@/lib/utils';

export default function DashboardPage() {
  const {
    hydrated,
    language,
    copy,
    profile,
    weather,
    weatherLoading,
    weatherError,
    refreshWeather,
    getWeatherForCrop,
    activeCrops,
    alerts,
    alertsLoading,
    alertsMeta,
    alertCounts,
    todayIso,
    uid,
    refreshProfileFromDb,
  } = useKrishi();

  const isClient = useIsClient();

  useEffect(() => {
    if (hydrated && uid) {
      void refreshProfileFromDb();
    }
  }, [hydrated, uid, refreshProfileFromDb]);

  const period = isClient ? getGreetingPeriod() : 'morning';
  const greetingText =
    period === 'morning'
      ? copy.home.greetingMorning
      : period === 'afternoon'
        ? copy.home.greetingAfternoon
        : copy.home.greetingEvening;
  const displayDate = isClient ? formatLiveDisplayDate(language) : todayIso ? formatReadableDate(todayIso) : '';

  if (!hydrated) {
    return (
      <AppShell title={copy.nav.dashboard}>
        <PageLoadingSkeleton />
      </AppShell>
    );
  }

  const totalAcres = activeCrops.reduce(
    (sum, c) => sum + toAcres(c.landSize, c.landUnit),
    0
  );
  const totalInPreferred = fromAcres(totalAcres, profile.preferredUnit);
  const formattedLand = `${totalInPreferred
    .toFixed(totalInPreferred >= 10 ? 1 : 2)
    .replace(/\.?0+$/, '')} ${profile.preferredUnit}${
    totalInPreferred !== 1 && profile.preferredUnit !== 'Katha' && profile.preferredUnit !== 'Bigha'
      ? 's'
      : ''
  }`;

  const topAlerts = alerts.slice(0, 3);
  const topHeadline = alerts[0]?.title;

  return (
    <AppShell
      title={copy.nav.dashboard}
      subtitle={`${profile.village}, ${profile.district}, ${profile.state}`}
    >
      <div className="space-y-6">
        {/* Welcome Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D4E6D0] bg-gradient-to-br from-[#14532D] via-[#15803D] to-[#1E8E49] p-5 text-white shadow-md sm:p-7">
          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-emerald-50 backdrop-blur-xs">
                <MapPin className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  {profile.village}, {profile.district} · {displayDate}
                </span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {greetingText}
              </h2>
              <p className="max-w-xl text-sm text-emerald-50/90">
                {profile.name} — {copy.home.friendlySubtitle}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-2xl border-white/30 bg-white/15 text-white hover:bg-white/25 hover:text-white font-bold backdrop-blur-xs"
              >
                <Link href="/my-crops">
                  <Sprout className="h-4.5 w-4.5" />
                  <span>{copy.nav.myCrops} ({activeCrops.length})</span>
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="amber"
                className="rounded-2xl bg-amber-400 text-[#14281D] shadow-md hover:bg-amber-300 font-extrabold"
              >
                <Link href="/my-crops/add">
                  <Plus className="h-5 w-5" />
                  <span>{copy.home.addCrop}</span>
                </Link>
              </Button>
            </div>
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-xl"
          />
        </section>

        {/* Farm Overview Stats */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <Link href="/my-crops" className="block">
            <Card className="krishi-card-hover p-3.5 sm:p-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                  <Sprout className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold text-[#52665A]">
                    {copy.home.activeCrops}
                  </p>
                  <p className="text-lg font-extrabold text-[#14281D] sm:text-xl">
                    {activeCrops.length}
                  </p>
                </div>
              </div>
            </Card>
          </Link>

          <Card className="p-3.5 sm:p-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <LandPlot className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-[#52665A]">
                  {copy.home.cultivatedLand}
                </p>
                <p className="truncate text-base font-extrabold text-[#14281D] sm:text-xl">
                  {formattedLand}
                </p>
              </div>
            </div>
          </Card>

          <Link href="/alerts" className="block">
            <Card className="krishi-card-hover p-3.5 sm:p-4">
              <div className="flex items-center gap-2.5">
                <div
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                    alertCounts.high > 0
                      ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-700'
                  )}
                >
                  <BellRing className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold text-[#52665A]">
                    {copy.home.cropAlerts}
                  </p>
                  <p className="text-lg font-extrabold text-[#14281D] sm:text-xl">
                    {alertCounts.total}
                  </p>
                </div>
              </div>
            </Card>
          </Link>
        </section>

        {/* Big Prominent Crop Alerts Action Button */}
        <section>
          <Link
            href="/alerts"
            className="group block rounded-3xl border-2 border-[#F59E0B]/50 bg-gradient-to-r from-[#FFFBEB] via-[#FEF3C7]/75 to-[#ECFDF5] p-5 shadow-md transition-all hover:-translate-y-0.5 hover:border-[#D97706] hover:shadow-lg sm:p-6"
          >
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                <div
                  className={cn(
                    'relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-sm',
                    alertCounts.high > 0
                      ? 'bg-red-600 text-white'
                      : 'bg-amber-500 text-white'
                  )}
                >
                  <BellRing className="h-7 w-7" />
                  {alertCounts.unread > 0 ? (
                    <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-[#14281D] px-1.5 text-[11px] font-extrabold text-white">
                      {alertCounts.unread}
                    </span>
                  ) : null}
                </div>

                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold tracking-tight text-[#14281D] sm:text-xl">
                      Crop & Weather Alerts
                    </h2>
                    <Badge variant="neutral" className="bg-white/90 text-[11px] font-extrabold">
                      {alertCounts.total} Total
                    </Badge>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#52665A]">
                      <Clock className="h-3 w-3 text-[#15803D]" />
                      {alertsLoading
                        ? 'Refreshing...'
                        : alertsMeta
                          ? '1h Cached · Live Engine'
                          : 'Live Engine'}
                    </span>
                  </div>

                  {/* Priority Breakdown Pills */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-extrabold text-red-800">
                      <span className="h-2 w-2 rounded-full bg-red-600" />
                      High: {alertCounts.high}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-900">
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                      Medium: {alertCounts.medium}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-1 text-xs font-extrabold text-[#14532D]">
                      <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                      Low: {alertCounts.low}
                    </span>
                  </div>

                  <p className="line-clamp-1 text-xs font-medium text-[#42594B] sm:text-sm">
                    {topHeadline
                      ? `Top alert: ${topHeadline}`
                      : 'Weather forecasts, crop growth stage windows, irrigation & harvest timing'}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#14532D] px-6 py-3.5 text-sm font-extrabold text-white shadow-sm transition-colors group-hover:bg-[#15803D] sm:text-base">
                <span>Open Crop Alerts ({alertCounts.total})</span>
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </div>
          </Link>
        </section>

        {/* Live Open-Meteo Weather Overview Card */}
        <section>
          <WeatherCard
            weather={weather}
            loading={weatherLoading}
            error={weatherError}
            onRefresh={() => void refreshWeather(true)}
          />
        </section>

        {/* Priority Alerts Preview */}
        {topAlerts.length > 0 ? (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-[#14281D]">
                  Priority Alerts Overview
                </h2>
                <p className="text-xs text-[#52665A]">
                  Auto-generated hourly from Open-Meteo weather & crop lifecycle timing (High → Medium → Low)
                </p>
              </div>
              <Link
                href="/alerts"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline"
              >
                <span>View all ({alertCounts.total})</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {topAlerts.map((alert) => (
                <Link key={alert.id} href="/alerts" className="block">
                  <Card
                    className={cn(
                      'krishi-card-hover h-full space-y-2 border-l-4 p-4',
                      alert.priority === 'high'
                        ? 'border-l-red-500'
                        : alert.priority === 'medium'
                          ? 'border-l-amber-500'
                          : 'border-l-[#15803D]'
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <Badge
                        variant={
                          alert.priority === 'high'
                            ? 'danger'
                            : alert.priority === 'medium'
                              ? 'amber'
                              : 'default'
                        }
                        className="uppercase text-[10px]"
                      >
                        {alert.priority} priority
                      </Badge>
                      {alert.dueBadge ? (
                        <span className="text-[11px] font-bold text-[#52665A]">
                          {alert.dueBadge}
                        </span>
                      ) : null}
                    </div>
                    <p className="line-clamp-2 text-sm font-extrabold text-[#14281D]">
                      {alert.title}
                    </p>
                    <p className="text-xs font-semibold text-[#15803D]">{alert.affectedCrop}</p>
                    <p className="line-clamp-2 text-xs text-[#52665A]">{alert.suggestedAction}</p>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* Live Crop Field Weather & Soil Watch */}
        {activeCrops.length > 0 && weather ? (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-[#14281D]">
                  Crop Field Weather Watch
                </h2>
                <p className="text-xs text-[#52665A]">
                  Live Open-Meteo topsoil moisture & field precautions tailored to each registered crop
                </p>
              </div>
              <Link
                href="/my-crops"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline"
              >
                <span>{copy.nav.myCrops}</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {activeCrops.slice(0, 3).map((crop) => {
                const cropWx = getWeatherForCrop(crop) ?? weather;
                const insights = deriveCropWeatherInsights(crop, cropWx);
                return (
                  <Link key={crop.id} href={`/my-crops/${crop.id}`} className="block">
                    <Card className="krishi-card-hover h-full space-y-2.5 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-[#14281D]">
                            {language === 'hi' ? crop.nameHi : crop.name}
                          </p>
                          <p className="truncate text-xs text-[#52665A]">
                            {crop.fieldName} · {crop.location.district}
                          </p>
                        </div>
                        <Badge
                          variant={
                            insights.soilMoistureStatus === 'Optimal'
                              ? 'default'
                              : insights.soilMoistureStatus === 'Low'
                                ? 'amber'
                                : 'sky'
                          }
                          className="shrink-0 text-[10px]"
                        >
                          <Droplets className="h-3 w-3" />
                          <span>{insights.soilMoisturePercent}%</span>
                        </Badge>
                      </div>

                      <p className="text-xs font-semibold text-[#14532D]">
                        {cropWx.currentTemp}°C · {cropWx.condition} ·{' '}
                        {insights.spraySuitable ? 'Spray-friendly' : 'Hold foliar spray'}
                      </p>

                      <p className="line-clamp-2 text-xs text-[#52665A]">
                        {insights.irrigationAdvice}
                      </p>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Quick Shortcuts */}
        <section className="grid gap-3 sm:grid-cols-3">
          <Link href="/my-crops">
            <Card className="krishi-card-hover flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                  <Sprout className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#14281D]">{copy.nav.myCrops}</p>
                  <p className="text-xs text-[#52665A]">{activeCrops.length} active fields</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#6D8275]" />
            </Card>
          </Link>

          <Link href="/diagnosis">
            <Card className="krishi-card-hover flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <ScanLine className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#14281D]">{copy.nav.diagnosis}</p>
                  <p className="text-xs text-[#52665A]">Scan crop leaf symptoms</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#6D8275]" />
            </Card>
          </Link>

          <Link href="/alerts">
            <Card className="krishi-card-hover flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-700">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#14281D]">{copy.nav.alerts}</p>
                  <p className="text-xs text-[#52665A]">
                    {alertCounts.total} alerts · {alertCounts.high} high priority
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#6D8275]" />
            </Card>
          </Link>
        </section>
      </div>
    </AppShell>
  );
}
