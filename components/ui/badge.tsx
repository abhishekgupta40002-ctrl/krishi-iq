import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[#DCFCE7] text-[#14532D] border border-[#BBF7D0]',
        solid: 'bg-[#15803D] text-white',
        amber: 'bg-amber-100 text-amber-900 border border-amber-200',
        danger: 'bg-red-100 text-red-800 border border-red-200',
        neutral: 'bg-[#EFF4EC] text-[#3E5346] border border-[#DCE6DA]',
        sky: 'bg-sky-100 text-sky-900 border border-sky-200',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
