import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Search } from 'lucide-react';
import type {
  FilterFacets,
  SearchFilters,
  SortDirection,
  SortField,
  SortState,
} from '../types/company';
import { formatIndianCapital } from '../utils/formatters';

interface SortOption {
  direction: SortDirection;
  label: string;
}

const SORT_OPTIONS: Record<SortField, [SortOption, SortOption]> = {
  name: [
    { direction: 'asc', label: 'A to Z' },
    { direction: 'desc', label: 'Z to A' },
  ],
  status: [
    { direction: 'asc', label: 'A to Z' },
    { direction: 'desc', label: 'Z to A' },
  ],
  state: [
    { direction: 'asc', label: 'A to Z' },
    { direction: 'desc', label: 'Z to A' },
  ],
  incorporated: [
    { direction: 'desc', label: 'Newest first' },
    { direction: 'asc', label: 'Oldest first' },
  ],
  capital: [
    { direction: 'desc', label: 'Largest first' },
    { direction: 'asc', label: 'Smallest first' },
  ],
};

const CRORE = 10_000_000;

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

interface ColumnHeaderMenuProps {
  field: SortField;
  label: string;
  align?: 'left' | 'right';
  popoverAlign?: 'left' | 'right';
  sort: SortState;
  filters: SearchFilters;
  allOptions?: string[];
  optionCounts?: Record<string, number>;
  showOptionSearch?: boolean;
  facets?: FilterFacets;
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onApplySort: (nextSort: SortState) => void;
  onApplyFilters: (nextFilters: SearchFilters) => void;
}

export function ColumnHeaderMenu({
  field,
  label,
  align = 'left',
  popoverAlign = 'left',
  sort,
  filters,
  allOptions,
  optionCounts,
  showOptionSearch = false,
  facets,
  isOpen,
  onToggleOpen,
  onClose,
  onApplySort,
  onApplyFilters,
}: ColumnHeaderMenuProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const isSortedOnColumn = sort?.field === field;
  const isChecklistField = field === 'status' || field === 'state';
  const isCapitalField = field === 'capital';

  const hasColumnFilter =
    (field === 'status' && filters.statuses.length > 0) ||
    (field === 'state' && filters.states.length > 0) ||
    (field === 'capital' &&
      (filters.minCapitalInr !== null || filters.maxCapitalInr !== null));

  const isActive = isSortedOnColumn || hasColumnFilter;

  const [draftSort, setDraftSort] = useState<SortDirection | null>(
    isSortedOnColumn ? sort.direction : null
  );
  const [draftSelected, setDraftSelected] = useState<string[]>([]);
  const [optionQuery, setOptionQuery] = useState('');
  const [draftMinCr, setDraftMinCr] = useState('');
  const [draftMaxCr, setDraftMaxCr] = useState('');
  const [rangeError, setRangeError] = useState<string | null>(null);

  // Sync draft state from committed props every time the popover opens.
  useEffect(() => {
    if (!isOpen) return;
    setDraftSort(sort?.field === field ? sort.direction : null);
    if (field === 'status') {
      setDraftSelected(filters.statuses);
    } else if (field === 'state') {
      setDraftSelected(filters.states);
    }
    setOptionQuery('');
    setDraftMinCr(inrToCrInput(filters.minCapitalInr));
    setDraftMaxCr(inrToCrInput(filters.maxCapitalInr));
    setRangeError(null);
  }, [isOpen, field, sort, filters]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const visibleOptions = useMemo(() => {
    if (!allOptions) return [];
    const q = optionQuery.trim().toLowerCase();
    if (!q) return allOptions;
    return allOptions.filter((opt) => opt.toLowerCase().includes(q));
  }, [allOptions, optionQuery]);

  // Empty array means "all included" in committed state; mirror that in the UI.
  const allOptionsList = allOptions ?? [];
  const effectivelyAllChecked = draftSelected.length === 0;

  const isOptionChecked = (opt: string) =>
    effectivelyAllChecked || draftSelected.includes(opt);

  const handleToggleOption = (opt: string) => {
    if (effectivelyAllChecked) {
      // Switching from "all" to excluding a single option.
      const remaining = allOptionsList.filter((item) => item !== opt);
      setDraftSelected(remaining);
      return;
    }

    if (draftSelected.includes(opt)) {
      setDraftSelected(draftSelected.filter((item) => item !== opt));
    } else {
      const next = [...draftSelected, opt];
      setDraftSelected(next.length >= allOptionsList.length ? [] : next);
    }
  };

  const handleToggleSelectAll = () => {
    setDraftSelected([]);
  };

  const handleClear = () => {
    setDraftSort(null);
    setDraftSelected([]);
    setDraftMinCr('');
    setDraftMaxCr('');
    setRangeError(null);
    setOptionQuery('');

    if (sort?.field === field) {
      onApplySort(null);
    }
    if (field === 'status') {
      onApplyFilters({ ...filters, statuses: [] });
    } else if (field === 'state') {
      onApplyFilters({ ...filters, states: [] });
    } else if (field === 'capital') {
      onApplyFilters({
        ...filters,
        minCapitalInr: null,
        maxCapitalInr: null,
      });
    }
    onClose();
  };

  const handleApply = () => {
    if (isCapitalField) {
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
      onApplyFilters({
        ...filters,
        minCapitalInr: minVal,
        maxCapitalInr: maxVal,
      });
    } else if (field === 'status') {
      onApplyFilters({ ...filters, statuses: draftSelected });
    } else if (field === 'state') {
      onApplyFilters({ ...filters, states: draftSelected });
    }

    if (draftSort) {
      onApplySort({ field, direction: draftSort });
    } else if (sort?.field === field) {
      onApplySort(null);
    }

    onClose();
  };

  const [firstSort, secondSort] = SORT_OPTIONS[field];

  return (
    <div ref={wrapperRef} className="relative inline-flex max-w-full">
      <button
        ref={triggerRef}
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
          align === 'right' ? 'justify-end' : 'justify-start'
        } ${
          isActive
            ? 'bg-accent-soft text-accent-text'
            : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
        }`}
      >
        <span>{label}</span>
        {isSortedOnColumn ? (
          sort.direction === 'asc' ? (
            <ArrowUp
              className="h-3.5 w-3.5 shrink-0 text-accent"
              aria-hidden="true"
            />
          ) : (
            <ArrowDown
              className="h-3.5 w-3.5 shrink-0 text-accent"
              aria-hidden="true"
            />
          )
        ) : (
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 transition-transform ${
              isOpen ? 'rotate-180' : ''
            } ${hasColumnFilter ? 'text-accent' : 'text-ink-subtle'}`}
            aria-hidden="true"
          />
        )}
        {hasColumnFilter && (
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
            aria-hidden="true"
          />
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label={`${label} sort and filter options`}
          className={`absolute top-full z-50 mt-2 w-64 rounded-xl border border-line bg-surface p-3.5 text-left font-normal normal-case tracking-normal text-ink shadow-lg ${
            popoverAlign === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div>
            <p className="mb-1.5 text-xs font-semibold text-ink-subtle">Sort</p>
            <div className="space-y-1">
              {[firstSort, secondSort].map((opt) => {
                const selected = draftSort === opt.direction;
                return (
                  <button
                    key={opt.direction}
                    type="button"
                    onClick={() =>
                      setDraftSort(selected ? null : opt.direction)
                    }
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus ${
                      selected
                        ? 'bg-accent-soft text-accent-text'
                        : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
                    }`}
                  >
                    {opt.direction === 'asc' ? (
                      <ArrowUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {isChecklistField && allOptionsList.length > 0 && (
            <div className="mt-3 border-t border-line pt-3">
              <p className="mb-1.5 text-xs font-semibold text-ink-subtle">
                Filter
              </p>

              {showOptionSearch && (
                <div className="relative mb-2 flex items-center">
                  <Search
                    className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-subtle"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={optionQuery}
                    onChange={(event) => setOptionQuery(event.target.value)}
                    placeholder={`Search ${label.toLowerCase()}s`}
                    aria-label={`Filter ${label.toLowerCase()} list`}
                    className="w-full rounded-lg border border-line-strong bg-surface py-1.5 pr-2.5 pl-8 text-xs text-ink placeholder:text-ink-subtle focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
                  />
                </div>
              )}

              <div className="max-h-48 space-y-0.5 overflow-y-auto pr-0.5">
                {!optionQuery.trim() && (
                  <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs font-medium text-ink hover:bg-surface-muted">
                    <input
                      type="checkbox"
                      checked={effectivelyAllChecked}
                      onChange={handleToggleSelectAll}
                      className="h-3.5 w-3.5 rounded accent-accent"
                    />
                    <span className="flex-1">Select all</span>
                  </label>
                )}

                {visibleOptions.map((opt) => {
                  const count = optionCounts?.[opt] ?? 0;
                  return (
                    <label
                      key={opt}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs text-ink-secondary hover:bg-surface-muted hover:text-ink"
                    >
                      <input
                        type="checkbox"
                        checked={isOptionChecked(opt)}
                        onChange={() => handleToggleOption(opt)}
                        className="h-3.5 w-3.5 rounded accent-accent"
                      />
                      <span className="min-w-0 flex-1 truncate">{opt}</span>
                      <span className="shrink-0 text-xs text-ink-subtle tabular-nums">
                        {count}
                      </span>
                    </label>
                  );
                })}

                {visibleOptions.length === 0 && (
                  <p className="px-2 py-2 text-xs text-ink-subtle">
                    No matching values
                  </p>
                )}
              </div>
            </div>
          )}

          {isCapitalField && (
            <div className="mt-3 border-t border-line pt-3">
              <p className="mb-1.5 text-xs font-semibold text-ink-subtle">
                Filter by range (₹ Cr)
              </p>
              {facets && facets.maxCapitalInr > 0 && (
                <p className="mb-2 text-xs text-ink-subtle tabular-nums">
                  Range: {formatIndianCapital(facets.minCapitalInr)} –{' '}
                  {formatIndianCapital(facets.maxCapitalInr)}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="col-cap-from"
                    className="mb-1 block text-xs text-ink-muted"
                  >
                    From
                  </label>
                  <input
                    id="col-cap-from"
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
                    className="w-full rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-subtle tabular-nums focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
                  />
                </div>
                <div>
                  <label
                    htmlFor="col-cap-to"
                    className="mb-1 block text-xs text-ink-muted"
                  >
                    To
                  </label>
                  <input
                    id="col-cap-to"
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
                    className="w-full rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-subtle tabular-nums focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring"
                  />
                </div>
              </div>
              {rangeError && (
                <p role="alert" className="mt-1.5 text-xs text-danger-text">
                  {rangeError}
                </p>
              )}
            </div>
          )}

          <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-line pt-3">
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-medium text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Clear
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
