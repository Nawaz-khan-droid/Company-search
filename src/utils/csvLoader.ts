import Papa from 'papaparse';
import companiesCsvRaw from '../../companies.csv?raw';
import type { Company, RawCompanyRow } from '../types/company';

/**
 * Parses CSV text synchronously into trimmed, typed Company records.
 * Malformed capital values safely coerce to 0; rows missing both CIN and
 * name are skipped.
 */
export function parseCompaniesCsv(csvText: string): Company[] {
  try {
    const parsed = Papa.parse<RawCompanyRow>(csvText, {
      header: true,
      skipEmptyLines: true,
    });

    if (parsed.errors.length > 0) {
      console.error('[FileSure] CSV parse warnings:', parsed.errors);
    }

    const companies: Company[] = [];

    for (const row of parsed.data) {
      const companyNumber = (row.company_number ?? '').trim();
      const name = (row.name ?? '').trim();

      if (!companyNumber && !name) continue;

      const rawCapital = (row.paid_up_capital_inr ?? '').trim();
      const numericCapital = Number(rawCapital);
      const paidUpCapitalInr =
        Number.isFinite(numericCapital) && numericCapital >= 0
          ? numericCapital
          : 0;

      companies.push({
        companyNumber,
        name,
        oldName: (row.old_name ?? '').trim(),
        state: (row.state ?? '').trim(),
        incorporated: (row.incorporated ?? '').trim(),
        status: (row.status ?? '').trim(),
        paidUpCapitalInr,
      });
    }

    return companies;
  } catch (error) {
    console.error('[FileSure] Failed to parse companies CSV:', error);
    return [];
  }
}

/** Loads the bundled `companies.csv` source of truth once at startup. */
export function loadCompanies(): Company[] {
  return parseCompaniesCsv(companiesCsvRaw);
}
