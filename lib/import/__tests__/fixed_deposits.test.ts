import { describe, expect, it } from 'vitest';
import { detect_fd_bank, parse_fd_statement, validate_fd_import } from '../fixed_deposits';

const cases = [
  { bank: 'HLB', text: 'Hong Leong FIXED DEPOSIT\nDate / Tarikh : 30/09/2026\n18360000001 26/09/2026 2,000.00 4 4.00 D 26/01/2027', principal: '2000.00', rate: '4.00' },
  { bank: 'MBB', text: 'Maybank ISLAMIC FIXED DEPOSIT-I\nTARIKH PENYATA/ : 31/12/25\n000000001E 03/11/2025 03/02/2026 RM1,000.00 3 Month(s) 3.40% RM1,008.57', principal: '1000.00', rate: '3.40' },
  { bank: 'PBE', text: 'Public Bank RM PB EFIXED DEPOSIT\nStatement Date 31 December 2025\n1 RM1,000.00 3M 03/11/2025 03/02/2026 1.95 RM1,000.00', principal: '1000.00', rate: '1.95' },
] as const;
describe('FD import', () => {
  for (const sample of cases) {
    it(sample.bank + ' reads the register and rejects duplicates', () => {
      const result = parse_fd_statement(sample.text, sample.bank);
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].principal).toBe(sample.principal);
      expect(result.rows[0].rate).toBe(sample.rate);
      expect(() => validate_fd_import({ ...result, rows: [...result.rows, result.rows[0]] })).toThrow();
      expect(() => parse_fd_statement(sample.text, sample.bank === 'HLB' ? 'PBE' : 'HLB')).toThrow();
      expect(() => validate_fd_import({ ...result, rows: [{ ...result.rows[0], start_date: '2025-02-30' }] })).toThrow();
    });
  }
});

describe('FD detection and incomplete extraction', () => {
  it('detects multi-line FD headings and rejects savings documents', () => {
    expect(detect_fd_bank('Hong Leong FIXED\nDEPOSIT ACCOUNT STATEMENT')).toBe('HLB');
    expect(detect_fd_bank('Maybank ISLAMIC FIXED DEPOSIT-I')).toBe('MBB');
    expect(detect_fd_bank('Public Bank Account Type RM PB EFIXED DEPOSIT')).toBe('PBE');
    expect(detect_fd_bank('Hong Leong SAVINGS ACCOUNT STATEMENT')).toBeNull();
    expect(detect_fd_bank('Maybank Savings FD transfer')).toBeNull();
  });
  it('stops when one register row is damaged instead of silently importing a subset', () => {
    expect(() => parse_fd_statement(cases[1].text + '\n000000002E 04/11/2025 04/02/2026 RM?,000.00', 'MBB')).toThrow('completely');
  });
  it('checks printed principal totals', () => {
    expect(() => parse_fd_statement(cases[1].text + '\nTotal Placement Amount : RM2,000.00', 'MBB')).toThrow('total');
    expect(parse_fd_statement(cases[1].text + '\nTotal Placement Amount : RM1,000.00', 'MBB').rows).toHaveLength(1);
  });
  it('rejects malformed commas rather than changing the amount', () => {
    expect(() => parse_fd_statement(cases[1].text.replace('1,000.00', '1,00.00'), 'MBB')).toThrow('formatting');
  });
});
