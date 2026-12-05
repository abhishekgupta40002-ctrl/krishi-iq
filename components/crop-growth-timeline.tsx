'use client';

import { useState } from 'react';
import { Check, CircleDot, Clock } from 'lucide-react';
import { cn, formatReadableDate } from '@/lib/utils';
import type { CropStageProgress } from '@/types/krishi';

export function CropGrowthTimeline({
  stages,
  language = 'en',
}: {
  stages: CropStageProgress[];
  language?: 'en' | 'hi';
}) {
  const defaultIdx = Math.max(
    0,
    stages.findIndex((s) => s.status === 'current')
  );
  const [selectedIdx, setSelectedIdx] = useState(defaultIdx);
  const selected = stages[selectedIdx] ?? stages[0];

  return (
    <div className="space-y-4">
      <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
        {stages.map((stage, idx) => {
          const isSelected = idx === selectedIdx;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={cn(
                'group relative flex min-w-[132px] flex-col items-start rounded-2xl border p-3 text-left transition-all cursor-pointer',
                isSelected
                  ? 'border-[#15803D] bg-[#F0FDF4] shadow-sm ring-1 ring-[#15803D]'
                  : stage.status === 'completed'
                    ? 'border-[#BBF7D0] bg-white hover:bg-[#F7FCF8]'
                    : 'border-[#E2EAE0] bg-[#FAFDF9] hover:border-[#C5D8C2]'
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={cn(
                    'flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold',
                    stage.status === 'completed'
                      ? 'bg-[#15803D] text-white'
                      : stage.status === 'current'
                        ? 'bg-amber-500 text-white'
                        : 'bg-[#E5EFE3] text-[#52665A]'
                  )}
                >
                  {stage.status === 'completed' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : stage.status === 'current' ? (
                    <CircleDot className="h-3.5 w-3.5" />
                  ) : (
                    <Clock className="h-3 w-3" />
                  )}
                </span>
                <span className="text-[11px] font-bold text-[#52665A]">
                  {stage.progressPercent}%
                </span>
              </div>

              <p className="mt-2.5 text-xs font-bold text-[#14281D]">
                {language === 'hi' ? stage.nameHi : stage.name}
              </p>
              <p className="mt-0.5 text-[11px] text-[#5E7467]">
                {formatReadableDate(stage.estimatedDate)}
              </p>

              <span
                className={cn(
                  'mt-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                  stage.status === 'completed'
                    ? 'bg-[#DCFCE7] text-[#14532D]'
                    : stage.status === 'current'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-[#EFF4EC] text-[#607568]'
                )}
              >
                {stage.status}
              </span>
            </button>
          );
        })}
      </div>

      {selected ? (
        <div className="rounded-2xl border border-[#DCEAD8] bg-[#F7FBF5] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                Stage Detail · {formatReadableDate(selected.estimatedDate)}
              </p>
              <h4 className="text-sm font-extrabold text-[#14281D]">
                {language === 'hi' ? selected.nameHi : selected.name}
              </h4>
            </div>
            <span className="rounded-full bg-white border border-[#DCE6DA] px-3 py-1 text-xs font-bold text-[#14532D]">
              Stage Completion: {selected.progressPercent}%
            </span>
          </div>
          <p className="mt-2 text-xs sm:text-sm text-[#3F5749]">{selected.description}</p>
          <p className="mt-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-[#14532D] border border-[#E3EFE0]">
            <span className="font-bold text-amber-700">Field Tip: </span>
            {selected.tip}
          </p>
        </div>
      ) : null}
    </div>
  );
}
