import { describe, expect, it } from 'vitest';
import { loadCompanies, parseCompaniesCsv } from '../utils/csvLoader';
import {
  buildSearchIndex,
  EMPTY_FILTERS,
  hasActiveFilters,
  MAX_ACTIVE_QUERY_LENGTH,
  normalizeCompanyText,
  searchCompanies,
} from '../utils/searchEngine';

const ALL_COMPANIES = loadCompanies();
const INDEX = buildSearchIndex(ALL_COMPANIES);

describe('CSV loader and dynamic filter derivation', () => {
  it('loads all 600 companies with trimmed values and numeric capital', () => {
    expect(ALL_COMPANIES).toHaveLength(600);
    expect(INDEX.cinMap.size).toBe(600);

    const quillon = INDEX.cinMap.get('U91543WB1991PTC100411')?.company;
    expect(quillon).toBeDefined();
    expect(quillon?.name).toBe('Quillon Agro India Private Limited');
    expect(quillon?.oldName).toBe('Everline Foods Pvt Ltd');
    expect(quillon?.paidUpCapitalInr).toBe(47400000);
  });

  it('derives sorted unique states and statuses dynamically from the CSV', () => {
    expect(INDEX.states).toEqual([
      'Delhi',
      'Gujarat',
      'Karnataka',
      'Kerala',
      'Maharashtra',
      'Rajasthan',
      'Tamil Nadu',
      'Telangana',
      'Uttar Pradesh',
      'West Bengal',
    ]);
    expect(INDEX.statuses).toEqual([
      'Active',
      'Amalgamated',
      'Strike Off',
      'Under Liquidation',
    ]);
  });

  it('coerces invalid capital values safely to 0', () => {
    const parsed = parseCompaniesCsv(
      'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr\n' +
        'U00000MH2020PTC000001,Test Co,,Maharashtra,2020-01-01,Active,not-a-number\n'
    );
    expect(parsed).toHaveLength(1);
    expect(parsed[0].paidUpCapitalInr).toBe(0);
  });
});

describe('searchEngine — normalization and matching', () => {
  it('normalizes Pvt Ltd and Private Limited bidirectionally while keeping India', () => {
    expect(normalizeCompanyText('Everline Foods Pvt Ltd')).toBe(
      'everline foods private limited'
    );
    expect(normalizeCompanyText('Everline Foods Pvt. Ltd.')).toBe(
      'everline foods private limited'
    );
    expect(normalizeCompanyText('Everline Foods Private Limited')).toBe(
      'everline foods private limited'
    );
    expect(normalizeCompanyText('Girnar Infra (India) Ltd')).toBe(
      'girnar infra india limited'
    );
  });

  it('matches exact current name and ranks exact hits first', () => {
    const res = searchCompanies(
      INDEX,
      'Chandika Textiles Private Limited',
      EMPTY_FILTERS
    );
    expect(res.results).toHaveLength(5);
    const exactHits = res.results.slice(0, 3);
    const tokenHits = res.results.slice(3);
    expect(exactHits.every((r) => r.matchKind === 'name-exact')).toBe(true);
    expect(exactHits.map((r) => r.company.companyNumber)).toEqual([
      'U48131KA2018PTC181652',
      'U63241UP2023PTC100000',
      'U64234WB1998PTC181515',
    ]);
    expect(tokenHits.every((r) => r.matchKind === 'name-token')).toBe(true);
    expect(tokenHits.map((r) => r.company.companyNumber)).toEqual([
      'U39395MH1999PTC101781',
      'U70567UP2022PTC176720',
    ]);
  });

  it('matches old_name identically for Pvt Ltd and Private Limited', () => {
    const shortRes = searchCompanies(
      INDEX,
      'Everline Foods Pvt Ltd',
      EMPTY_FILTERS
    );
    const longRes = searchCompanies(
      INDEX,
      'Everline Foods Private Limited',
      EMPTY_FILTERS
    );

    expect(shortRes.results).toHaveLength(1);
    expect(longRes.results).toHaveLength(1);
    expect(shortRes.results[0].company.companyNumber).toBe(
      'U91543WB1991PTC100411'
    );
    expect(longRes.results[0].company.companyNumber).toBe(
      'U91543WB1991PTC100411'
    );
    expect(shortRes.results[0].matchKind).toBe('old-name-exact');
    expect(shortRes.results[0].matchedOldName).toBe(true);
    expect(longRes.results[0].matchedOldName).toBe(true);
  });

  it('ranks current name hits above old_name hits on cross-field overlap', () => {
    const res = searchCompanies(
      INDEX,
      'Harbourly Electricals Pvt Ltd',
      EMPTY_FILTERS
    );
    expect(res.results.length).toBeGreaterThanOrEqual(2);
    expect(res.results[0].company.companyNumber).toBe('U78609RJ2019PTC145210');
    expect(res.results[0].matchKind).toBe('name-exact');
    expect(res.results[0].matchedOldName).toBe(false);

    const oldHit = res.results.find(
      (r) => r.company.companyNumber === 'U16488TG1997PTC100685'
    );
    expect(oldHit).toBeDefined();
    expect(oldHit?.matchKind).toBe('old-name-exact');
    expect(oldHit?.matchedOldName).toBe(true);
  });

  it('surfaces (India) and India variant collisions together', () => {
    const res = searchCompanies(
      INDEX,
      'Indrayani Packaging India Private Limited',
      EMPTY_FILTERS
    );
    const cins = res.results.map((r) => r.company.companyNumber);
    expect(cins).toContain('U89691DL2001PTC106302'); // (India)
    expect(cins).toContain('U80723TN2002PTC165623'); // India
  });

  it('tolerates typos and adjacent letter transpositions on words >= 4 chars', () => {
    const typo = searchCompanies(INDEX, 'Vasundhra Chemcials', EMPTY_FILTERS);
    expect(typo.results.length).toBeGreaterThanOrEqual(5);
    expect(typo.results[0].company.name).toBe(
      'Vasundhra Chemicals Private Limited'
    );
    expect(typo.results[0].isClosestMatch).toBe(true);
    expect(typo.results[0].matchKind).toBe('fuzzy-name');

    const transpose = searchCompanies(INDEX, 'Manthan Logisitcs', EMPTY_FILTERS);
    expect(
      transpose.results.some(
        (r) => r.company.name === 'Manthan Logistics Private Limited'
      )
    ).toBe(true);

    const brandTranspose = searchCompanies(
      INDEX,
      'Bluepaek Foods',
      EMPTY_FILTERS
    );
    expect(
      brandTranspose.results.some(
        (r) => r.company.name === 'Bluepeak Foods Private Limited'
      )
    ).toBe(true);
  });

  it('does not produce noisy fuzzy hits for short 1-3 character queries', () => {
    const res = searchCompanies(INDEX, 'zqx', EMPTY_FILTERS);
    expect(res.results).toHaveLength(0);
    expect(res.unfilteredMatchCount).toBe(0);
  });

  it('rejects unrelated multi-word queries with zero false positives', () => {
    const falsePositiveQueries = [
      'Vasundhra Airlines',
      'Manthan Banking',
      'Manthan Banking Private Limited',
      'Everline Motors',
      'Harbourly Hospitals',
    ];

    for (const q of falsePositiveQueries) {
      const res = searchCompanies(INDEX, q, EMPTY_FILTERS);
      expect(res.results, `expected 0 matches for "${q}"`).toHaveLength(0);
      expect(res.unfilteredMatchCount).toBe(0);
    }
  });

  it('ignores connector stopwords when substantive tokens match', () => {
    const res = searchCompanies(INDEX, 'Vasundhra of Chemicals', EMPTY_FILTERS);
    expect(res.results.length).toBeGreaterThanOrEqual(5);
    expect(res.results[0].company.name).toBe(
      'Vasundhra Chemicals Private Limited'
    );
  });

  it('returns all disambiguating metadata for same-state duplicate names', () => {
    const res = searchCompanies(INDEX, 'Manthan Logistics', {
      states: ['Telangana'],
      statuses: ['Active'],
      minCapitalInr: null,
      maxCapitalInr: null,
    });
    expect(res.unfilteredMatchCount).toBe(7);
    expect(res.facets.states.Telangana).toBe(2);
    expect(res.results).toHaveLength(2);

    const byCin = new Map(
      res.results.map((r) => [r.company.companyNumber, r.company])
    );
    expect(byCin.get('U16488TG1997PTC100685')?.oldName).toBe(
      'Harbourly Electricals Private Limited'
    );
    expect(byCin.get('U98736TG2000PTC157129')?.oldName).toBe(
      'Harbourly Trading Pvt Ltd'
    );
    expect(byCin.get('U16488TG1997PTC100685')?.incorporated).not.toBe(
      byCin.get('U98736TG2000PTC157129')?.incorporated
    );
    expect(byCin.get('U16488TG1997PTC100685')?.paidUpCapitalInr).not.toBe(
      byCin.get('U98736TG2000PTC157129')?.paidUpCapitalInr
    );
  });

  it('supports multi-select states/statuses and capital range filtering', () => {
    const multi = searchCompanies(INDEX, '', {
      states: ['Telangana', 'Kerala'],
      statuses: ['Active', 'Strike Off'],
      minCapitalInr: 10_000_000,
      maxCapitalInr: 30_000_000,
    });
    expect(hasActiveFilters({ ...EMPTY_FILTERS, states: ['Telangana'] })).toBe(true);
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(multi.unfilteredMatchCount).toBe(600);
    expect(multi.results.length).toBeGreaterThan(0);
    expect(
      multi.results.every(
        (r) =>
          (r.company.state === 'Telangana' || r.company.state === 'Kerala') &&
          (r.company.status === 'Active' || r.company.status === 'Strike Off') &&
          r.company.paidUpCapitalInr >= 10_000_000 &&
          r.company.paidUpCapitalInr <= 30_000_000
      )
    ).toBe(true);
  });

  it('sorts deterministically by capital and incorporation date', () => {
    const capDesc = searchCompanies(INDEX, 'Manthan Logistics', EMPTY_FILTERS, {
      field: 'capital',
      direction: 'desc',
    });
    const caps = capDesc.results.map((r) => r.company.paidUpCapitalInr);
    expect(caps).toEqual([...caps].sort((a, b) => b - a));

    const dateAsc = searchCompanies(INDEX, 'Manthan Logistics', EMPTY_FILTERS, {
      field: 'incorporated',
      direction: 'asc',
    });
    const dates = dateAsc.results.map((r) => r.company.incorporated);
    expect(dates).toEqual([...dates].sort((a, b) => a.localeCompare(b)));
  });

  it('supports exact CIN (ignoring spaces/hyphens/case) and partial CIN', () => {
    const exact = searchCompanies(
      INDEX,
      'u16488-tg 1997 ptc 100685',
      EMPTY_FILTERS
    );
    expect(exact.results).toHaveLength(1);
    expect(exact.results[0].matchKind).toBe('cin-exact');
    expect(exact.results[0].company.companyNumber).toBe('U16488TG1997PTC100685');

    const prefix = searchCompanies(INDEX, 'U16488TG', EMPTY_FILTERS);
    expect(prefix.results).toHaveLength(1);
    expect(prefix.results[0].matchKind).toBe('cin-prefix');

    const suffix = searchCompanies(INDEX, '100685', EMPTY_FILTERS);
    expect(suffix.results).toHaveLength(1);
    expect(suffix.results[0].company.companyNumber).toBe('U16488TG1997PTC100685');
  });

  it('tracks unfilteredMatchCount when filters exclude all hits', () => {
    const res = searchCompanies(INDEX, 'U16488TG1997PTC100685', {
      states: ['Maharashtra'],
      statuses: ['Strike Off'],
      minCapitalInr: null,
      maxCapitalInr: null,
    });
    expect(res.results).toHaveLength(0);
    expect(res.unfilteredMatchCount).toBe(1);
  });

  it('caps active matching at 80 characters for 300-char inputs', () => {
    const base = 'Vasundhra Chemicals Private Limited';
    const longQuery = `${base} ${'x'.repeat(270)}`;
    expect(longQuery.length).toBeGreaterThan(300);

    const res = searchCompanies(INDEX, longQuery, EMPTY_FILTERS);
    expect(res.queryCapped).toBe(true);
    expect(res.effectiveQuery.length).toBeLessThanOrEqual(
      MAX_ACTIVE_QUERY_LENGTH
    );
    expect(res.results).toHaveLength(0);

    const paddedMatch = searchCompanies(
      INDEX,
      `${' '.repeat(5)}${base}${' '.repeat(300)}`,
      EMPTY_FILTERS
    );
    expect(paddedMatch.queryCapped).toBe(false);
    expect(paddedMatch.results.length).toBeGreaterThanOrEqual(5);
  });
});
