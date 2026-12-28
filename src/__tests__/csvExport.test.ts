import { describe, expect, it } from 'vitest';
import type { Company } from '../types/company';
import { companiesToCsv, escapeCsvField } from '../utils/csvExport';

describe('csvExport (RFC-4180)', () => {
  it('escapes commas, double quotes, and newlines properly', () => {
    expect(escapeCsvField('Plain Name')).toBe('Plain Name');
    expect(escapeCsvField('Acme, India Pvt Ltd')).toBe('"Acme, India Pvt Ltd"');
    expect(escapeCsvField('Acme "Global" Ltd')).toBe('"Acme ""Global"" Ltd"');
    expect(escapeCsvField('Line 1\nLine 2')).toBe('"Line 1\nLine 2"');
    expect(escapeCsvField('Line 1\r\nLine 2')).toBe('"Line 1\r\nLine 2"');
  });

  it('prepends UTF-8 BOM and serializes CRLF rows with exact headers', () => {
    const sample: Company[] = [
      {
        companyNumber: 'U91543WB1991PTC100411',
        name: 'Quillon Agro, "India" Private Limited',
        oldName: 'Everline Foods\nPvt Ltd',
        state: 'West Bengal',
        incorporated: '1991-10-04',
        status: 'Active',
        paidUpCapitalInr: 47400000,
      },
    ];

    const csv = companiesToCsv(sample);
    expect(csv.startsWith('\uFEFF')).toBe(true);

    const withoutBom = csv.slice(1);
    expect(withoutBom).toBe(
      [
        'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr',
        'U91543WB1991PTC100411,"Quillon Agro, ""India"" Private Limited","Everline Foods\nPvt Ltd",West Bengal,1991-10-04,Active,47400000',
      ].join('\r\n')
    );
  });
});
