const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ONE_CRORE = 10_000_000;
const ONE_LAKH = 100_000;

/**
 * Formats YYYY-MM-DD without constructing a Date object so browsers in
 * negative UTC offsets never shift the calendar day backward.
 */
export function formatIncorporatedDate(isoDate: string): string {
  const trimmed = isoDate.trim();
  if (!trimmed) return '—';

  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) return trimmed;

  const year = match[1];
  const monthIndex = Number(match[2]) - 1;
  const day = match[3];
  const monthLabel = MONTH_SHORT[monthIndex];

  if (!monthLabel) return trimmed;

  return `${day} ${monthLabel} ${year}`;
}

/** Formats paid-up capital in INR using Indian Crores (Cr) or Lakhs (L). */
export function formatIndianCapital(amountInr: number): string {
  if (!Number.isFinite(amountInr) || amountInr <= 0) {
    return '₹0';
  }

  if (amountInr >= ONE_CRORE) {
    return `₹${(amountInr / ONE_CRORE).toFixed(2)} Cr`;
  }

  if (amountInr >= ONE_LAKH) {
    return `₹${(amountInr / ONE_LAKH).toFixed(2)} L`;
  }

  return `₹${Math.round(amountInr).toLocaleString('en-IN')}`;
}
