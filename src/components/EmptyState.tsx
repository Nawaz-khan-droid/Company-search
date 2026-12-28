import { FilterX, SearchX } from 'lucide-react';

interface EmptyStateProps {
  searchText: string;
  unfilteredMatchCount: number;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onClearSearch: () => void;
}

export function EmptyState({
  searchText,
  unfilteredMatchCount,
  hasActiveFilters,
  onResetFilters,
  onClearSearch,
}: EmptyStateProps) {
  const trimmedSearch = searchText.trim();
  const blockedByFilters = hasActiveFilters && unfilteredMatchCount > 0;

  if (blockedByFilters) {
    return (
      <div className="rounded-xl border border-line bg-surface px-4 py-10 text-center shadow-xs transition-colors sm:px-6">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-warn-bg text-warn-text">
          <FilterX className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-ink sm:text-lg">
          No matches with current filters
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
          <span className="font-semibold text-ink tabular-nums">
            {unfilteredMatchCount}
          </span>{' '}
          {unfilteredMatchCount === 1 ? 'company matches' : 'companies match'}{' '}
          with other filter settings
          {trimmedSearch ? ' for:' : '.'}
        </p>
        {trimmedSearch && (
          <p className="mx-auto mt-1.5 inline-block max-w-full truncate rounded-md bg-surface-muted px-2.5 py-1 text-sm font-medium text-ink sm:max-w-md">
            {trimmedSearch}
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Reset filters
          </button>
          {trimmedSearch && (
            <button
              type="button"
              onClick={onClearSearch}
              className="inline-flex items-center justify-center rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Clear search
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-10 text-center shadow-xs transition-colors sm:px-6">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted text-ink-muted">
        <SearchX className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold text-ink sm:text-lg">
        No companies found
      </h2>
      {trimmedSearch && (
        <>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
            We couldn’t find any company matching:
          </p>
          <p className="mx-auto mt-1.5 inline-block max-w-full truncate rounded-md bg-surface-muted px-2.5 py-1 text-sm font-medium text-ink sm:max-w-md">
            {trimmedSearch}
          </p>
        </>
      )}
      <ul className="mx-auto mt-4 max-w-sm space-y-1 text-left text-xs text-ink-muted sm:text-sm">
        <li>• Check the spelling of the company name.</li>
        <li>• Try a shorter name or a former company name.</li>
        <li>• Enter the 21-character CIN number directly.</li>
      </ul>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onClearSearch}
          className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Clear search
        </button>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center justify-center rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Reset filters
          </button>
        )}
      </div>
    </div>
  );
}
