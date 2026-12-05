'use client';

import { CheckCircle2, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { CropRecommendation } from '@/types/krishi';

export function RecommendationCard({
  recommendation,
  onToggleComplete,
  completedLabel = 'Completed',
  markLabel = 'Mark as completed',
}: {
  recommendation: CropRecommendation;
  onToggleComplete: () => void;
  completedLabel?: string;
  markLabel?: string;
}) {
  const priorityBadge =
    recommendation.priority === 'high'
      ? 'danger'
      : recommendation.priority === 'medium'
        ? 'amber'
        : 'default';

  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-all sm:flex-row sm:items-center',
        recommendation.completed
          ? 'border-[#DCE6DA] bg-[#F6FAF4] opacity-80'
          : 'border-[#DCEAD8] bg-white shadow-2xs'
      )}
    >
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={priorityBadge} className="capitalize">
            {recommendation.priority} priority
          </Badge>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#52665A]">
            <Clock className="h-3.5 w-3.5 text-[#15803D]" />
            {recommendation.timing}
          </span>
        </div>
        <h4
          className={cn(
            'text-sm font-bold text-[#14281D]',
            recommendation.completed && 'line-through text-[#5E7467]'
          )}
        >
          {recommendation.title}
        </h4>
        <p className="text-xs leading-relaxed text-[#52665A]">{recommendation.reason}</p>
      </div>

      <Button
        type="button"
        size="sm"
        variant={recommendation.completed ? 'secondary' : 'default'}
        onClick={onToggleComplete}
        className="shrink-0 rounded-xl"
      >
        <CheckCircle2 className="h-4 w-4" />
        <span>{recommendation.completed ? completedLabel : markLabel}</span>
      </Button>
    </div>
  );
}
