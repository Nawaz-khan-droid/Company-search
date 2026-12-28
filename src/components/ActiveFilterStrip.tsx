import { X } from 'lucide-react';
import type { SearchFilters, SortState } from '../types/company';
import { formatIndianCapital } from '../utils/formatters';

interface ActiveFilterStripProps {
  filters: SearchFilters;
  sort: SortState;
  onRemoveStatus: (status: string) => void;
  onRemoveState: (state: string) => void;
  onClearCapital: () => void;
  onClearSort: () => void;
  onClearAll: () => void;
}

const SORT_LABELS: Record<NonNullable<SortState>['field'], { asc: string; desc: string }> = {
  name: { asc: 'Name ↑', desc: 'Name ↓' },
  status: { asc: 'Status ↑', desc: 'Status ↓' },
  state: { asc: 'State ↑', desc: 'State ↓' },
  incorporated: { asc: 'Incorporated ↑', desc: 'Incorporated ↓' },
  capital: { asc: 'Capital ↑', desc: 'Capital ↓' },
};

export function ActiveFilterStrip({
  filters,
  sort,
  onRemoveStatus,
  onRemoveState,
  onClearCapital,
  onClearSort,
  onClearAll,
}: ActiveFilterStripProps) {
  const hasCapital =
    filters.minCapitalInr !== null || filters.maxCapitalInr !== null;
  const hasAny =
    filters.statuses.length > 0 ||
    filters.states.length > 0 ||
    hasCapital ||
    sort !== null;

  if (!hasAny) return null;

  const capitalLabel = (() => {
    if (filters.minCapitalInr !== null && filters.maxCapitalInr !== null) {
      return `${formatIndianCapital(filters.minCapitalInr)} – ${formatIndianCapital(filters.maxCapitalInr)}`;
    }
    if (filters.minCapitalInr !== null) {
      return `≥ ${formatIndianCapital(filters.minCapitalInr)}`;
    }
    return `≤ ${formatIndianCapital(filters.maxCapitalInr ?? 0)}`;
  })();

  return (
    <div
      aria-label="Active filters and sort"
      className="flex flex-wrap items-center gap-2"
    >
      {filters.statuses.map((status) => (
        <button
          key={`status-${status}`}
          type="button"
          onClick={() => onRemoveStatus(status)}
          className="inline-flex items-center gap-1.5 rounded-full border border-accent-soft-border bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-text transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span>Status: {status}</span>
          <X className="h-3 w-3 shrink-0" aria-hidden="true" />
        </button>
      ))}

      {filters.states.map((state) => (
        <button
          key={`state-${state}`}
          type="button"
          onClick={() => onRemoveState(state)}
          className="inline-flex items-center gap-1.5 rounded-full border border-accent-soft-border bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-text transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span>State: {state}</span>
          <X className="h-3 w-3 shrink-0" aria-hidden="true" />
        </button>
      ))}

      {hasCapital && (
        <button
          type="button"
          onClick={onClearCapital}
          className="inline-flex items-center gap-1.5 rounded-full border border-accent-soft-border bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-text transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span className="tabular-nums">Capital: {capitalLabel}</span>
          <X className="h-3 w-3 shrink-0" aria-hidden="true" />
        </button>
      )}

      {sort && (
        <button
          type="button"
          onClick={onClearSort}
          className="inline-flex items-center gap-1.5 rounded-full border border-accent-soft-border bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-text transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span>Sorted by: {SORT_LABELS[sort.field][sort.direction]}</span>
          <X className="h-3 w-3 shrink-0" aria-hidden="true" />
        </button>
      )}

      <button
        type="button"
        onClick={onClearAll}
        className="px-1.5 py-1 text-xs font-medium text-ink-muted underline-offset-2 transition-colors hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Clear all
      </button>
    </div>
  );
}
