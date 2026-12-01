import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../ui/button.jsx';

/**
 * Common PageHeader rendered at the top of every page.
 * Features a solid bright red Back button, page title, optional subtitle, and action slot.
 */
export default function PageHeader({
  title,
  subtitle,
  backTo = '/',
  actions = null,
}) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate(backTo);
    }
  };

  return (
    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-2.5 border-b border-[var(--theme-border)] pb-4">
      <Button
        type="button"
        variant="destructive"
        size="sm"
        onClick={handleBack}
        aria-label="Go back"
        className="order-1 h-9 w-9 p-0 sm:w-auto sm:px-3 shrink-0"
      >
        <ArrowLeft className="h-4 w-4 stroke-[2.25]" />
        <span className="hidden sm:inline">Back</span>
      </Button>

      {actions && (
        <div className="order-2 ml-auto sm:order-3 sm:ml-0 flex items-center justify-end gap-2 flex-wrap shrink-0 max-w-[calc(100%-3rem)] sm:max-w-none">
          {actions}
        </div>
      )}

      <div className="order-3 w-full sm:order-2 sm:w-auto sm:flex-1 min-w-0">
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--theme-text)] truncate">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs sm:text-sm text-[var(--theme-text-muted)]">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
