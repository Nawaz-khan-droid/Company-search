import { type FormEvent, useEffect, useRef } from 'react';
import { ArrowRight, Download, Info, Search, X } from 'lucide-react';
import type { SampleChip } from '../types/company';
import { MAX_ACTIVE_QUERY_LENGTH } from '../utils/searchEngine';

export const SAMPLE_CHIPS: readonly SampleChip[] = [
  { label: 'Vasundhra Chemcials', query: 'Vasundhra Chemcials' },
  { label: 'Everline Foods Pvt Ltd', query: 'Everline Foods Pvt Ltd' },
  { label: 'Manthan Logistics', query: 'Manthan Logistics' },
  { label: 'U16488TG1997PTC100685', query: 'U16488TG1997PTC100685' },
];

interface HeroSearchProps {
  searchText: string;
  totalCount: number;
  onSearchTextChange: (value: string) => void;
  onSelectChip: (value: string) => void;
  onSubmitSearch: () => void;
  onBrowseAll: () => void;
}

export function HeroSearch({
  searchText,
  totalCount,
  onSearchTextChange,
  onSelectChip,
  onSubmitSearch,
  onBrowseAll,
}: HeroSearchProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmitSearch();
  };

  return (
    <section
      aria-label="Search Indian companies"
      className="hero-plus-grid flex flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-16 lg:py-20"
    >
      <div className="relative z-10 mx-auto w-full max-w-3xl text-center">
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-5xl">
          India’s company records,
          <br className="hidden sm:inline" />{' '}
          <span className="text-accent">verified in seconds.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
          Search {totalCount} Indian company records by name, former name, or
          CIN with instant duplicate comparison.
        </p>

        <div className="mt-8 rounded-2xl border border-line bg-surface p-4 text-left shadow-sm transition-colors sm:p-5">
          <form role="search" onSubmit={handleSubmit} className="space-y-4">
            <label htmlFor="company-search-input" className="sr-only">
              Search by company name, former name, or CIN
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex min-w-0 flex-1 items-center">
                <Search
                  className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-subtle sm:h-5 sm:w-5"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  id="company-search-input"
                  type="search"
                  value={searchText}
                  onChange={(event) => onSearchTextChange(event.target.value)}
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="Name, old name, or CIN"
                  className="w-full min-w-0 rounded-xl border border-line-strong bg-surface py-3 pr-10 pl-10 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring sm:pl-11 sm:text-base [&::-webkit-search-cancel-button]:hidden"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchTextChange('');
                      inputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="absolute right-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-accent-ink shadow-xs transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:text-base"
              >
                Search
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 sm:justify-start">
              <span className="shrink-0 text-xs font-medium text-ink-subtle">
                Try:
              </span>
              {SAMPLE_CHIPS.map((chip) => (
                <button
                  key={chip.query}
                  type="button"
                  onClick={() => onSelectChip(chip.query)}
                  className="max-w-full rounded-full border border-line bg-surface-subtle px-3 py-1 text-left text-xs font-medium text-ink-secondary transition-colors break-all hover:border-accent-soft-border hover:bg-accent-soft hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:break-normal"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </form>
        </div>

        <div className="mt-7 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={onBrowseAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-accent-soft-border bg-accent-soft px-4 py-2.5 text-sm font-medium text-accent-text transition-colors hover:border-accent hover:bg-accent hover:text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <span className="tabular-nums">
              Browse all {totalCount} companies
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
          <p className="text-xs text-ink-subtle">
            Instant lookup in your browser · No login required
          </p>
        </div>
      </div>
    </section>
  );
}

interface WorkspaceSearchBarProps {
  searchText: string;
  queryCapped: boolean;
  resultCount: number;
  focusOnMount?: boolean;
  onSearchTextChange: (value: string) => void;
  onClearSearch: () => void;
  onDownloadFiltered: () => void;
}

export function WorkspaceSearchBar({
  searchText,
  queryCapped,
  resultCount,
  focusOnMount = false,
  onSearchTextChange,
  onClearSearch,
  onDownloadFiltered,
}: WorkspaceSearchBarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!focusOnMount) return;
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    const end = input.value.length;
    input.setSelectionRange(end, end);
  }, [focusOnMount]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <form
          role="search"
          onSubmit={handleSubmit}
          className="relative flex min-w-0 flex-1 items-center sm:max-w-xl"
        >
          <label htmlFor="company-search-input" className="sr-only">
            Search by company name, former name, or CIN
          </label>
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id="company-search-input"
            type="search"
            value={searchText}
            onChange={(event) => onSearchTextChange(event.target.value)}
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Name, old name, or CIN"
            aria-describedby={queryCapped ? 'search-length-notice' : undefined}
            className="w-full min-w-0 rounded-lg border border-line-strong bg-surface py-2.5 pr-10 pl-9 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring [&::-webkit-search-cancel-button]:hidden"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => {
                onClearSearch();
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </form>

        <button
          type="button"
          onClick={onDownloadFiltered}
          disabled={resultCount === 0}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2.5 text-xs font-medium text-ink-secondary transition-colors hover:border-line-hover hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">Download CSV ({resultCount})</span>
        </button>
      </div>

      {queryCapped && (
        <p
          id="search-length-notice"
          role="status"
          className="flex items-start gap-1.5 rounded-lg border border-warn-border bg-warn-bg px-3 py-2 text-xs text-warn-text"
        >
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Searching using the first {MAX_ACTIVE_QUERY_LENGTH} characters
          </span>
        </p>
      )}
    </div>
  );
}
