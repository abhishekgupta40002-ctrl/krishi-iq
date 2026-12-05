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
      <div className="space-y-4 sm:space-y-6">
        {/* Welcome Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D4E6D0] bg-gradient-to-br from-[#14532D] via-[#15803D] to-[#1E8E49] p-4 text-white shadow-md sm:p-7">
          <div className="relative z-10 flex flex-col justify-between gap-3.5 sm:gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-50 backdrop-blur-xs sm:px-3 sm:text-xs">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span className="truncate">
                  {profile.village}, {profile.district} · {displayDate}
                </span>
              </div>
              <h2 className="text-xl font-extrabold tracking-tight sm:text-3xl">
                {greetingText}
              </h2>
              <p className="max-w-xl text-xs leading-relaxed text-emerald-50/90 sm:text-sm">
                {profile.name} — {copy.home.friendlySubtitle}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 shrink-0 sm:flex sm:flex-wrap sm:gap-2.5">
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-11 rounded-2xl border-white/30 bg-white/15 px-3 text-xs text-white hover:bg-white/25 hover:text-white font-bold backdrop-blur-xs sm:h-12 sm:px-5 sm:text-sm"
              >
                <Link href="/my-crops">
                  <Sprout className="h-4 w-4 shrink-0 sm:h-4.5 sm:w-4.5" />
                  <span className="truncate">{copy.nav.myCrops} ({activeCrops.length})</span>
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="amber"
                className="h-11 rounded-2xl bg-amber-400 px-3 text-xs text-[#14281D] shadow-md hover:bg-amber-300 font-extrabold sm:h-12 sm:px-5 sm:text-sm"
              >
                <Link href="/my-crops/add">
                  <Plus className="h-4.5 w-4.5 shrink-0 sm:h-5 sm:w-5" />
                  <span className="truncate">{copy.home.addCrop}</span>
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
        <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
          <Link href="/my-crops" className="block">
            <Card className="krishi-card-hover h-full p-3.5 sm:p-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                  <Sprout className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#52665A]">
                    {copy.home.activeCrops}
                  </p>
                  <p className="text-lg font-extrabold text-[#14281D] sm:text-xl">
                    {activeCrops.length}
                  </p>
                </div>
              </div>
            </Card>
          </Link>

          <Card className="h-full p-3.5 sm:p-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <LandPlot className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#52665A]">
                  {copy.home.cultivatedLand}
                </p>
                <p className="truncate text-base font-extrabold text-[#14281D] sm:text-xl">
                  {formattedLand}
                </p>
              </div>
            </div>
          </Card>

          <Link href="/alerts" className="col-span-2 block sm:col-span-1">
            <Card className="krishi-card-hover h-full p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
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
                    <p className="text-[11px] font-semibold text-[#52665A]">
                      {copy.home.cropAlerts}
                    </p>
                    <p className="text-lg font-extrabold text-[#14281D] sm:text-xl">
                      {alertCounts.total}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F8F1] px-2.5 py-1 text-[11px] font-bold text-[#14532D] sm:hidden">
                  <span>{alertCounts.high} High</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Card>
          </Link>
        </section>

        {/* Big Prominent Crop Alerts Action Button */}
        <section>
          <Link
            href="/alerts"
            className="group block rounded-3xl border-2 border-[#F59E0B]/50 bg-gradient-to-r from-[#FFFBEB] via-[#FEF3C7]/75 to-[#ECFDF5] p-4 shadow-md transition-all hover:-translate-y-0.5 hover:border-[#D97706] hover:shadow-lg sm:p-6"
          >
            <div className="flex flex-col justify-between gap-3.5 lg:flex-row lg:items-center lg:gap-4">
              <div className="flex items-start gap-3 sm:gap-4">
                <div
                  className={cn(
                    'relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm sm:h-14 sm:w-14',
                    alertCounts.high > 0
                      ? 'bg-red-600 text-white'
                      : 'bg-amber-500 text-white'
                  )}
                >
                  <BellRing className="h-6 w-6 sm:h-7 sm:w-7" />
                  {alertCounts.unread > 0 ? (
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#14281D] px-1 text-[10px] font-extrabold text-white sm:h-6 sm:min-w-6 sm:px-1.5 sm:text-[11px]">
                      {alertCounts.unread}
                    </span>
                  ) : null}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <h2 className="text-base font-extrabold tracking-tight text-[#14281D] sm:text-xl">
                      Crop &amp; Weather Alerts
                    </h2>
                    <Badge variant="neutral" className="bg-white/90 text-[11px] font-extrabold">
                      {alertCounts.total} Total
                    </Badge>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-[#52665A] sm:px-2.5 sm:text-[11px]">
                      <Clock className="h-3 w-3 text-[#15803D]" />
                      {alertsLoading
                        ? 'Refreshing...'
                        : alertsMeta
                          ? '1h Cached'
                          : 'Live Engine'}
                    </span>
                  </div>

                  {/* Priority Breakdown Pills */}
                  <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
                    <span className="inline-flex items-center justify-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-extrabold text-red-800 sm:px-3 sm:text-xs">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-red-600" />
                      <span>High: {alertCounts.high}</span>
                    </span>
                    <span className="inline-flex items-center justify-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-extrabold text-amber-900 sm:px-3 sm:text-xs">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                      <span>Med: {alertCounts.medium}</span>
                    </span>
                    <span className="inline-flex items-center justify-center gap-1 rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-2 py-1 text-[11px] font-extrabold text-[#14532D] sm:px-3 sm:text-xs">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#15803D]" />
                      <span>Low: {alertCounts.low}</span>
                    </span>
                  </div>

                  <p className="line-clamp-2 text-xs font-medium text-[#42594B] sm:line-clamp-1 sm:text-sm">
                    {topHeadline
                      ? `Top alert: ${topHeadline}`
                      : 'Weather forecasts, crop growth stage windows, irrigation & harvest timing'}
                  </p>
                </div>
              </div>

              <div className="flex w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#14532D] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-colors group-hover:bg-[#15803D] lg:w-auto sm:px-6 sm:py-3.5 sm:text-base">
                <span>Open Crop Alerts ({alertCounts.total})</span>
                <ArrowRight className="h-4.5 w-4.5 transition-transform group-hover:translate-x-0.5 sm:h-5 sm:w-5" />
              </div>
            </div>
          </Link>
        </section>

        {/* Quick Shortcuts (Thumb-friendly 3-column mobile dock + clean desktop strip) */}
        <section className="grid grid-cols-3 gap-2 sm:gap-3">
          <Link href="/my-crops">
            <Card className="krishi-card-hover flex h-full flex-col items-center justify-center gap-1.5 p-3 text-center sm:flex-row sm:justify-between sm:p-4 sm:text-left">
              <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D] sm:h-10 sm:w-10">
                  <Sprout className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#14281D] sm:text-sm">{copy.nav.myCrops}</p>
                  <p className="hidden text-xs text-[#52665A] sm:block">{activeCrops.length} active fields</p>
                </div>
              </div>
              <ChevronRight className="hidden h-4 w-4 text-[#6D8275] sm:block" />
            </Card>
          </Link>

          <Link href="/diagnosis">
            <Card className="krishi-card-hover flex h-full flex-col items-center justify-center gap-1.5 p-3 text-center sm:flex-row sm:justify-between sm:p-4 sm:text-left">
              <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 sm:h-10 sm:w-10">
                  <ScanLine className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#14281D] sm:text-sm">{copy.nav.diagnosis}</p>
                  <p className="hidden text-xs text-[#52665A] sm:block">Scan crop leaf symptoms</p>
                </div>
              </div>
              <ChevronRight className="hidden h-4 w-4 text-[#6D8275] sm:block" />
            </Card>
          </Link>

          <Link href="/alerts">
            <Card className="krishi-card-hover flex h-full flex-col items-center justify-center gap-1.5 p-3 text-center sm:flex-row sm:justify-between sm:p-4 sm:text-left">
              <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700 sm:h-10 sm:w-10">
                  <ShieldAlert className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#14281D] sm:text-sm">{copy.nav.alerts}</p>
                  <p className="hidden text-xs text-[#52665A] sm:block">
                    {alertCounts.total} alerts · {alertCounts.high} high priority
                  </p>
                </div>
              </div>
              <ChevronRight className="hidden h-4 w-4 text-[#6D8275] sm:block" />
            </Card>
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

        {/* Priority Alerts Preview (Horizontal snap strip on mobile, 3-col grid on desktop) */}
        {topAlerts.length > 0 ? (
          <section className="space-y-2.5 sm:space-y-3">
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-extrabold tracking-tight text-[#14281D] sm:text-lg">
                  Priority Alerts Overview
                </h2>
                <p className="text-xs text-[#52665A]">
                  Hourly alerts from Open-Meteo weather &amp; crop lifecycle timing (High → Low)
                </p>
              </div>
              <Link
                href="/alerts"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#15803D] hover:underline"
              >
                <span>View all ({alertCounts.total})</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="-mx-4 flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 pb-1 no-scrollbar sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
              {topAlerts.map((alert) => (
                <Link
                  key={alert.id}
                  href="/alerts"
                  className="block min-w-[82%] max-w-[85%] shrink-0 snap-start sm:min-w-[60%] md:min-w-0 md:max-w-none"
                >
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

        {/* Live Crop Field Weather & Soil Watch (Horizontal snap strip on mobile, 3-col grid on desktop) */}
        {activeCrops.length > 0 && weather ? (
          <section className="space-y-2.5 sm:space-y-3">
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-extrabold tracking-tight text-[#14281D] sm:text-lg">
                  Crop Field Weather Watch
                </h2>
                <p className="text-xs text-[#52665A]">
                  Live Open-Meteo topsoil moisture &amp; field precautions per crop plot
                </p>
              </div>
              <Link
                href="/my-crops"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#15803D] hover:underline"
              >
                <span>{copy.nav.myCrops}</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="-mx-4 flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 pb-1 no-scrollbar sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
              {activeCrops.slice(0, 3).map((crop) => {
                const cropWx = getWeatherForCrop(crop) ?? weather;
                const insights = deriveCropWeatherInsights(crop, cropWx);
                return (
                  <Link
                    key={crop.id}
                    href={`/my-crops/${crop.id}`}
                    className="block min-w-[82%] max-w-[85%] shrink-0 snap-start sm:min-w-[60%] md:min-w-0 md:max-w-none"
                  >
                    <Card className="krishi-card-hover h-full space-y-2.5 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-[#14281D]">
                            {language === 'hi' ? crop.nameHi : crop.name}
                          </p>
                          <p className="truncate text-xs text-[#52665A]">
                            {crop.fieldName} · {crop.location.pinnedLabel || crop.location.district}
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
      </div>
    </AppShell>
  );
}
