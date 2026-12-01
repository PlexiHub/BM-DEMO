import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  RotateCcw,
  Search,
  Table2,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils.js';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import { ThemedSelect } from '../ui/select.jsx';

export function CollectionToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [],
  sortValue,
  onSortChange,
  sortOptions = [],
  hasActiveFilters = false,
  onReset,
  viewMode,
  onViewModeChange,
}) {
  return (
    <div className="theme-card p-3.5 sm:p-4 space-y-3">
      {/* Row 1: Search + View Switch + Reset */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
        <div className="relative flex-1 min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--theme-primary)]" />
          <Input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="pl-9 pr-10"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-md bg-[#DC2626] text-white hover:bg-[#B91C1C] cursor-pointer"
            >
              <X className="h-3.5 w-3.5 stroke-[2.5]" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          {hasActiveFilters && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={onReset}
              className="h-10 px-3"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </Button>
          )}

          <div
            role="group"
            aria-label="Layout view switcher"
            className="inline-flex h-10 items-center rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-tint)] p-1"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('card')}
              aria-pressed={viewMode === 'card'}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                viewMode === 'card'
                  ? 'bg-[var(--theme-primary)] text-white'
                  : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text)]'
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              aria-pressed={viewMode === 'table'}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                viewMode === 'table'
                  ? 'bg-[var(--theme-primary)] text-white'
                  : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text)]'
              )}
            >
              <Table2 className="h-3.5 w-3.5" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Symmetrical Dropdowns — strictly 2 per row on mobile */}
      {(filters.length > 0 || sortOptions.length > 0) && (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
          {filters.map((f) => (
            <div key={f.id} className="min-w-0">
              <ThemedSelect
                value={f.value}
                onValueChange={f.onChange}
                options={f.options}
                placeholder={f.placeholder}
                ariaLabel={f.ariaLabel || f.placeholder}
              />
            </div>
          ))}
          {sortOptions.length > 0 && (
            <div className="min-w-0">
              <ThemedSelect
                value={sortValue}
                onValueChange={onSortChange}
                options={sortOptions}
                placeholder="Sort by"
                ariaLabel="Sort order"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const LIMIT_OPTIONS = [
  { value: '6', label: '6 / page' },
  { value: '9', label: '9 / page' },
  { value: '12', label: '12 / page' },
  { value: '20', label: '20 / page' },
];

export function DataPagination({
  page,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) {
  if (totalItems === 0) return null;

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="theme-card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-4 py-3">
      <div className="flex items-center justify-between sm:justify-start gap-3">
        <p className="text-xs font-medium text-[var(--theme-text-muted)] tabular-nums">
          Showing <span className="font-semibold text-[var(--theme-text)]">{startIndex}–{endIndex}</span> of{' '}
          <span className="font-semibold text-[var(--theme-text)]">{totalItems}</span>
        </p>
        <div className="w-28 shrink-0">
          <ThemedSelect
            value={String(pageSize)}
            onValueChange={(val) => onPageSizeChange(Number(val))}
            options={LIMIT_OPTIONS}
            ariaLabel="Items per page"
            className="h-8.5 text-xs"
          />
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Prev</span>
        </Button>

        <div className="flex items-center gap-1">
          {pageNumbers.map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => onPageChange(num)}
              aria-current={num === page ? 'page' : undefined}
              className={cn(
                'h-8.5 min-w-[32px] rounded-[var(--theme-radius)] px-2 text-xs font-semibold tabular-nums transition-colors cursor-pointer',
                num === page
                  ? 'bg-[var(--theme-primary)] text-white'
                  : 'border border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-text)] hover:bg-[var(--theme-tint)]'
              )}
            >
              {num}
            </button>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
