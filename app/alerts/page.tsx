'use client';

import { useMemo, useState } from 'react';
import {
  BellRing,
  CheckCheck,
  Clock,
  RefreshCw,
  Settings,
} from 'lucide-react';
import { AlertCard } from '@/components/alert-card';
import { AppShell } from '@/components/app-shell';
import { EmptyState } from '@/components/empty-state';
import { PageLoadingSkeleton } from '@/components/loading-skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useKrishi } from '@/context/krishi-context';
import { useIsClient } from '@/lib/use-is-client';
import { cn } from '@/lib/utils';
import type { AlertPriority } from '@/types/krishi';

export default function AlertsPage() {
  const {
    hydrated,
    copy,
    profile,
    weather,
    activeCrops,
    alerts,
    alertsLoading,
    alertsMeta,
    alertCounts,
    refreshCropAlerts,
    markAlertRead,
    markAllAlertsRead,
    updateProfile,
    showToast,
  } = useKrishi();

  const isClient = useIsClient();
  const [priorityFilter, setPriorityFilter] = useState<'all' | AlertPriority>('all');
  const [categoryTab, setCategoryTab] = useState<
    'all' | 'weather' | 'stage' | 'irrigation' | 'health'
  >('all');
  const [cropFilter, setCropFilter] = useState<string>('all');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (priorityFilter !== 'all' && a.priority !== priorityFilter) return false;
      if (cropFilter !== 'all' && a.cropId !== cropFilter) return false;
      if (categoryTab === 'weather') return a.category === 'Weather';
      if (categoryTab === 'stage') return a.category === 'Crop Stage' || a.category === 'Harvest';
      if (categoryTab === 'irrigation')
        return a.category === 'Irrigation' || a.category === 'Nutrition';
      if (categoryTab === 'health') return a.category === 'Crop Health';
      return true;
    });
  }, [alerts, categoryTab, cropFilter, priorityFilter]);

  const groupedByPriority = useMemo(() => {
    const high = filteredAlerts.filter((a) => a.priority === 'high');
    const medium = filteredAlerts.filter((a) => a.priority === 'medium');
    const low = filteredAlerts.filter((a) => a.priority === 'low');
    return { high, medium, low };
  }, [filteredAlerts]);

  if (!hydrated) {
    return (
      <AppShell title={copy.nav.alerts}>
        <PageLoadingSkeleton />
      </AppShell>
    );
  }

  const cacheTimeText = (() => {
    if (!isClient || !alertsMeta) return 'Hourly cached alerts (non-database)';
    const genTime = new Date(alertsMeta.generatedAt).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const expTime = new Date(alertsMeta.expiresAt).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `Generated ${genTime} · Cached until ${expTime} · Non-DB`;
  })();

  return (
    <AppShell
      title={copy.alerts.heading}
      subtitle="Hourly cached Open-Meteo weather, crop stage, irrigation & harvest advisories"
    >
      <div className="space-y-5">
        {/* Top Action & Priority Summary Bar */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-[#14281D]">
                    {copy.alerts.heading}
                  </h2>
                  <Badge variant="neutral">{alertCounts.total} total</Badge>
                  <Badge variant={alertCounts.unread > 0 ? 'amber' : 'default'}>
                    {alertCounts.unread} unread
                  </Badge>
                </div>
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#52665A]">
                  <Clock className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>{cacheTimeText}</span>
                  {weather ? (
                    <span>
                      · {weather.locationLabel} ({weather.currentTemp}°C, {weather.rainProbability}% rain)
                    </span>
                  ) : null}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  void refreshCropAlerts(true);
                  showToast('Alerts regenerated', 'Updated from latest Open-Meteo & crop timings.', 'info');
                }}
                disabled={alertsLoading}
                title="Regenerate 1-hour cached crop & weather alerts now"
              >
                <RefreshCw
                  className={cn('h-4 w-4 text-[#15803D]', alertsLoading && 'animate-spin')}
                />
                <span>Refresh</span>
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  markAllAlertsRead();
                  showToast('All alerts marked as read', undefined, 'info');
                }}
                disabled={alertCounts.unread === 0}
              >
                <CheckCheck className="h-4 w-4 text-[#15803D]" />
                <span>{copy.alerts.markAllRead}</span>
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setSettingsOpen(true)}
                aria-label="Notification settings"
              >
                <Settings className="h-4 w-4 text-[#52665A]" />
                <span className="hidden sm:inline">Preferences</span>
              </Button>
            </div>
          </div>

          {/* Priority Selector Cards */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => setPriorityFilter('all')}
              className={cn(
                'flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                priorityFilter === 'all'
                  ? 'border-[#15803D] bg-[#F0FDF4] ring-1 ring-[#15803D]'
                  : 'border-[#E6EFE4] bg-[#FAFDF9] hover:border-[#BBF7D0]'
              )}
            >
              <span className="text-xs font-bold text-[#14281D]">All Priorities</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-[#14281D] shadow-2xs">
                {alertCounts.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPriorityFilter('high')}
              className={cn(
                'flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                priorityFilter === 'high'
                  ? 'border-red-500 bg-red-50 ring-1 ring-red-500'
                  : 'border-red-200/70 bg-red-50/40 hover:border-red-300'
              )}
            >
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-red-800">
                <span className="h-2 w-2 rounded-full bg-red-600" />
                High
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-red-700 shadow-2xs">
                {alertCounts.high}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPriorityFilter('medium')}
              className={cn(
                'flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                priorityFilter === 'medium'
                  ? 'border-amber-500 bg-amber-50 ring-1 ring-amber-500'
                  : 'border-amber-200/70 bg-amber-50/40 hover:border-amber-300'
              )}
            >
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Medium
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-amber-800 shadow-2xs">
                {alertCounts.medium}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPriorityFilter('low')}
              className={cn(
                'flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                priorityFilter === 'low'
                  ? 'border-[#15803D] bg-[#DCFCE7] ring-1 ring-[#15803D]'
                  : 'border-[#BBF7D0]/80 bg-[#F0FDF4]/60 hover:border-[#86EFAC]'
              )}
            >
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#14532D]">
                <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                Low
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-[#15803D] shadow-2xs">
                {alertCounts.low}
              </span>
            </button>
          </div>

          {/* Category Tabs + Crop Filter */}
          <div className="mt-4 flex flex-col gap-3 border-t border-[#EEF3EC] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <Tabs
              value={categoryTab}
              onValueChange={(v) =>
                setCategoryTab(v as 'all' | 'weather' | 'stage' | 'irrigation' | 'health')
              }
              className="w-full sm:w-auto"
            >
              <TabsList className="flex w-full overflow-x-auto no-scrollbar sm:w-auto">
                <TabsTrigger value="all">{copy.alerts.tabs.all}</TabsTrigger>
                <TabsTrigger value="weather">{copy.alerts.tabs.weather}</TabsTrigger>
                <TabsTrigger value="stage">{copy.alerts.tabs.stage}</TabsTrigger>
                <TabsTrigger value="irrigation">{copy.alerts.tabs.irrigation}</TabsTrigger>
                <TabsTrigger value="health">{copy.alerts.tabs.health}</TabsTrigger>
              </TabsList>
              <TabsContent value="all" className="hidden" />
              <TabsContent value="weather" className="hidden" />
              <TabsContent value="stage" className="hidden" />
              <TabsContent value="irrigation" className="hidden" />
              <TabsContent value="health" className="hidden" />
            </Tabs>

            <select
              aria-label="Filter by crop"
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              className="h-10 rounded-xl border border-[#D4E0D2] bg-white px-3 text-xs font-semibold text-[#14281D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            >
              <option value="all">All Crops</option>
              {activeCrops.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.fieldName})
                </option>
              ))}
            </select>
          </div>
        </Card>

        {/* Priority-Grouped Alerts List */}
        {filteredAlerts.length === 0 ? (
          <EmptyState
            icon={BellRing}
            title="No matching alerts"
            description="No cached crop or weather alerts match the selected priority, category, or crop filter."
            action={
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPriorityFilter('all');
                  setCategoryTab('all');
                  setCropFilter('all');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          <div className="space-y-6">
            {groupedByPriority.high.length > 0 ? (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-red-800">
                    High Priority ({groupedByPriority.high.length})
                  </h3>
                </div>
                <div className="space-y-3">
                  {groupedByPriority.high.map((alert) => (
                    <AlertCard
                      key={alert.id}
                      alert={alert}
                      onMarkRead={() => {
                        markAlertRead(alert.id);
                        showToast('Alert marked as read', alert.title, 'info');
                      }}
                    />
                  ))}
                </div>
              </section>
            ) : null}

            {groupedByPriority.medium.length > 0 ? (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-900">
                    Medium Priority ({groupedByPriority.medium.length})
                  </h3>
                </div>
                <div className="space-y-3">
                  {groupedByPriority.medium.map((alert) => (
                    <AlertCard
                      key={alert.id}
                      alert={alert}
                      onMarkRead={() => {
                        markAlertRead(alert.id);
                        showToast('Alert marked as read', alert.title, 'info');
                      }}
                    />
                  ))}
                </div>
              </section>
            ) : null}

            {groupedByPriority.low.length > 0 ? (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#14532D]">
                    Low Priority ({groupedByPriority.low.length})
                  </h3>
                </div>
                <div className="space-y-3">
                  {groupedByPriority.low.map((alert) => (
                    <AlertCard
                      key={alert.id}
                      alert={alert}
                      onMarkRead={() => {
                        markAlertRead(alert.id);
                        showToast('Alert marked as read', alert.title, 'info');
                      }}
                    />
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </div>

      {/* Notification Settings Modal */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Alert Preferences</DialogTitle>
            <DialogDescription>
              Customize which weather and crop alerts you prioritize.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 space-y-4">
            {(
              [
                {
                  key: 'weatherAlerts',
                  title: 'Open-Meteo Weather Alerts',
                  desc: 'Rain, fog, heatwave & gusty wind warnings',
                },
                {
                  key: 'irrigationReminders',
                  title: 'Irrigation & Soil Moisture Alerts',
                  desc: 'Soil moisture & critical stage water alerts',
                },
                {
                  key: 'fertilizerSchedule',
                  title: 'Fertilizer & Stage Timing',
                  desc: 'Top-dressing, CRI & harvest preparation windows',
                },
                {
                  key: 'diseaseAlerts',
                  title: 'Pest & Disease Watch',
                  desc: 'Seasonal blight, rust, aphid & scan follow-up notices',
                },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#E6EFE4] bg-[#FAFDF9] p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-[#14281D]">{item.title}</p>
                  <p className="text-xs text-[#52665A]">{item.desc}</p>
                </div>
                <Switch
                  checked={profile.notifications[item.key]}
                  onCheckedChange={(checked) => {
                    updateProfile({
                      notifications: {
                        ...profile.notifications,
                        [item.key]: checked,
                      },
                    });
                    showToast('Preferences updated', item.title, 'info');
                  }}
                />
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
