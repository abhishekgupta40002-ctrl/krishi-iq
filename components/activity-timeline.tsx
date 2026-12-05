import {
  Bug,
  CheckCircle2,
  Droplets,
  Eye,
  FlaskConical,
  Sprout,
} from 'lucide-react';
import { formatReadableDate } from '@/lib/utils';
import type { CropActivity } from '@/types/krishi';

const ICON_MAP: Record<
  CropActivity['type'],
  { icon: typeof Droplets; color: string }
> = {
  irrigation: { icon: Droplets, color: 'bg-sky-100 text-sky-700' },
  fertilizer: { icon: FlaskConical, color: 'bg-emerald-100 text-emerald-800' },
  diagnosis: { icon: Bug, color: 'bg-amber-100 text-amber-800' },
  task: { icon: CheckCircle2, color: 'bg-[#DCFCE7] text-[#15803D]' },
  observation: { icon: Eye, color: 'bg-purple-100 text-purple-800' },
  pesticide: { icon: Sprout, color: 'bg-rose-100 text-rose-800' },
};

export function ActivityTimeline({ activities }: { activities: CropActivity[] }) {
  if (!activities.length) {
    return (
      <p className="rounded-2xl border border-dashed border-[#D4E0D2] bg-[#FAFDF9] p-5 text-center text-sm text-[#52665A]">
        No activity records logged yet. Use &ldquo;Log Activity&rdquo; to track irrigations, fertilizers, or observations.
      </p>
    );
  }

  return (
    <div className="relative space-y-4 pl-6 before:absolute before:bottom-3 before:left-3 before:top-3 before:w-0.5 before:bg-[#DCE9D8]">
      {activities.map((act) => {
        const meta = ICON_MAP[act.type] ?? ICON_MAP.task;
        const Icon = meta.icon;
        return (
          <div key={act.id} className="relative">
            <span
              className={`absolute -left-6 top-1 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white ${meta.color}`}
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div className="rounded-2xl border border-[#E5ECE2] bg-white p-3.5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#14281D]">{act.title}</h4>
                <span className="text-[11px] font-semibold text-[#5E7467]">
                  {formatReadableDate(act.date)} · {act.time}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#52665A]">
                {act.description}
              </p>
              {act.notes ? (
                <p className="mt-1.5 rounded-lg bg-[#F6FAF4] px-2.5 py-1.5 text-xs text-[#355241]">
                  Note: {act.notes}
                </p>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
