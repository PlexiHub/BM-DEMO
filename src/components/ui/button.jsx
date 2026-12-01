import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '@/src/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-[var(--theme-radius)] text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-primary)]/40 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--theme-primary)] text-white hover:bg-[var(--theme-primary-dark)]',
        navy: 'bg-[#132B47] text-white hover:bg-[#0D1F35]',
        destructive: 'bg-[#DC2626] text-white hover:bg-[#B91C1C]',
        outline:
          'border border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-text)] hover:bg-[var(--theme-tint)] hover:border-[var(--theme-primary)]/50',
        secondary:
          'bg-[var(--theme-tint)] text-[var(--theme-text)] hover:bg-[var(--theme-tint-strong)]',
        ghost:
          'text-[var(--theme-text-muted)] hover:bg-[var(--theme-tint)] hover:text-[var(--theme-text)]',
        link: 'text-[var(--theme-primary)] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8.5 px-3 text-xs',
        lg: 'h-11 px-5 text-sm',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
