import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import type { SearchFilters, SortState } from './types/company';
import { loadCompanies } from './utils/csvLoader';
import { downloadCompaniesCsv } from './utils/csvExport';
import {
  buildSearchIndex,
  EMPTY_FILTERS,
  hasActiveFilters,
  searchCompanies,
} from './utils/searchEngine';
import {
  applyTheme,
  getInitialTheme,
  persistTheme,
  type ThemeMode,
} from './utils/theme';
import { Header } from './components/Header';
import { HeroSearch, WorkspaceSearchBar } from './components/SearchControls';
import { CompanyList } from './components/CompanyList';

export function App() {
  const { companies, searchIndex } = useMemo(() => {
    const loaded = loadCompanies();
    return {
      companies: loaded,
      searchIndex: buildSearchIndex(loaded),
    };
  }, []);

  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortState>(null);
  const [isBrowseAll, setIsBrowseAll] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const restoreInputFocusRef = useRef(false);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((current) => {
      const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
      persistTheme(next);
      return next;
    });
  };

  const searchResponse = useMemo(
    () => searchCompanies(searchIndex, searchText, filters, sort),
    [searchIndex, searchText, filters, sort]
  );

  const filtersActive = hasActiveFilters(filters);
  const isWorkspaceActive =
    Boolean(searchText.trim()) || filtersActive || sort !== null || isBrowseAll;

  const filterResetKey = `${searchText}|${filters.states.join(',')}|${filters.statuses.join(',')}|${filters.minCapitalInr ?? ''}|${filters.maxCapitalInr ?? ''}|${sort ? `${sort.field}:${sort.direction}` : ''}`;

  const handleDownloadAll = () => {
    const ok = downloadCompaniesCsv(companies, 'filesure-companies-all.csv');
    setDownloadError(
      ok
        ? null
        : 'Unable to start the download. Please check your browser download settings and try again.'
    );
  };

  const handleDownloadFiltered = () => {
    const filteredCompanies = searchResponse.results.map(
      (item) => item.company
    );
    const ok = downloadCompaniesCsv(
      filteredCompanies,
      'filesure-companies-results.csv'
    );
    setDownloadError(
      ok
        ? null
        : 'Unable to start the download. Please check your browser download settings and try again.'
    );
  };

  const handleClearSearch = () => {
    restoreInputFocusRef.current = false;
    setSearchText('');
  };

  const handleHeroSearchTextChange = (value: string) => {
    if (value.trim()) {
      restoreInputFocusRef.current = true;
    }
    setSearchText(value);
  };

  const handleHeroChipClick = (value: string) => {
    restoreInputFocusRef.current = false;
    setSearchText(value);
  };

  const handleResetFilters = () => {
    setFilters(EMPTY_FILTERS);
  };

  const handleGoHome = () => {
    restoreInputFocusRef.current = false;
    setSearchText('');
    setFilters(EMPTY_FILTERS);
    setSort(null);
    setIsBrowseAll(false);
    setDownloadError(null);
  };

  const handleHeroSubmit = () => {
    if (!searchText.trim()) {
      setIsBrowseAll(true);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink transition-colors">
      <Header
        totalCount={companies.length}
        showDownloadAll={!isWorkspaceActive}
        onDownloadAll={handleDownloadAll}
        onGoHome={handleGoHome}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {downloadError && (
        <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger-text"
          >
            <span className="flex items-start gap-2">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{downloadError}</span>
            </span>
            <button
              type="button"
              onClick={() => setDownloadError(null)}
              aria-label="Dismiss message"
              className="shrink-0 rounded p-0.5 text-danger-text hover:bg-danger-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {isWorkspaceActive ? (
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-5 sm:px-6 sm:py-6">
          <WorkspaceSearchBar
            searchText={searchText}
            queryCapped={searchResponse.queryCapped}
            resultCount={searchResponse.results.length}
            focusOnMount={restoreInputFocusRef.current}
            onSearchTextChange={(val) => {
              restoreInputFocusRef.current = false;
              setSearchText(val);
            }}
            onClearSearch={handleClearSearch}
            onDownloadFiltered={handleDownloadFiltered}
          />

          <CompanyList
            results={searchResponse.results}
            totalCount={companies.length}
            unfilteredMatchCount={searchResponse.unfilteredMatchCount}
            searchText={searchText}
            filterResetKey={filterResetKey}
            filters={filters}
            sort={sort}
            states={searchIndex.states}
            statuses={searchIndex.statuses}
            facets={searchResponse.facets}
            onApplyFilters={setFilters}
            onApplySort={setSort}
            onApplyFiltersAndSort={(nextFilters, nextSort) => {
              setFilters(nextFilters);
              setSort(nextSort);
            }}
            onResetFilters={handleResetFilters}
            onClearSearch={handleClearSearch}
          />
        </main>
      ) : (
        <main className="flex flex-1 flex-col">
          <HeroSearch
            searchText={searchText}
            totalCount={companies.length}
            onSearchTextChange={handleHeroSearchTextChange}
            onSelectChip={handleHeroChipClick}
            onSubmitSearch={handleHeroSubmit}
            onBrowseAll={() => {
              restoreInputFocusRef.current = false;
              setIsBrowseAll(true);
            }}
          />
        </main>
      )}

      <footer className="border-t border-line bg-surface transition-colors">
        <div className="mx-auto w-full max-w-6xl px-4 py-4 text-center text-xs text-ink-subtle sm:px-6">
          Public company directory for instant lookup and comparison. Downloads
          are saved directly to your device.
        </div>
      </footer>
    </div>
  );
}

export default App;
