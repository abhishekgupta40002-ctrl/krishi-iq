import type { LucideIcon } from 'lucide-react';
import { Sprout } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon = Sprout,
  title,
  description,
  action,
  secondaryAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#C7D9C4] bg-white/85 px-6 py-12 text-center',
        className
      )}
    >
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#15803D]">
        <Icon className="h-8 w-8" />
      </div>
      <h3 className="text-lg font-bold text-[#14281D]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#52665A]">{description}</p>
      {action || secondaryAction ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}
