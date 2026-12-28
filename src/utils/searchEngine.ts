import type {
  Company,
  CompanySearchIndex,
  FilterFacets,
  IndexedCompany,
  MatchKind,
  SearchFilters,
  SearchResponse,
  SearchResultItem,
  SortState,
} from '../types/company';

export const MAX_ACTIVE_QUERY_LENGTH = 80;

export const EMPTY_FILTERS: SearchFilters = {
  states: [],
  statuses: [],
  minCapitalInr: null,
  maxCapitalInr: null,
};

// Pre-compiled regexes kept at module scope to avoid allocation per keystroke.
const CIN_STRIP_RE = /[\s\-_]+/g;
const NON_ALNUM_RE = /[^a-z0-9\s]/g;
const MULTI_SPACE_RE = /\s+/g;
const HAS_DIGIT_RE = /\d/;
const SUFFIX_PVT_LTD_RE = /\bpvt\s+ltd\b/g;
const SUFFIX_PVT_LIMITED_RE = /\bpvt\s+limited\b/g;
const SUFFIX_PRIVATE_LTD_RE = /\bprivate\s+ltd\b/g;
const SUFFIX_PVT_RE = /\bpvt\b/g;
const SUFFIX_LTD_RE = /\bltd\b/g;
const STOPWORDS = new Set(['and', 'of', 'the']);

const MATCH_RANK: Record<MatchKind, number> = {
  browse: 0,
  'cin-exact': 0,
  'cin-prefix': 1,
  'name-exact': 2,
  'name-prefix': 3,
  'old-name-exact': 4,
  'old-name-prefix': 5,
  'name-token': 6,
  'old-name-token': 7,
  'fuzzy-name': 8,
  'fuzzy-old-name': 9,
};

interface ScoredMatch {
  record: IndexedCompany;
  matchKind: MatchKind;
  matchedOldName: boolean;
  isClosestMatch: boolean;
  tieBreak: number;
}

export function hasActiveFilters(filters: SearchFilters): boolean {
  return (
    filters.states.length > 0 ||
    filters.statuses.length > 0 ||
    filters.minCapitalInr !== null ||
    filters.maxCapitalInr !== null
  );
}

/** Strips whitespace/hyphens/underscores and uppercases for CIN comparisons. */
export function normalizeCin(raw: string): string {
  return raw.replace(CIN_STRIP_RE, '').toUpperCase();
}

/**
 * Normalizes company names bidirectionally for Indian legal suffixes
 * (`Pvt Ltd` <-> `Private Limited`, `Ltd` <-> `Limited`) and strips
 * punctuation such as `(India)` parentheses while preserving `"india"`.
 */
export function normalizeCompanyText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(NON_ALNUM_RE, ' ')
    .replace(MULTI_SPACE_RE, ' ')
    .trim()
    .replace(SUFFIX_PVT_LTD_RE, 'private limited')
    .replace(SUFFIX_PVT_LIMITED_RE, 'private limited')
    .replace(SUFFIX_PRIVATE_LTD_RE, 'private limited')
    .replace(SUFFIX_PVT_RE, 'private')
    .replace(SUFFIX_LTD_RE, 'limited');
}

function tokenize(normalized: string): string[] {
  if (!normalized) return [];
  return normalized.split(' ').filter(Boolean);
}

/**
 * Optimal String Alignment (restricted Damerau-Levenshtein) treats adjacent
 * character transpositions (e.g. `chemcials` -> `chemicals`) as 1 edit.
 * Returns maxDist + 1 immediately when exceeded.
 */
export function damerauLevenshtein(
  a: string,
  b: string,
  maxDist: number
): number {
  const lenA = a.length;
  const lenB = b.length;

  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prevPrev: number[] = [];
  let prev: number[] = Array.from({ length: lenB + 1 }, (_, j) => j);

  for (let i = 1; i <= lenA; i += 1) {
    const curr = new Array<number>(lenB + 1);
    curr[0] = i;
    let rowMin = i;

    for (let j = 1; j <= lenB; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        prev[j] + 1, // deletion
        curr[j - 1] + 1, // insertion
        prev[j - 1] + cost // substitution
      );

      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, prevPrev[j - 2] + 1); // adjacent transposition
      }

      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }

    if (rowMin > maxDist) return maxDist + 1;

    prevPrev = prev;
    prev = curr;
  }

  return prev[lenB];
}

/**
 * Avoids noisy fuzzy matches on 1–3 char fragments, caps 4–6 char words at
 * 1 edit to prevent cross-word false positives, and allows up to 2 edits on
 * 7+ char words.
 */
function getMaxEdits(tokenLength: number): number {
  if (tokenLength < 4) return 0;
  if (tokenLength <= 6) return 1;
  return 2;
}

interface TokenMatchOutcome {
  matched: boolean;
  usedFuzzy: boolean;
  totalEdits: number;
}

/**
 * Requires every substantive query token to match a token in the target field
 * (exact, 2+ char prefix, or bounded Damerau-Levenshtein) so unrelated
 * multi-word queries like "Vasundhra Airlines" return 0 false positives.
 */
function matchTokens(
  queryTokens: string[],
  targetTokens: string[]
): TokenMatchOutcome {
  if (queryTokens.length === 0 || targetTokens.length === 0) {
    return { matched: false, usedFuzzy: false, totalEdits: 0 };
  }

  const substantiveTokens = queryTokens.filter(
    (token) => !STOPWORDS.has(token)
  );
  const tokensToMatch =
    substantiveTokens.length > 0 ? substantiveTokens : queryTokens;

  let usedFuzzy = false;
  let totalEdits = 0;

  for (const qToken of tokensToMatch) {
    let bestExactOrPrefix = false;

    for (const tToken of targetTokens) {
      if (tToken === qToken) {
        bestExactOrPrefix = true;
        break;
      }
      // Require 2+ chars for prefix token matching to keep 1-char typing clean.
      if (qToken.length >= 2 && tToken.startsWith(qToken)) {
        bestExactOrPrefix = true;
        break;
      }
    }

    if (bestExactOrPrefix) continue;

    const maxEdits = getMaxEdits(qToken.length);
    if (maxEdits === 0) {
      return { matched: false, usedFuzzy: false, totalEdits: 0 };
    }

    let bestDist = maxEdits + 1;
    for (const tToken of targetTokens) {
      const dist = damerauLevenshtein(qToken, tToken, maxEdits);
      if (dist < bestDist) {
        bestDist = dist;
        if (dist === 1) break;
      }
    }

    if (bestDist > maxEdits) {
      return { matched: false, usedFuzzy: false, totalEdits: 0 };
    }

    usedFuzzy = true;
    totalEdits += bestDist;
  }

  return { matched: true, usedFuzzy, totalEdits };
}

/** Builds the pre-indexed structure and dynamic filter lists once on load. */
export function buildSearchIndex(companies: Company[]): CompanySearchIndex {
  const cinMap = new Map<string, IndexedCompany>();
  const stateSet = new Set<string>();
  const statusSet = new Set<string>();
  const records: IndexedCompany[] = [];

  for (const company of companies) {
    const normalizedCin = normalizeCin(company.companyNumber);
    const normalizedName = normalizeCompanyText(company.name);
    const normalizedOldName = normalizeCompanyText(company.oldName);

    const indexed: IndexedCompany = {
      company,
      normalizedCin,
      normalizedName,
      normalizedOldName,
      nameTokens: tokenize(normalizedName),
      oldNameTokens: tokenize(normalizedOldName),
    };

    records.push(indexed);

    if (normalizedCin) {
      cinMap.set(normalizedCin, indexed);
    }
    if (company.state) {
      stateSet.add(company.state);
    }
    if (company.status) {
      statusSet.add(company.status);
    }
  }

  // Sort records alphabetically by name, then state, then CIN so identical
  // company names always appear adjacent for quick side-by-side comparison.
  records.sort(compareRecords);

  return {
    records,
    cinMap,
    states: [...stateSet].sort((a, b) => a.localeCompare(b)),
    statuses: [...statusSet].sort((a, b) => a.localeCompare(b)),
  };
}

function compareRecords(a: IndexedCompany, b: IndexedCompany): number {
  const nameCmp = a.normalizedName.localeCompare(b.normalizedName);
  if (nameCmp !== 0) return nameCmp;

  const stateCmp = a.company.state.localeCompare(b.company.state);
  if (stateCmp !== 0) return stateCmp;

  return a.company.companyNumber.localeCompare(b.company.companyNumber);
}

function compareBySort(
  a: ScoredMatch,
  b: ScoredMatch,
  sort: NonNullable<SortState>
): number {
  const dir = sort.direction === 'asc' ? 1 : -1;
  let cmp = 0;

  switch (sort.field) {
    case 'name':
      cmp = a.record.normalizedName.localeCompare(b.record.normalizedName);
      break;
    case 'status':
      cmp = a.record.company.status.localeCompare(b.record.company.status);
      break;
    case 'state':
      cmp = a.record.company.state.localeCompare(b.record.company.state);
      break;
    case 'incorporated':
      cmp = a.record.company.incorporated.localeCompare(
        b.record.company.incorporated
      );
      break;
    case 'capital':
      cmp =
        a.record.company.paidUpCapitalInr - b.record.company.paidUpCapitalInr;
      break;
  }

  if (cmp !== 0) return cmp * dir;
  return compareRecords(a.record, b.record);
}

function matchesFilters(
  company: Company,
  stateSet: Set<string> | null,
  statusSet: Set<string> | null,
  minCapitalInr: number | null,
  maxCapitalInr: number | null
): boolean {
  if (stateSet && !stateSet.has(company.state)) return false;
  if (statusSet && !statusSet.has(company.status)) return false;
  if (minCapitalInr !== null && company.paidUpCapitalInr < minCapitalInr) {
    return false;
  }
  if (maxCapitalInr !== null && company.paidUpCapitalInr > maxCapitalInr) {
    return false;
  }
  return true;
}

function computeFacets(matches: ScoredMatch[]): FilterFacets {
  const states: Record<string, number> = {};
  const statuses: Record<string, number> = {};
  let minCapitalInr = Number.POSITIVE_INFINITY;
  let maxCapitalInr = 0;

  for (const match of matches) {
    const c = match.record.company;
    if (c.state) states[c.state] = (states[c.state] ?? 0) + 1;
    if (c.status) statuses[c.status] = (statuses[c.status] ?? 0) + 1;
    if (c.paidUpCapitalInr < minCapitalInr) minCapitalInr = c.paidUpCapitalInr;
    if (c.paidUpCapitalInr > maxCapitalInr) maxCapitalInr = c.paidUpCapitalInr;
  }

  return {
    states,
    statuses,
    minCapitalInr: Number.isFinite(minCapitalInr) ? minCapitalInr : 0,
    maxCapitalInr,
  };
}

function evaluateRecord(
  record: IndexedCompany,
  cinQuery: string,
  checkCinSubstring: boolean,
  normalizedQuery: string,
  queryTokens: string[]
): ScoredMatch | null {
  if (cinQuery.length >= 2) {
    if (record.normalizedCin === cinQuery) {
      return {
        record,
        matchKind: 'cin-exact',
        matchedOldName: false,
        isClosestMatch: false,
        tieBreak: 0,
      };
    }

    if (record.normalizedCin.startsWith(cinQuery)) {
      return {
        record,
        matchKind: 'cin-prefix',
        matchedOldName: false,
        isClosestMatch: false,
        tieBreak: 0,
      };
    }

    if (checkCinSubstring && record.normalizedCin.includes(cinQuery)) {
      return {
        record,
        matchKind: 'cin-prefix',
        matchedOldName: false,
        isClosestMatch: false,
        tieBreak: 1,
      };
    }
  }

  if (normalizedQuery) {
    if (record.normalizedName === normalizedQuery) {
      return {
        record,
        matchKind: 'name-exact',
        matchedOldName: false,
        isClosestMatch: false,
        tieBreak: 0,
      };
    }

    if (record.normalizedName.startsWith(normalizedQuery)) {
      return {
        record,
        matchKind: 'name-prefix',
        matchedOldName: false,
        isClosestMatch: false,
        tieBreak: 0,
      };
    }

    if (record.normalizedOldName) {
      if (record.normalizedOldName === normalizedQuery) {
        return {
          record,
          matchKind: 'old-name-exact',
          matchedOldName: true,
          isClosestMatch: false,
          tieBreak: 0,
        };
      }

      if (record.normalizedOldName.startsWith(normalizedQuery)) {
        return {
          record,
          matchKind: 'old-name-prefix',
          matchedOldName: true,
          isClosestMatch: false,
          tieBreak: 0,
        };
      }
    }
  }

  const nameTokenMatch = matchTokens(queryTokens, record.nameTokens);
  if (nameTokenMatch.matched && !nameTokenMatch.usedFuzzy) {
    return {
      record,
      matchKind: 'name-token',
      matchedOldName: false,
      isClosestMatch: false,
      tieBreak: 0,
    };
  }

  const oldTokenMatch = record.normalizedOldName
    ? matchTokens(queryTokens, record.oldNameTokens)
    : { matched: false, usedFuzzy: false, totalEdits: 0 };

  if (oldTokenMatch.matched && !oldTokenMatch.usedFuzzy) {
    return {
      record,
      matchKind: 'old-name-token',
      matchedOldName: true,
      isClosestMatch: false,
      tieBreak: 0,
    };
  }

  if (nameTokenMatch.matched) {
    return {
      record,
      matchKind: 'fuzzy-name',
      matchedOldName: false,
      isClosestMatch: true,
      tieBreak: nameTokenMatch.totalEdits,
    };
  }

  if (oldTokenMatch.matched) {
    return {
      record,
      matchKind: 'fuzzy-old-name',
      matchedOldName: true,
      isClosestMatch: true,
      tieBreak: oldTokenMatch.totalEdits,
    };
  }

  return null;
}

/**
 * Searches, filters, and optionally sorts the pre-indexed company list.
 * Caps active matching at 80 characters so very long pastes stay instant.
 */
export function searchCompanies(
  index: CompanySearchIndex,
  rawQuery: string,
  filters: SearchFilters,
  sort: SortState = null
): SearchResponse {
  const trimmed = rawQuery.trim();
  const queryCapped = trimmed.length > MAX_ACTIVE_QUERY_LENGTH;
  const effectiveQuery = queryCapped
    ? trimmed.slice(0, MAX_ACTIVE_QUERY_LENGTH).trim()
    : trimmed;

  const stateSet = filters.states.length > 0 ? new Set(filters.states) : null;
  const statusSet =
    filters.statuses.length > 0 ? new Set(filters.statuses) : null;

  let allMatches: ScoredMatch[];

  if (!effectiveQuery) {
    allMatches = index.records.map((record) => ({
      record,
      matchKind: 'browse',
      matchedOldName: false,
      isClosestMatch: false,
      tieBreak: 0,
    }));
  } else {
    const cinQuery = normalizeCin(effectiveQuery);
    const exactCinRecord = index.cinMap.get(cinQuery);

    if (exactCinRecord) {
      allMatches = [
        {
          record: exactCinRecord,
          matchKind: 'cin-exact',
          matchedOldName: false,
          isClosestMatch: false,
          tieBreak: 0,
        },
      ];
    } else {
      const normalizedQuery = normalizeCompanyText(effectiveQuery);
      const queryTokens = tokenize(normalizedQuery);
      const checkCinSubstring =
        cinQuery.length >= 4 &&
        HAS_DIGIT_RE.test(cinQuery) &&
        !effectiveQuery.includes(' ');

      allMatches = [];
      for (const record of index.records) {
        const match = evaluateRecord(
          record,
          cinQuery,
          checkCinSubstring,
          normalizedQuery,
          queryTokens
        );
        if (match) {
          allMatches.push(match);
        }
      }
    }
  }

  const facets = computeFacets(allMatches);

  if (sort) {
    allMatches.sort((a, b) => compareBySort(a, b, sort));
  } else if (effectiveQuery) {
    allMatches.sort((a, b) => {
      const rankDiff = MATCH_RANK[a.matchKind] - MATCH_RANK[b.matchKind];
      if (rankDiff !== 0) return rankDiff;
      if (a.tieBreak !== b.tieBreak) return a.tieBreak - b.tieBreak;
      return compareRecords(a.record, b.record);
    });
  }

  const results: SearchResultItem[] = [];
  for (const match of allMatches) {
    if (
      matchesFilters(
        match.record.company,
        stateSet,
        statusSet,
        filters.minCapitalInr,
        filters.maxCapitalInr
      )
    ) {
      results.push({
        company: match.record.company,
        matchKind: match.matchKind,
        matchedOldName: match.matchedOldName,
        isClosestMatch: match.isClosestMatch,
      });
    }
  }

  return {
    results,
    unfilteredMatchCount: allMatches.length,
    facets,
    queryCapped: Boolean(effectiveQuery) && queryCapped,
    effectiveQuery,
  };
}
