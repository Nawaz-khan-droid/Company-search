import { Download, FileText, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../utils/theme';

interface HeaderProps {
  totalCount: number;
  showDownloadAll: boolean;
  onDownloadAll: () => void;
  onGoHome: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function Header({
  totalCount,
  showDownloadAll,
  onDownloadAll,
  onGoHome,
  theme,
  onToggleTheme,
}: HeaderProps) {
  const isDark = theme === 'dark';

  return (
    <header className="border-b border-line bg-surface transition-colors">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          aria-label="FileSure Company Registry home"
          className="flex min-w-0 items-center gap-2.5 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-ink shadow-xs">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block text-base font-bold tracking-tight text-ink">
              FILESURE
            </span>
            <span className="block text-xs font-medium text-ink-subtle">
              Company Registry
            </span>
          </span>
        </button>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={isDark}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-line-hover hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:px-3 sm:py-2 sm:text-sm"
          >
            {isDark ? (
              <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>

          {showDownloadAll && (
            <button
              type="button"
              onClick={onDownloadAll}
              disabled={totalCount === 0}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-line-hover hover:bg-surface-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 sm:py-2 sm:text-sm"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">Download CSV ({totalCount})</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
