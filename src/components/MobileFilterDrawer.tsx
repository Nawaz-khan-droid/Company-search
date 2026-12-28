import { useEffect, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import type {
  FilterFacets,
  SearchFilters,
  SortDirection,
  SortField,
  SortState,
} from '../types/company';
import { EMPTY_FILTERS } from '../utils/searchEngine';
import { formatIndianCapital } from '../utils/formatters';

interface MobileFilterDrawerProps {
  filters: SearchFilters;
  sort: SortState;
  states: string[];
  statuses: string[];
  facets: FilterFacets;
  activeControlCount: number;
  onApply: (nextFilters: SearchFilters, nextSort: SortState) => void;
}

const CRORE = 10_000_000;

const SORT_CHOICES: Array<{ value: string; label: string; sort: SortState }> = [
  { value: '', label: 'Best match (default)', sort: null },
  { value: 'name:asc', label: 'Company name: A to Z', sort: { field: 'name', direction: 'asc' } },
  { value: 'name:desc', label: 'Company name: Z to A', sort: { field: 'name', direction: 'desc' } },
  { value: 'status:asc', label: 'Status: A to Z', sort: { field: 'status', direction: 'asc' } },
  { value: 'state:asc', label: 'State: A to Z', sort: { field: 'state', direction: 'asc' } },
  { value: 'incorporated:desc', label: 'Incorporated: Newest first', sort: { field: 'incorporated', direction: 'desc' } },
  { value: 'incorporated:asc', label: 'Incorporated: Oldest first', sort: { field: 'incorporated', direction: 'asc' } },
  { value: 'capital:desc', label: 'Capital: Largest first', sort: { field: 'capital', direction: 'desc' } },
  { value: 'capital:asc', label: 'Capital: Smallest first', sort: { field: 'capital', direction: 'asc' } },
];

function serializeSort(sort: SortState): string {
  return sort ? `${sort.field}:${sort.direction}` : '';
}

function parseSort(value: string): SortState {
  if (!value) return null;
  const [field, direction] = value.split(':') as [SortField, SortDirection];
  return { field, direction };
}

function inrToCrInput(value: number | null): string {
  if (value === null) return '';
  return Number((value / CRORE).toFixed(4)).toString();
}

function parseCrInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return Number.NaN;
  return Math.round(num * CRORE);
}

export function MobileFilterDrawer({
  filters,
  sort,
  states,
  statuses,
  facets,
  activeControlCount,
  onApply,
}: MobileFilterDrawerProps) {
  const [open, setOpen] = useState(false);
  const [draftStatuses, setDraftStatuses] = useState<string[]>(filters.statuses);
  const [draftStates, setDraftStates] = useState<string[]>(filters.states);
  const [draftSort, setDraftSort] = useState<string>(serializeSort(sort));
  const [draftMinCr, setDraftMinCr] = useState('');
  const [draftMaxCr, setDraftMaxCr] = useState('');
  const [rangeError, setRangeError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraftStatuses(filters.statuses);
    setDraftStates(filters.states);
    setDraftSort(serializeSort(sort));
    setDraftMinCr(inrToCrInput(filters.minCapitalInr));
    setDraftMaxCr(inrToCrInput(filters.maxCapitalInr));
    setRangeError(null);
  }, [open, filters, sort]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open]);

  const toggleItem = (
    list: string[],
    all: string[],
    item: string,
    setter: (next: string[]) => void
  ) => {
    if (list.length === 0) {
      setter(all.filter((v) => v !== item));
      return;
    }
    if (list.includes(item)) {
      setter(list.filter((v) => v !== item));
    } else {
      const next = [...list, item];
      setter(next.length >= all.length ? [] : next);
    }
  };

  const handleApply = () => {
    const minVal = parseCrInput(draftMinCr);
    const maxVal = parseCrInput(draftMaxCr);
    if (Number.isNaN(minVal) || Number.isNaN(maxVal)) {
      setRangeError('Enter a valid non-negative amount in ₹ Cr.');
      return;
    }
    if (minVal !== null && maxVal !== null && minVal > maxVal) {
      setRangeError('Minimum cannot be greater than maximum.');
      return;
    }
    onApply(
      {
        statuses: draftStatuses,
        states: draftStates,
        minCapitalInr: minVal,
        maxCapitalInr: maxVal,
      },
      parseSort(draftSort)
    );
    setOpen(false);
  };

  const handleClear = () => {
    onApply(EMPTY_FILTERS, null);
    setOpen(false);
  };

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
          activeControlCount > 0
            ? 'border-accent-soft-border bg-accent-soft text-accent-text'
            : 'border-line-strong bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink'
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Filter &amp; Sort</span>
        {activeControlCount > 0 && (
          <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-ink tabular-nums">
            {activeControlCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter and sort companies"
            className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-line bg-surface text-ink shadow-xl sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
              <h2 className="text-base font-semibold text-ink">
                Filter &amp; Sort
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close filter and sort"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
              <div>
                <label
                  htmlFor="mobile-sort"
                  className="mb-1.5 block text-xs font-semibold text-ink-subtle"
                >
                  Sort by
                </label>
                <select
                  id="mobile-sort"
                  value={draftSort}
                  onChange={(event) => setDraftSort(event.target.value)}
                  className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
                >
                  {SORT_CHOICES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-xs font-semibold text-ink-subtle">Status</p>
                  {draftStatuses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setDraftStatuses([])}
                      className="text-xs font-medium text-accent-text hover:underline"
                    >
                      Select all
                    </button>
                  )}
                </div>
                <div className="space-y-1">
                  {statuses.map((status) => (
                    <label
                      key={status}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-ink-secondary hover:bg-surface-muted"
                    >
                      <input
                        type="checkbox"
                        checked={
                          draftStatuses.length === 0 ||
                          draftStatuses.includes(status)
                        }
                        onChange={() =>
                          toggleItem(
                            draftStatuses,
                            statuses,
                            status,
                            setDraftStatuses
                          )
                        }
                        className="h-4 w-4 rounded accent-accent"
                      />
                      <span className="min-w-0 flex-1">{status}</span>
                      <span className="text-xs text-ink-subtle tabular-nums">
                        {facets.statuses[status] ?? 0}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-xs font-semibold text-ink-subtle">State</p>
                  {draftStates.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setDraftStates([])}
                      className="text-xs font-medium text-accent-text hover:underline"
                    >
                      Select all
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-1 min-[400px]:grid-cols-2">
                  {states.map((stateName) => (
                    <label
                      key={stateName}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink-secondary hover:bg-surface-muted"
                    >
                      <input
                        type="checkbox"
                        checked={
                          draftStates.length === 0 ||
                          draftStates.includes(stateName)
                        }
                        onChange={() =>
                          toggleItem(
                            draftStates,
                            states,
                            stateName,
                            setDraftStates
                          )
                        }
                        className="h-4 w-4 shrink-0 rounded accent-accent"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {stateName}
                      </span>
                      <span className="shrink-0 text-xs text-ink-subtle tabular-nums">
                        {facets.states[stateName] ?? 0}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1 text-xs font-semibold text-ink-subtle">
                  Paid-up Capital (₹ Cr)
                </p>
                {facets.maxCapitalInr > 0 && (
                  <p className="mb-2 text-xs text-ink-subtle tabular-nums">
                    Range: {formatIndianCapital(facets.minCapitalInr)} –{' '}
                    {formatIndianCapital(facets.maxCapitalInr)}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="mobile-cap-from"
                      className="mb-1 block text-xs text-ink-muted"
                    >
                      From
                    </label>
                    <input
                      id="mobile-cap-from"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={draftMinCr}
                      onChange={(event) => {
                        setDraftMinCr(event.target.value);
                        setRangeError(null);
                      }}
                      placeholder="0.02"
                      className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle tabular-nums focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="mobile-cap-to"
                      className="mb-1 block text-xs text-ink-muted"
                    >
                      To
                    </label>
                    <input
                      id="mobile-cap-to"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={draftMaxCr}
                      onChange={(event) => {
                        setDraftMaxCr(event.target.value);
                        setRangeError(null);
                      }}
                      placeholder="4.99"
                      className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle tabular-nums focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
                    />
                  </div>
                </div>
                {rangeError && (
                  <p role="alert" className="mt-1.5 text-xs text-danger-text">
                    {rangeError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-line bg-surface px-4 py-3">
              <button
                type="button"
                onClick={handleClear}
                className="text-sm font-medium text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Clear all
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-sm font-medium text-ink-secondary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
