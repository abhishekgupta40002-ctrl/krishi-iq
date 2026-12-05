import { Sprout } from 'lucide-react';
import { cn } from '@/lib/utils';

export function KrishiLogo({
  size = 'md',
  showText = true,
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}) {
  const iconBox =
    size === 'lg'
      ? 'h-12 w-12 rounded-2xl'
      : size === 'sm'
        ? 'h-8 w-8 rounded-xl'
        : 'h-10 w-10 rounded-xl';

  const iconSize = size === 'lg' ? 'h-6 w-6' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <div
        className={cn(
          'relative flex items-center justify-center bg-gradient-to-br from-[#15803D] to-[#14532D] text-white shadow-sm',
          iconBox
        )}
      >
        <Sprout className={iconSize} strokeWidth={2.3} />
        <span
          aria-hidden
          className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-400"
        />
      </div>
      {showText ? (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              'font-extrabold tracking-tight text-[#14532D]',
              size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg'
            )}
          >
            Krishi<span className="text-[#15803D]">IQ</span>
          </span>
          {size === 'lg' ? (
            <span className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#52665A]">
              Bihar Smart Farming
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
