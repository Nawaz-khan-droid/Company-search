export interface RawCompanyRow {
  company_number?: string;
  name?: string;
  old_name?: string;
  state?: string;
  incorporated?: string;
  status?: string;
  paid_up_capital_inr?: string;
}

export interface Company {
  companyNumber: string;
  name: string;
  oldName: string;
  state: string;
  incorporated: string;
  status: string;
  paidUpCapitalInr: number;
}

export type MatchKind =
  | 'browse'
  | 'cin-exact'
  | 'cin-prefix'
  | 'name-exact'
  | 'name-prefix'
  | 'old-name-exact'
  | 'old-name-prefix'
  | 'name-token'
  | 'old-name-token'
  | 'fuzzy-name'
  | 'fuzzy-old-name';

export interface IndexedCompany {
  company: Company;
  normalizedCin: string;
  normalizedName: string;
  normalizedOldName: string;
  nameTokens: string[];
  oldNameTokens: string[];
}

export interface CompanySearchIndex {
  records: IndexedCompany[];
  cinMap: Map<string, IndexedCompany>;
  states: string[];
  statuses: string[];
}

export type SortField =
  | 'name'
  | 'status'
  | 'state'
  | 'incorporated'
  | 'capital';

export type SortDirection = 'asc' | 'desc';

export type SortState = {
  field: SortField;
  direction: SortDirection;
} | null;

export interface SearchFilters {
  /** Empty array means all states are included. */
  states: string[];
  /** Empty array means all statuses are included. */
  statuses: string[];
  minCapitalInr: number | null;
  maxCapitalInr: number | null;
}

export interface FilterFacets {
  states: Record<string, number>;
  statuses: Record<string, number>;
  minCapitalInr: number;
  maxCapitalInr: number;
}

export interface SearchResultItem {
  company: Company;
  matchKind: MatchKind;
  matchedOldName: boolean;
  isClosestMatch: boolean;
}

export interface SearchResponse {
  results: SearchResultItem[];
  unfilteredMatchCount: number;
  facets: FilterFacets;
  queryCapped: boolean;
  effectiveQuery: string;
}

export interface SampleChip {
  label: string;
  query: string;
}
