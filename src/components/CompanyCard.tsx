import { useEffect, useRef, useState } from 'react';
import { Check, Copy, History, Sparkles } from 'lucide-react';
import type { SearchResultItem } from '../types/company';
import { copyToClipboard } from '../utils/clipboard';
import {
  formatIncorporatedDate,
  formatIndianCapital,
} from '../utils/formatters';

interface StatusStyle {
  badge: string;
  dot: string;
}

const STATUS_STYLES: Record<string, StatusStyle> = {
  Active: {
    badge: 'border-active-border bg-active-bg text-active-text',
    dot: 'bg-active-dot',
  },
  'Strike Off': {
    badge: 'border-strike-border bg-strike-bg text-strike-text',
    dot: 'bg-strike-dot',
  },
  Amalgamated: {
    badge: 'border-amalgamated-border bg-amalgamated-bg text-amalgamated-text',
    dot: 'bg-amalgamated-dot',
  },
  'Under Liquidation': {
    badge: 'border-warn-border bg-warn-bg text-warn-text',
    dot: 'bg-warn-dot',
  },
};

const FALLBACK_STATUS_STYLE: StatusStyle = {
  badge: 'border-line bg-surface-muted text-ink-secondary',
  dot: 'bg-ink-subtle',
};

export function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? FALLBACK_STATUS_STYLE;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.badge}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`}
        aria-hidden="true"
      />
      {status}
    </span>
  );
}

type CopyState = 'idle' | 'copied' | 'failed';

export function CopyCinButton({ companyNumber }: { companyNumber: string }) {
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const ok = await copyToClipboard(companyNumber);
    setCopyState(ok ? 'copied' : 'failed');

    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setCopyState('idle');
      resetTimerRef.current = null;
    }, 2000);
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={`Copy CIN ${companyNumber}`}
      className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
        copyState === 'copied'
          ? 'border-active-border bg-active-bg text-active-text'
          : copyState === 'failed'
            ? 'border-strike-border bg-strike-bg text-strike-text'
            : 'border-line bg-surface-subtle text-ink-secondary hover:border-line-strong hover:bg-surface-muted hover:text-ink'
      }`}
    >
      {copyState === 'copied' ? (
        <>
          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
          Copied
        </>
      ) : copyState === 'failed' ? (
        'Try again'
      ) : (
        <>
          <Copy className="h-3 w-3 shrink-0" aria-hidden="true" />
          Copy
        </>
      )}
    </button>
  );
}

interface CompanyCardProps {
  item: SearchResultItem;
}

export function CompanyCard({ item }: CompanyCardProps) {
  const { company, matchedOldName, isClosestMatch } = item;

  return (
    <article className="rounded-xl border border-line bg-surface p-4 shadow-xs transition-colors hover:border-line-strong">
      <div className="flex flex-col gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold leading-snug text-ink [overflow-wrap:break-word]">
            {company.name}
          </h3>

          {company.oldName && (
            <p
              className={`mt-1.5 inline-flex max-w-full items-start gap-1.5 rounded-md px-2 py-1 text-xs [overflow-wrap:break-word] ${
                matchedOldName
                  ? 'border border-accent-soft-border bg-accent-soft font-medium text-accent-text'
                  : 'bg-surface-subtle text-ink-muted'
              }`}
            >
              <History
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span className="min-w-0">
                <span className={matchedOldName ? 'font-semibold' : 'font-medium'}>
                  Formerly:
                </span>{' '}
                {company.oldName}
              </span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isClosestMatch && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-match-border bg-match-bg px-2.5 py-0.5 text-xs font-medium text-match-text">
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
              Closest match
            </span>
          )}
          <StatusBadge status={company.status} />
        </div>
      </div>

      <dl className="mt-3.5 grid grid-cols-1 gap-x-5 gap-y-3 border-t border-line pt-3 min-[440px]:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-xs font-medium text-ink-subtle">CIN</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-2">
            <span className="min-w-0 font-mono text-xs font-medium text-ink tabular-nums break-all">
              {company.companyNumber}
            </span>
            <CopyCinButton companyNumber={company.companyNumber} />
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-xs font-medium text-ink-subtle">State</dt>
          <dd className="mt-1 text-sm font-medium text-ink [overflow-wrap:break-word]">
            {company.state}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-xs font-medium text-ink-subtle">Incorporated</dt>
          <dd className="mt-1 text-sm font-medium text-ink tabular-nums">
            {formatIncorporatedDate(company.incorporated)}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-xs font-medium text-ink-subtle">
            Paid-up Capital
          </dt>
          <dd className="mt-1 text-sm font-medium text-ink tabular-nums">
            {formatIndianCapital(company.paidUpCapitalInr)}
          </dd>
        </div>
      </dl>
    </article>
  );
}
