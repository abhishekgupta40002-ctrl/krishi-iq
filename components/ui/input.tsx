import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      ref={ref}
      className={cn(
        'flex h-11 w-full rounded-xl border border-[#D4E0D2] bg-white px-3.5 py-2 text-sm text-[#14281D] placeholder:text-[#7E9285] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:border-[#15803D] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-[96px] w-full rounded-xl border border-[#D4E0D2] bg-white px-3.5 py-2.5 text-sm text-[#14281D] placeholder:text-[#7E9285] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:border-[#15803D] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
});
Textarea.displayName = 'Textarea';
