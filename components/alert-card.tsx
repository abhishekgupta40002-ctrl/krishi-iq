'use client';

import Link from 'next/link';
import {
  Bug,
  CalendarClock,
  Check,
  CloudRain,
  Droplets,
  FlaskConical,
  Snowflake,
  Sprout,
  Stethoscope,
  Sun,
  Wheat,
  Wind,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { AlertPriority, AlertType, WeatherAlert } from '@/types/krishi';

const ALERT_META: Record<
  AlertType,
  { icon: typeof CloudRain; iconBg: string; accentBorder: string }
> = {
  rain: {
    icon: CloudRain,
    iconBg: 'bg-sky-100 text-sky-700',
    accentBorder: 'border-l-sky-500',
  },
  wind: {
    icon: Wind,
    iconBg: 'bg-teal-100 text-teal-700',
    accentBorder: 'border-l-teal-500',
  },
  heat: {
    icon: Sun,
    iconBg: 'bg-amber-100 text-amber-700',
    accentBorder: 'border-l-amber-500',
  },
  waterlogging: {
    icon: Droplets,
    iconBg: 'bg-indigo-100 text-indigo-700',
    accentBorder: 'border-l-indigo-500',
  },
  cold: {
    icon: Snowflake,
    iconBg: 'bg-cyan-100 text-cyan-700',
    accentBorder: 'border-l-cyan-500',
  },
  irrigation: {
    icon: Droplets,
    iconBg: 'bg-sky-100 text-sky-700',
    accentBorder: 'border-l-sky-500',
  },
  fertilizer: {
    icon: FlaskConical,
    iconBg: 'bg-[#DCFCE7] text-[#15803D]',
    accentBorder: 'border-l-[#15803D]',
  },
  stage: {
    icon: Sprout,
    iconBg: 'bg-[#DCFCE7] text-[#15803D]',
    accentBorder: 'border-l-[#15803D]',
  },
  harvest: {
    icon: Wheat,
    iconBg: 'bg-amber-100 text-amber-700',
    accentBorder: 'border-l-amber-500',
  },
  pest: {
    icon: Bug,
    iconBg: 'bg-red-100 text-red-700',
    accentBorder: 'border-l-red-500',
  },
  diagnosis: {
    icon: Stethoscope,
    iconBg: 'bg-rose-100 text-rose-700',
    accentBorder: 'border-l-rose-500',
  },
};

const PRIORITY_BORDER: Record<AlertPriority, string> = {
  high: 'border-l-red-500',
  medium: 'border-l-amber-500',
  low: 'border-l-[#15803D]',
};

export function AlertCard({
  alert,
  onMarkRead,
}: {
  alert: WeatherAlert;
  onMarkRead: () => void;
}) {
  const meta = ALERT_META[alert.type] ?? ALERT_META.rain;
  const Icon = meta.icon;

  const priorityVariant =
    alert.priority === 'high'
      ? 'danger'
      : alert.priority === 'medium'
        ? 'amber'
        : 'default';

  const priorityLabel =
    alert.priority === 'high'
      ? 'High Priority'
      : alert.priority === 'medium'
        ? 'Medium Priority'
        : 'Low Priority';

  return (
    <Card
      className={cn(
        'border-l-4 p-4 sm:p-5 transition-all',
        PRIORITY_BORDER[alert.priority] ?? meta.accentBorder,
        alert.read ? 'bg-white/80 opacity-85' : 'bg-white shadow-sm'
      )}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
            meta.iconBg
          )}
        >
          <Icon className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={priorityVariant}>{priorityLabel}</Badge>
                <Badge variant="neutral" className="text-[11px]">
                  {alert.category}
                </Badge>
                {alert.dueBadge ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F9F3] px-2.5 py-0.5 text-[11px] font-bold text-[#355241]">
                    <CalendarClock className="h-3 w-3 text-[#15803D]" />
                    {alert.dueBadge}
                  </span>
                ) : null}
                <span className="text-xs font-semibold text-[#15803D]">
                  {alert.affectedCrop}
                </span>
                {!alert.read ? (
                  <span className="inline-block h-2 w-2 rounded-full bg-amber-500" />
                ) : null}
              </div>
              <h4 className="mt-1.5 text-base font-bold text-[#14281D]">{alert.title}</h4>
              <p className="text-xs font-medium text-[#5E7467]">{alert.expectedDateTime}</p>
            </div>

            <div className="flex items-center gap-2">
              {alert.cropId ? (
                <Link
                  href={`/my-crops/${alert.cropId}`}
                  className="text-xs font-bold text-[#15803D] hover:underline"
                >
                  Open field →
                </Link>
              ) : null}
              {!alert.read ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onMarkRead}
                  className="h-8 rounded-lg px-2.5 text-xs"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Mark read</span>
                </Button>
              ) : (
                <span className="text-[11px] font-semibold text-[#6C8275]">Read</span>
              )}
            </div>
          </div>

          <p className="text-xs sm:text-sm leading-relaxed text-[#42594B]">
            {alert.explanation}
          </p>

          <div className="rounded-xl border border-[#DCFCE7] bg-[#F4FAF2] px-3.5 py-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
              Suggested Action
            </p>
            <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#14532D]">
              {alert.suggestedAction}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
