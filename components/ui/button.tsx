import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 cursor-pointer select-none',
  {
    variants: {
      variant: {
        default:
          'bg-[#15803D] text-white shadow-sm hover:bg-[#14532D] active:bg-[#14532D]',
        secondary:
          'bg-[#DCFCE7] text-[#14532D] hover:bg-[#BBF7D0]',
        amber:
          'bg-[#D97706] text-white shadow-sm hover:bg-[#B45309]',
        outline:
          'border border-[#D5E2D2] bg-white text-[#14281D] hover:bg-[#F3F8F1] hover:border-[#A7D7B5]',
        ghost:
          'text-[#355241] hover:bg-[#EFF4EC] hover:text-[#14532D]',
        destructive:
          'bg-red-600 text-white shadow-sm hover:bg-red-700',
      },
      size: {
        default: 'h-11 px-4 py-2.5',
        sm: 'h-9 rounded-lg px-3 text-xs',
        lg: 'h-12 rounded-2xl px-6 text-base',
        icon: 'h-10 w-10 rounded-xl',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
