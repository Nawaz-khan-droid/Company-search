import { useEffect, useState } from 'react';
import { ChevronDown, History, Sparkles } from 'lucide-react';
import type {
  FilterFacets,
  SearchFilters,
  SearchResultItem,
  SortField,
  SortState,
} from '../types/company';
import {
  formatIncorporatedDate,
  formatIndianCapital,
} from '../utils/formatters';
import { hasActiveFilters } from '../utils/searchEngine';
import { ActiveFilterStrip } from './ActiveFilterStrip';
import { ColumnHeaderMenu } from './ColumnHeaderMenu';
import { CompanyCard, CopyCinButton, StatusBadge } from './CompanyCard';
import { EmptyState } from './EmptyState';
import { MobileFilterDrawer } from './MobileFilterDrawer';

const PAGE_SIZE = 30;

interface CompanyListProps {
  results: SearchResultItem[];
  totalCount: number;
  unfilteredMatchCount: number;
  searchText: string;
  filterResetKey: string;
  filters: SearchFilters;
  sort: SortState;
  states: string[];
  statuses: string[];
  facets: FilterFacets;
  onApplyFilters: (nextFilters: SearchFilters) => void;
  onApplySort: (nextSort: SortState) => void;
  onApplyFiltersAndSort: (
    nextFilters: SearchFilters,
    nextSort: SortState
  ) => void;
  onResetFilters: () => void;
  onClearSearch: () => void;
}

export function CompanyList({
  results,
  totalCount,
  unfilteredMatchCount,
  searchText,
  filterResetKey,
  filters,
  sort,
  states,
  statuses,
  facets,
  onApplyFilters,
  onApplySort,
  onApplyFiltersAndSort,
  onResetFilters,
  onClearSearch,
}: CompanyListProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [openColumn, setOpenColumn] = useState<SortField | null>(null);

  // Reset pagination whenever search, filters, or sort change so narrowed
  // views always start cleanly from the top.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filterResetKey]);

  const resultCount = results.length;
  const visibleResults = results.slice(0, visibleCount);
  const remainingCount = Math.max(0, resultCount - visibleCount);
  const trimmedSearch = searchText.trim();
  const filtersActive = hasActiveFilters(filters);

  const activeControlCount =
    filters.statuses.length +
    filters.states.length +
    (filters.minCapitalInr !== null || filters.maxCapitalInr !== null ? 1 : 0) +
    (sort ? 1 : 0);

  const headingText = trimmedSearch
    ? `Results for “${trimmedSearch}”`
    : `All companies`;

  const summaryText = (() => {
    if (resultCount === 0) return 'No companies to display';
    const noun = resultCount === 1 ? 'company' : 'companies';
    if (!trimmedSearch && !filtersActive) {
      return `Showing ${visibleResults.length} of ${totalCount} ${noun}`;
    }
    if (remainingCount > 0) {
      return `Showing ${visibleResults.length} of ${resultCount} matching ${noun}`;
    }
    return `${resultCount} matching ${noun}`;
  })();

  const handleToggleColumn = (field: SortField) => {
    setOpenColumn((current) => (current === field ? null : field));
  };

  const handleRemoveStatus = (target: string) => {
    onApplyFilters({
      ...filters,
      statuses: filters.statuses.filter((item) => item !== target),
    });
  };

  const handleRemoveState = (target: string) => {
    onApplyFilters({
      ...filters,
      states: filters.states.filter((item) => item !== target),
    });
  };

  const handleClearCapital = () => {
    onApplyFilters({
      ...filters,
      minCapitalInr: null,
      maxCapitalInr: null,
    });
  };

  const handleClearAll = () => {
    onApplyFiltersAndSort(
      {
        states: [],
        statuses: [],
        minCapitalInr: null,
        maxCapitalInr: null,
      },
      null
    );
  };

  return (
    <section aria-label="Company results" className="space-y-3.5">
      <div className="flex flex-wrap items-end justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold tracking-tight text-ink sm:text-xl">
            {headingText}
          </h1>
          <p
            aria-live="polite"
            className="mt-0.5 text-xs font-medium text-ink-muted tabular-nums sm:text-sm"
          >
            {summaryText}
          </p>
        </div>

        <MobileFilterDrawer
          filters={filters}
          sort={sort}
          states={states}
          statuses={statuses}
          facets={facets}
          activeControlCount={activeControlCount}
          onApply={onApplyFiltersAndSort}
        />
      </div>

      <ActiveFilterStrip
        filters={filters}
        sort={sort}
        onRemoveStatus={handleRemoveStatus}
        onRemoveState={handleRemoveState}
        onClearCapital={handleClearCapital}
        onClearSort={() => onApplySort(null)}
        onClearAll={handleClearAll}
      />

      {resultCount === 0 ? (
        <EmptyState
          searchText={searchText}
          unfilteredMatchCount={unfilteredMatchCount}
          hasActiveFilters={filtersActive}
          onResetFilters={onResetFilters}
          onClearSearch={onClearSearch}
        />
      ) : (
        <>
          {/* Desktop high-density table with single-source column header popovers. */}
          <div className="hidden rounded-xl border border-line bg-surface shadow-xs md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-surface-subtle">
                  <th
                    scope="col"
                    className="w-[38%] rounded-tl-xl px-3 py-2.5 lg:px-4"
                  >
                    <ColumnHeaderMenu
                      field="name"
                      label="Company & CIN"
                      popoverAlign="left"
                      sort={sort}
                      filters={filters}
                      isOpen={openColumn === 'name'}
                      onToggleOpen={() => handleToggleColumn('name')}
                      onClose={() => setOpenColumn(null)}
                      onApplySort={onApplySort}
                      onApplyFilters={onApplyFilters}
                    />
                  </th>
                  <th scope="col" className="w-[17%] px-2.5 py-2.5 lg:px-3">
                    <ColumnHeaderMenu
                      field="status"
                      label="Status"
                      popoverAlign="left"
                      sort={sort}
                      filters={filters}
                      allOptions={statuses}
                      optionCounts={facets.statuses}
                      isOpen={openColumn === 'status'}
                      onToggleOpen={() => handleToggleColumn('status')}
                      onClose={() => setOpenColumn(null)}
                      onApplySort={onApplySort}
                      onApplyFilters={onApplyFilters}
                    />
                  </th>
                  <th scope="col" className="w-[15%] px-2.5 py-2.5 lg:px-3">
                    <ColumnHeaderMenu
                      field="state"
                      label="State"
                      popoverAlign="left"
                      sort={sort}
                      filters={filters}
                      allOptions={states}
                      optionCounts={facets.states}
                      showOptionSearch
                      isOpen={openColumn === 'state'}
                      onToggleOpen={() => handleToggleColumn('state')}
                      onClose={() => setOpenColumn(null)}
                      onApplySort={onApplySort}
                      onApplyFilters={onApplyFilters}
                    />
                  </th>
                  <th scope="col" className="w-[15%] px-2.5 py-2.5 lg:px-3">
                    <ColumnHeaderMenu
                      field="incorporated"
                      label="Incorporated"
                      popoverAlign="right"
                      sort={sort}
                      filters={filters}
                      isOpen={openColumn === 'incorporated'}
                      onToggleOpen={() => handleToggleColumn('incorporated')}
                      onClose={() => setOpenColumn(null)}
                      onApplySort={onApplySort}
                      onApplyFilters={onApplyFilters}
                    />
                  </th>
                  <th
                    scope="col"
                    className="w-[15%] rounded-tr-xl px-3 py-2.5 text-right lg:px-4"
                  >
                    <ColumnHeaderMenu
                      field="capital"
                      label="Paid-up Capital"
                      align="right"
                      popoverAlign="right"
                      sort={sort}
                      filters={filters}
                      facets={facets}
                      isOpen={openColumn === 'capital'}
                      onToggleOpen={() => handleToggleColumn('capital')}
                      onClose={() => setOpenColumn(null)}
                      onApplySort={onApplySort}
                      onApplyFilters={onApplyFilters}
                    />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visibleResults.map((item) => {
                  const { company, matchedOldName, isClosestMatch } = item;
                  return (
                    <tr
                      key={company.companyNumber}
                      className="transition-colors hover:bg-surface-subtle"
                    >
                      <td className="px-3 py-3 align-top lg:px-4">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold leading-snug text-ink [overflow-wrap:break-word]">
                              {company.name}
                            </span>
                            {isClosestMatch && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-match-border bg-match-bg px-2 py-0.5 text-[11px] font-medium text-match-text">
                                <Sparkles
                                  className="h-2.5 w-2.5 shrink-0"
                                  aria-hidden="true"
                                />
                                Closest match
                              </span>
                            )}
                          </div>

                          {company.oldName && (
                            <p
                              className={`inline-flex max-w-full items-start gap-1 rounded px-1.5 py-0.5 text-xs [overflow-wrap:break-word] ${
                                matchedOldName
                                  ? 'border border-accent-soft-border bg-accent-soft font-medium text-accent-text'
                                  : 'text-ink-muted'
                              }`}
                            >
                              <History
                                className="mt-0.5 h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="min-w-0">
                                <span
                                  className={
                                    matchedOldName
                                      ? 'font-semibold'
                                      : 'font-medium'
                                  }
                                >
                                  Formerly:
                                </span>{' '}
                                {company.oldName}
                              </span>
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <span className="font-mono text-xs text-ink-muted tabular-nums">
                              {company.companyNumber}
                            </span>
                            <CopyCinButton
                              companyNumber={company.companyNumber}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="px-2.5 py-3 align-top lg:px-3">
                        <StatusBadge status={company.status} />
                      </td>

                      <td className="px-2.5 py-3 align-top text-sm text-ink-secondary lg:px-3">
                        {company.state}
                      </td>

                      <td className="px-2.5 py-3 align-top text-sm whitespace-nowrap text-ink-secondary tabular-nums lg:px-3">
                        {formatIncorporatedDate(company.incorporated)}
                      </td>

                      <td className="px-3 py-3 text-right align-top text-sm font-medium whitespace-nowrap text-ink tabular-nums lg:px-4">
                        {formatIndianCapital(company.paidUpCapitalInr)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked cards (<768px) sharing the exact same filtered/sorted rows. */}
          <div className="space-y-3 md:hidden">
            {visibleResults.map((item) => (
              <CompanyCard key={item.company.companyNumber} item={item} />
            ))}
          </div>

          {remainingCount > 0 && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((current) => current + PAGE_SIZE)
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink-secondary shadow-xs transition-colors hover:border-line-hover hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  Show more ({remainingCount} remaining)
                </span>
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
