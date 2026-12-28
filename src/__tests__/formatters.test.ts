import { describe, expect, it } from 'vitest';
import {
  formatIncorporatedDate,
  formatIndianCapital,
} from '../utils/formatters';

describe('formatters', () => {
  it('formats YYYY-MM-DD dates safely without timezone day shifts', () => {
    expect(formatIncorporatedDate('1991-10-04')).toBe('04 Oct 1991');
    expect(formatIncorporatedDate('1985-01-05')).toBe('05 Jan 1985');
    expect(formatIncorporatedDate('2024-12-17')).toBe('17 Dec 2024');
    expect(formatIncorporatedDate('')).toBe('—');
    expect(formatIncorporatedDate('invalid-date')).toBe('invalid-date');
  });

  it('formats INR paid-up capital in Crores and Lakhs', () => {
    expect(formatIndianCapital(47400000)).toBe('₹4.74 Cr');
    expect(formatIndianCapital(10000000)).toBe('₹1.00 Cr');
    expect(formatIndianCapital(200000)).toBe('₹2.00 L');
    expect(formatIndianCapital(4900000)).toBe('₹49.00 L');
    expect(formatIndianCapital(50000)).toBe('₹50,000');
    expect(formatIndianCapital(0)).toBe('₹0');
    expect(formatIndianCapital(Number.NaN)).toBe('₹0');
  });
});
