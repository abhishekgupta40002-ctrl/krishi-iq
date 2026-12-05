'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import {
  Bug,
  Calendar,
  Check,
  CloudRain,
  Droplets,
  FlaskConical,
  MapPin,
  Plus,
  ScanLine,
  ShieldAlert,
  Sparkles,
  Sprout,
  Wheat,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ActivityTimeline } from '@/components/activity-timeline';
import { AppShell } from '@/components/app-shell';
import { CropGrowthTimeline } from '@/components/crop-growth-timeline';
import { CropHealthBadge } from '@/components/crop-health-badge';
import { EmptyState } from '@/components/empty-state';
import { FieldLocationPinPicker } from '@/components/field-location-pin';
import { PageLoadingSkeleton } from '@/components/loading-skeleton';
import { RecommendationCard } from '@/components/recommendation-card';
import { SafeImage } from '@/components/safe-image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useKrishi } from '@/context/krishi-context';
import { formatLandSize } from '@/data/bihar-locations';
import { deriveCropWeatherInsights } from '@/lib/open-meteo';
import { useIsClient } from '@/lib/use-is-client';
import { cn, daysBetween, formatReadableDate } from '@/lib/utils';
import type { CropActivity } from '@/types/krishi';

export function CropDetailClient({
  params,
}: {
  params: Promise<{ cropId: string }>;
}) {
  const { cropId } = use(params);
  const {
    hydrated,
    language,
    copy,
    crops,
    getWeatherForCrop,
    todayIso,
    toggleRecommendation,
    toggleHarvestChecklist,
    updateCrop,
    addCropActivity,
    showToast,
  } = useKrishi();

  const chartMounted = useIsClient();
  const [pinEditorOpen, setPinEditorOpen] = useState(false);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [actType, setActType] = useState<CropActivity['type']>('irrigation');
  const [actTitle, setActTitle] = useState('');
  const [actDescription, setActDescription] = useState('');
  const [actDate, setActDate] = useState('');
  const [actNotes, setActNotes] = useState('');

  if (!hydrated) {
    return (
      <AppShell title="Crop Details" backHref="/my-crops">
        <PageLoadingSkeleton />
      </AppShell>
    );
  }

  const crop = crops.find((c) => c.id === cropId);

  if (!crop) {
    return (
      <AppShell title="Crop Not Found" backHref="/my-crops">
        <EmptyState
          title="Crop record not found"
          description="This crop may have been deleted or belongs to a cleared local session."
          action={
            <Button asChild>
              <Link href="/my-crops">Back to My Crops</Link>
            </Button>
          }
        />
      </AppShell>
    );
  }

  const daysSinceSowing = daysBetween(crop.sowingDate, todayIso);
  const cropWeather = getWeatherForCrop(crop);
  const weatherInsights = cropWeather ? deriveCropWeatherInsights(crop, cropWeather) : null;
  const activeMoisturePercent =
    weatherInsights?.soilMoisturePercent ?? crop.management.irrigation.soilMoisturePercent;
  const activeMoistureStatus =
    weatherInsights?.soilMoistureStatus ?? crop.management.irrigation.soilMoistureStatus;
  const activeMoistureHistory =
    weatherInsights?.moistureHistory ?? crop.management.irrigation.moistureHistory;
  const activeIrrigationAdvice =
    weatherInsights?.irrigationAdvice ?? crop.management.irrigation.nextRecommended;
  const activeUpcomingWeather =
    weatherInsights?.upcomingWeather ?? crop.management.weatherImpact.upcomingWeather;
  const activeWeatherRisks =
    weatherInsights?.risks ?? crop.management.weatherImpact.risks;
  const activeWeatherPrecautions =
    weatherInsights?.precautions ?? crop.management.weatherImpact.precautions;

  const handleLogActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actTitle.trim()) return;
    addCropActivity(crop.id, {
      type: actType,
      title: actTitle.trim(),
      description:
        actDescription.trim() || `Logged ${actType} activity for ${crop.name}.`,
      date: actDate || todayIso,
      time: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      notes: actNotes.trim() || undefined,
    });
    setActTitle('');
    setActDescription('');
    setActNotes('');
    setActivityModalOpen(false);
    showToast('Activity logged', `Added to ${crop.name} history.`);
  };

  return (
    <AppShell
      title={language === 'hi' ? crop.nameHi : crop.name}
      subtitle={`${crop.variety} · ${crop.fieldName}`}
      backHref="/my-crops"
    >
      <div className="space-y-6">
        {/* Hero Section */}
        <Card className="overflow-hidden border-[#DCE9D8]">
          <div className="relative h-52 w-full bg-[#E5EFE3] sm:h-64">
            <SafeImage
              src={crop.image}
              alt={`${crop.name} (${crop.variety})`}
              fill
              priority
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0C2918]/90 via-[#0C2918]/35 to-black/15" />

            <div className="absolute left-4 right-4 top-4 flex items-center justify-between gap-2">
              <CropHealthBadge status={crop.healthStatus} language={language} />
              <Badge variant="amber">{crop.season} Season</Badge>
            </div>

            <div className="absolute bottom-4 left-4 right-4 text-white sm:bottom-5 sm:left-6 sm:right-6">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {language === 'hi' ? crop.nameHi : crop.name}{' '}
                <span className="font-semibold text-emerald-200">({crop.variety})</span>
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-emerald-50/90">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-amber-300" />
                  {crop.fieldName} · {crop.location.village}, {crop.location.district}
                  {typeof crop.location.latitude === 'number' &&
                  typeof crop.location.longitude === 'number'
                    ? ` (${crop.location.latitude.toFixed(2)}°N, ${crop.location.longitude.toFixed(2)}°E)`
                    : ''}
                </span>
                <span>• {formatLandSize(crop.landSize, crop.landUnit)}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-[#E6EFE4] bg-white p-4 sm:grid-cols-4 sm:p-5">
            <div className="rounded-2xl bg-[#F6FAF4] p-3">
              <p className="text-[11px] font-semibold text-[#5E7467]">Sowing Date</p>
              <p className="mt-0.5 text-sm font-extrabold text-[#14281D]">
                {formatReadableDate(crop.sowingDate)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F6FAF4] p-3">
              <p className="text-[11px] font-semibold text-[#5E7467]">Days Since Sowing</p>
              <p className="mt-0.5 text-sm font-extrabold text-[#15803D]">
                {daysSinceSowing} Days
              </p>
            </div>
            <div className="rounded-2xl bg-[#F6FAF4] p-3">
              <p className="text-[11px] font-semibold text-[#5E7467]">Current Stage</p>
              <p className="mt-0.5 truncate text-sm font-extrabold text-[#14281D]">
                {crop.currentStageName}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F6FAF4] p-3">
              <p className="text-[11px] font-semibold text-[#5E7467]">Est. Harvest Period</p>
              <p className="mt-0.5 text-sm font-extrabold text-[#14281D]">
                {formatReadableDate(crop.estimatedHarvestDate)}
              </p>
            </div>
          </div>
        </Card>

        {/* Prominent Ask About My Crop Card */}
        <Card className="overflow-hidden border-[#86EFAC] bg-gradient-to-r from-[#14532D] via-[#15803D] to-[#1D7F44] p-5 text-white shadow-md sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-amber-300 backdrop-blur-xs">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-extrabold tracking-tight">
                    {copy.cropDetails.assistantTitle}
                  </h3>
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    Gemini AI
                  </span>
                </div>
                <p className="mt-0.5 text-xs sm:text-sm text-emerald-50/90">
                  {copy.cropDetails.assistantSubtitle}
                </p>
              </div>
            </div>

            <Button
              asChild
              size="lg"
              className="shrink-0 rounded-2xl bg-white text-[#14532D] hover:bg-emerald-50 font-extrabold shadow-sm"
            >
              <Link href={`/my-crops/${crop.id}/assistant`}>
                <Sparkles className="h-4.5 w-4.5 text-[#15803D]" />
                <span>{copy.cropDetails.askAboutCrop}</span>
              </Link>
            </Button>
          </div>
        </Card>

        {/* Today's Recommended Actions */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-[#14281D]">
              {copy.cropDetails.todaysActions}
            </h3>
            <span className="text-xs font-semibold text-[#52665A]">
              {crop.recommendations.filter((r) => !r.completed).length} pending
            </span>
          </div>
          <div className="space-y-2.5">
            {crop.recommendations.map((rec) => (
              <RecommendationCard
                key={rec.id}
                recommendation={rec}
                completedLabel={copy.cropDetails.completed}
                markLabel={copy.cropDetails.markCompleted}
                onToggleComplete={() => {
                  toggleRecommendation(crop.id, rec.id);
                  showToast(
                    rec.completed ? 'Action reopened' : 'Action completed!',
                    rec.title,
                    rec.completed ? 'info' : 'success'
                  );
                }}
              />
            ))}
          </div>
        </section>

        {/* Crop Growth Timeline */}
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sprout className="h-5 w-5 text-[#15803D]" />
              <h3 className="text-lg font-extrabold text-[#14281D]">
                {copy.cropDetails.growthTimeline}
              </h3>
            </div>
            <Badge variant="default">{crop.lifecycleProgress}% Complete</Badge>
          </div>
          <CropGrowthTimeline stages={crop.stages} language={language} />
        </Card>

        {/* Crop Management Hub */}
        <section className="space-y-4">
          <h3 className="text-lg font-extrabold text-[#14281D]">
            {copy.cropDetails.managementHeading}
          </h3>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Irrigation Card */}
            <Card className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                      <Droplets className="h-4.5 w-4.5" />
                    </span>
                    <span>Irrigation & Soil Moisture</span>
                  </CardTitle>
                  <Badge variant="sky">
                    {activeMoistureStatus} ({activeMoisturePercent}%)
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3.5 text-xs sm:text-sm">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-xl bg-[#F5F9F3] p-3">
                    <p className="text-[11px] font-semibold text-[#5E7467]">Last Irrigation</p>
                    <p className="mt-0.5 font-bold text-[#14281D]">
                      {crop.management.irrigation.lastIrrigation}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F5F9F3] p-3">
                    <p className="text-[11px] font-semibold text-[#5E7467]">
                      {weatherInsights ? 'Live Open-Meteo Advice' : 'Next Recommended'}
                    </p>
                    <p className="mt-0.5 font-bold text-[#15803D]">
                      {activeIrrigationAdvice}
                    </p>
                  </div>
                </div>

                {weatherInsights ? (
                  <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-[#355241]">
                    <span className="rounded-full border border-[#DCE6DA] bg-[#FAFDF9] px-2.5 py-1">
                      0–7 cm: {weatherInsights.soilMoistureRaw.toFixed(3)} m³/m³
                    </span>
                    <span className="rounded-full border border-[#DCE6DA] bg-[#FAFDF9] px-2.5 py-1">
                      Soil Temp: {weatherInsights.soilTemp}°C
                    </span>
                    <span className="rounded-full border border-[#DCE6DA] bg-[#FAFDF9] px-2.5 py-1">
                      ET₀: {weatherInsights.et0Mm.toFixed(1)} mm/day
                    </span>
                  </div>
                ) : null}

                <p className="text-xs text-[#42594B]">
                  <span className="font-bold text-[#14281D]">Water Requirement: </span>
                  {crop.management.irrigation.waterRequirement}
                </p>

                <div className="rounded-2xl border border-[#E6EFE4] bg-[#FAFDF9] p-3">
                  <p className="mb-1.5 text-[11px] font-bold text-[#52665A]">
                    {weatherInsights
                      ? '5-Day Topsoil Moisture Trend (Open-Meteo 0–7 cm)'
                      : '5-Day Topsoil Moisture Trend (%)'}
                  </p>
                  <div className="h-28 w-full min-w-0">
                    {chartMounted ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={activeMoistureHistory}>
                          <defs>
                            <linearGradient id="moistureGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#0284C7" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                            </linearGradient>
                          </defs>
                          <XAxis
                            dataKey="day"
                            tick={{ fontSize: 10, fill: '#52665A' }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis hide domain={[30, 100]} />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="moisture"
                            name="Moisture (%)"
                            stroke="#0284C7"
                            strokeWidth={2}
                            fill="url(#moistureGrad)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full w-full animate-pulse rounded-xl bg-[#EEF4EC]" />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Fertilizer Card */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
                      <FlaskConical className="h-4.5 w-4.5" />
                    </span>
                    <span>Fertilizer & Nutrition</span>
                  </CardTitle>
                  <Badge variant="default">{crop.conditions.farmingPreference}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3.5 text-xs sm:text-sm">
                <div className="rounded-xl bg-[#F5F9F3] p-3">
                  <p className="text-[11px] font-semibold text-[#5E7467]">Applied History</p>
                  <p className="mt-0.5 font-bold text-[#14281D]">
                    {crop.management.fertilizer.history}
                  </p>
                </div>

                <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                    Upcoming Application ({crop.management.fertilizer.upcomingDate})
                  </p>
                  <p className="mt-0.5 font-bold text-[#14532D]">
                    {crop.management.fertilizer.upcomingApplication}
                  </p>
                  <p className="mt-1 text-xs text-[#3F5749]">
                    Guide: {crop.management.fertilizer.npkRecommendation}
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  {crop.management.fertilizer.nutrients.map((n) => (
                    <div key={n.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#355241]">{n.name}</span>
                        <span className="font-bold text-[#15803D]">{n.current}% met</span>
                      </div>
                      <Progress value={n.current} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Pest & Disease Card */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                      <Bug className="h-4.5 w-4.5" />
                    </span>
                    <span>Pest & Disease Watch</span>
                  </CardTitle>
                  <CropHealthBadge status={crop.healthStatus} language={language} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3.5 text-xs sm:text-sm">
                <p className="font-medium text-[#14281D]">
                  {crop.management.pestDisease.statusText}
                </p>

                <div>
                  <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5E7467]">
                    Potential Seasonal Risks
                  </p>
                  <ul className="space-y-1.5">
                    {crop.management.pestDisease.potentialRisks.map((risk) => (
                      <li
                        key={risk}
                        className="flex items-start gap-2 rounded-xl bg-[#FAFDF9] px-3 py-2 text-xs text-[#355241] border border-[#E6EFE4]"
                      >
                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span>{risk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="rounded-xl bg-amber-50/80 px-3 py-2 text-xs font-medium text-amber-950 border border-amber-200/80">
                  <span className="font-bold">Tip: </span>
                  {crop.management.pestDisease.preventiveTip}
                </p>

                <Button asChild className="w-full rounded-xl">
                  <Link href={`/diagnosis?cropId=${crop.id}`}>
                    <ScanLine className="h-4 w-4" />
                    <span>{copy.cropDetails.diagnoseCrop}</span>
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Weather Impact & Harvest Preparation */}
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                        <CloudRain className="h-4.5 w-4.5" />
                      </span>
                      <span>Weather Impact</span>
                    </CardTitle>
                    <div className="flex items-center gap-1.5">
                      {weatherInsights ? (
                        <Badge variant="default" className="text-[10px]">
                          {copy.liveWeatherLabel}
                        </Badge>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setPinEditorOpen((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DCE6DA] bg-[#F7FBF5] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D] hover:bg-[#DCFCE7] cursor-pointer"
                      >
                        <MapPin className="h-3 w-3" />
                        <span>
                          {pinEditorOpen
                            ? 'Hide Pin'
                            : typeof crop.location.latitude === 'number'
                              ? 'Pinned'
                              : 'Pin Location'}
                        </span>
                      </button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs sm:text-sm">
                  {pinEditorOpen ? (
                    <FieldLocationPinPicker
                      compact
                      latitude={crop.location.latitude}
                      longitude={crop.location.longitude}
                      pinnedLabel={crop.location.pinnedLabel}
                      fallbackLocationText={`${crop.location.village}, ${crop.location.district}`}
                      onPinChange={(pin) => {
                        updateCrop(crop.id, {
                          location: {
                            ...crop.location,
                            latitude: pin?.latitude,
                            longitude: pin?.longitude,
                            pinnedLabel: pin?.pinnedLabel,
                          },
                        });
                        setPinEditorOpen(false);
                        showToast(
                          pin ? 'Field pin saved' : 'Field pin cleared',
                          pin
                            ? `Open-Meteo & AI assistant synced to ${pin.latitude.toFixed(4)}°N, ${pin.longitude.toFixed(4)}°E.`
                            : `Using ${crop.location.village}, ${crop.location.district} weather.`
                        );
                      }}
                    />
                  ) : null}
                  <p className="font-medium text-[#14281D]">
                    {activeUpcomingWeather}
                  </p>
                  {activeWeatherRisks.length > 0 ? (
                    <div className="space-y-1">
                      {activeWeatherRisks.map((risk) => (
                        <p key={risk} className="text-xs font-medium text-amber-800">
                          • {risk}
                        </p>
                      ))}
                    </div>
                  ) : null}
                  <div className="space-y-1.5">
                    {activeWeatherPrecautions.map((p) => (
                      <div
                        key={p}
                        className="flex items-start gap-2 rounded-xl bg-[#F4FAF2] px-3 py-2 text-xs font-medium text-[#14532D]"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                        <span>{p}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                        <Wheat className="h-4.5 w-4.5" />
                      </span>
                      <span>Harvest Preparation</span>
                    </CardTitle>
                    <Badge variant="neutral">Demo Estimate</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-xs sm:text-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-[#FAFDF9] p-2.5 border border-[#E6EFE4]">
                      <p className="text-[11px] text-[#5E7467]">Harvest Window</p>
                      <p className="font-bold text-[#14281D]">
                        {crop.management.harvestPrep.window}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FAFDF9] p-2.5 border border-[#E6EFE4]">
                      <p className="text-[11px] text-[#5E7467]">Illustrative Yield</p>
                      <p className="font-bold text-[#15803D]">
                        {crop.management.harvestPrep.estimatedYield}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {crop.management.harvestPrep.checklist.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleHarvestChecklist(crop.id, item.id)}
                        className="flex w-full items-center gap-2.5 rounded-xl border border-[#E6EFE4] bg-white px-3 py-2 text-left text-xs transition-colors hover:bg-[#F7FBF5] cursor-pointer"
                      >
                        <span
                          className={cn(
                            'flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border',
                            item.done
                              ? 'border-[#15803D] bg-[#15803D] text-white'
                              : 'border-[#B9CEB5]'
                          )}
                        >
                          {item.done ? <Check className="h-3 w-3" /> : null}
                        </span>
                        <span
                          className={cn(
                            'font-medium',
                            item.done ? 'line-through text-[#6C8275]' : 'text-[#14281D]'
                          )}
                        >
                          {item.text}
                        </span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Crop Activity History */}
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-[#14281D]">
                {copy.cropDetails.activityHistory}
              </h3>
              <p className="text-xs text-[#52665A]">
                All irrigations, fertilizers, diagnoses, and field observations saved locally.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => setActivityModalOpen(true)}
              className="rounded-xl"
            >
              <Plus className="h-4 w-4" />
              <span>{copy.cropDetails.addActivity}</span>
            </Button>
          </div>

          <ActivityTimeline activities={crop.activities} />
        </Card>
      </div>

      {/* Add Activity Modal */}
      <Dialog open={activityModalOpen} onOpenChange={setActivityModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Activity for {crop.name}</DialogTitle>
            <DialogDescription>
              Record irrigation, fertilizer application, pesticide spray, or your field observation.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLogActivity} className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#355241]">
                Activity Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'irrigation', label: 'Irrigation' },
                    { id: 'fertilizer', label: 'Fertilizer' },
                    { id: 'observation', label: 'Observation' },
                    { id: 'pesticide', label: 'Spray' },
                    { id: 'task', label: 'Field Task' },
                    { id: 'diagnosis', label: 'Health Check' },
                  ] as { id: CropActivity['type']; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActType(t.id)}
                    className={cn(
                      'rounded-xl border py-2 text-xs font-bold transition-colors cursor-pointer',
                      actType === t.id
                        ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                        : 'border-[#DCE6DA] bg-white text-[#52665A]'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355241]">
                  Activity Title
                </label>
                <Input
                  value={actTitle}
                  onChange={(e) => setActTitle(e.target.value)}
                  placeholder="e.g. Applied 30 kg Urea"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355241]">
                  Date
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#6D8275]" />
                  <Input
                    type="date"
                    value={actDate || todayIso}
                    onChange={(e) => setActDate(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355241]">
                Details
              </label>
              <Textarea
                value={actDescription}
                onChange={(e) => setActDescription(e.target.value)}
                placeholder="Describe quantity, area covered, or what you observed..."
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355241]">
                Notes (Optional)
              </label>
              <Input
                value={actNotes}
                onChange={(e) => setActNotes(e.target.value)}
                placeholder="Any extra reminder for next visit"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setActivityModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Activity</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
