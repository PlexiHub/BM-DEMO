import * as React from 'react';
import { cn, getInitials } from '@/src/lib/utils';

export function Avatar({ src, name, size = 'md', className }) {
  const [imgError, setImgError] = React.useState(false);

  const sizes = {
    xs: 'h-7 w-7 text-[11px]',
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-xs',
    lg: 'h-12 w-12 text-sm',
    xl: 'h-14 w-14 text-base',
  };

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={cn(
          'rounded-full object-cover shrink-0 border border-[var(--theme-border)] bg-[var(--theme-tint)]',
          sizes[size],
          className
        )}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={cn(
        'rounded-full shrink-0 flex items-center justify-center font-semibold bg-[var(--theme-tint-strong)] text-[var(--theme-primary)] border border-[var(--theme-border)]',
        sizes[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}

export function StatusText({ status, className }) {
  const map = {
    Scheduled: { label: 'Scheduled', color: 'text-[var(--theme-primary)]' },
    Confirmed: { label: 'Confirmed', color: 'text-[var(--theme-primary)]' },
    Completed: { label: 'Completed', color: 'text-[#156A40]' },
    Rescheduled: { label: 'Rescheduled', color: 'text-[#B45309]' },
    Cancelled: { label: 'Cancelled', color: 'text-[#DC2626]' },
    Active: { label: 'Active', color: 'text-[#156A40]' },
    Assessment: { label: 'In Assessment', color: 'text-[var(--theme-primary)]' },
    'On Hold': { label: 'On Hold', color: 'text-[#B45309]' },
    Discharged: { label: 'Discharged', color: 'text-[var(--theme-text-muted)]' },
    Available: { label: 'Available', color: 'text-[#156A40]' },
    'In Session': { label: 'In Session', color: 'text-[var(--theme-primary)]' },
    'On Break': { label: 'On Break', color: 'text-[#B45309]' },
    'Off Duty': { label: 'Off Today', color: 'text-[var(--theme-text-muted)]' },
    'On Leave': { label: 'On Leave', color: 'text-[#DC2626]' },
    Inactive: { label: 'Inactive', color: 'text-[#DC2626]' },
  };
  const info = map[status] || { label: status, color: 'text-[var(--theme-text)]' };

  return (
    <span className={cn('text-xs font-semibold whitespace-nowrap', info.color, className)}>
      {info.label}
    </span>
  );
}
