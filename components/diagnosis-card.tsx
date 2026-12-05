'use client';

import { Calendar, CheckCircle2, ChevronRight, Trash2 } from 'lucide-react';
import { SafeImage } from '@/components/safe-image';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatReadableDate } from '@/lib/utils';
import type { DiagnosisReport } from '@/types/krishi';

export function DiagnosisCard({
  report,
  onSelect,
  onDelete,
}: {
  report: DiagnosisReport;
  onSelect?: () => void;
  onDelete?: () => void;
}) {
  const severityVariant =
    report.severity === 'High'
      ? 'danger'
      : report.severity === 'Moderate'
        ? 'amber'
        : 'default';

  return (
    <Card
      onClick={onSelect}
      className={
        onSelect
          ? 'krishi-card-hover cursor-pointer overflow-hidden p-3.5 sm:p-4'
          : 'overflow-hidden p-3.5 sm:p-4'
      }
    >
      <div className="flex items-center gap-3.5">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#EEF4EC]">
          <SafeImage
            src={report.imageUrl}
            alt={report.suspectedDisease}
            fill
            className="object-cover"
          />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={severityVariant}>{report.severity} Risk</Badge>
            <span className="text-[11px] font-semibold text-[#52665A]">
              {report.confidencePercent}% confidence
            </span>
          </div>
          <h4 className="truncate text-sm font-bold text-[#14281D]">
            {report.suspectedDisease}
          </h4>
          <p className="truncate text-xs font-medium text-[#3F5749]">
            {report.cropName}
            {report.fieldName ? ` · ${report.fieldName}` : ''}
          </p>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5E7467]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatReadableDate(report.createdAt)}
            </span>
            {report.savedToCrop ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[#15803D]">
                <CheckCircle2 className="h-3 w-3" />
                Saved to Crop
              </span>
            ) : null}
            {report.tokenUsage?.totalTokens ? (
              <span className="text-[10px] font-medium text-[#6D8275]">
                {report.tokenUsage.totalTokens} tokens
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {onDelete ? (
            <button
              type="button"
              aria-label={`Delete diagnosis ${report.suspectedDisease}`}
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-[#6D8275] transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null}
          {onSelect ? <ChevronRight className="h-5 w-5 text-[#6D8275]" /> : null}
        </div>
      </div>
    </Card>
  );
}
