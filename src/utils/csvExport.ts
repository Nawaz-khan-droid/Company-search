import type { Company } from '../types/company';

const CSV_HEADERS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

const UTF8_BOM = '\uFEFF';
const NEEDS_QUOTING_RE = /[",\r\n]/;

/** Escapes a cell per RFC-4180 (quotes fields with commas, quotes, or newlines). */
export function escapeCsvField(value: string | number): string {
  const text = String(value);
  if (!NEEDS_QUOTING_RE.test(text)) return text;
  return `"${text.replace(/"/g, '""')}"`;
}

/** Serializes companies into RFC-4180 CSV with UTF-8 BOM for clean Excel display. */
export function companiesToCsv(companies: Company[]): string {
  const lines: string[] = [CSV_HEADERS.join(',')];

  for (const company of companies) {
    const row = [
      escapeCsvField(company.companyNumber),
      escapeCsvField(company.name),
      escapeCsvField(company.oldName),
      escapeCsvField(company.state),
      escapeCsvField(company.incorporated),
      escapeCsvField(company.status),
      escapeCsvField(company.paidUpCapitalInr),
    ];
    lines.push(row.join(','));
  }

  return UTF8_BOM + lines.join('\r\n');
}

/** Triggers a browser CSV download with defensive error handling. */
export function downloadCompaniesCsv(
  companies: Company[],
  filename: string
): boolean {
  let objectUrl: string | null = null;
  try {
    const csvContent = companiesToCsv(companies);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    objectUrl = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    return true;
  } catch (error) {
    console.error('[FileSure] Failed to download CSV:', error);
    return false;
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}
