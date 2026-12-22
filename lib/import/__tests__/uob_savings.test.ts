import { expect, it } from 'vitest';
import { parse_uob_savings, uob_savings_is_likely_statement } from '../parsers/uob_savings';
const source='United Overseas Bank\nPeriod: 05 Nov 2024 to 30 Nov 2024\nAccount Transaction Details\n05 Nov 05 Nov BALANCE B/F 0.00\n05 Nov 05 Nov DuitNow/Instant Trf 100.00 100.00\nFunding detail\nTotal 100.00 100.00';
it('reads deposits and retains continuation text',()=>{
 expect(uob_savings_is_likely_statement(source)).toBe(true);
 const rows=parse_uob_savings(source);
 expect(rows).toHaveLength(1);expect(rows[0].direction).toBe('in');expect(rows[0].in_sen).toBe(10000);expect(rows[0].detail).toBe('Funding detail');
});
it('reads withdrawals without changing supplied amounts',()=>{
 const rows=parse_uob_savings(source.replace('Total 100.00 100.00','06 Nov 06 Nov Payment 20.00 80.00\nTotal'));
 expect(rows[1].direction).toBe('out');expect(rows[1].amount_major).toBe('20.00');
});
it('stops on incomplete rows and balance conflicts',()=>{
 expect(()=>parse_uob_savings(source.replace('100.00 100.00','100.00 90.00'))).toThrow('reconcile');
 expect(()=>parse_uob_savings(source.replace('100.00 100.00','Unreadable'))).toThrow('incomplete');
});

it('rejects malformed comma placement',()=>{
 expect(()=>parse_uob_savings(source.replace('100.00 100.00','1,00.00 100.00'))).toThrow('formatting');
});
it('supports overdrawn balances',()=>{
 const rows=parse_uob_savings(source.replace('Total 100.00 100.00','06 Nov 06 Nov Withdrawal 120.00 -20.00\nTotal'));
 expect(rows[1].balance_sen).toBe(-2000);expect(rows[1].direction).toBe('out');
});
it('rejects multiple account statements and broken carry-forwards',()=>{
 expect(()=>parse_uob_savings(source+'\nONE Account 111-111-111-1\nONE Account 222-222-222-2')).toThrow('Multiple');
 expect(()=>parse_uob_savings(source.replace('Total 100.00 100.00','Account Transaction Details\n06 Nov 06 Nov BALANCE B/F 50.00'))).toThrow('carry-forward');
});
it('keeps same-day order and handles December to January',()=>{
 const text=source.replace('05 Nov 2024 to 30 Nov 2024','05 Dec 2024 to 31 Jan 2025').replaceAll('05 Nov','05 Dec').replace('Total 100.00 100.00','05 Dec 05 Dec Payment 10.00 90.00\n01 Jan 01 Jan Payment 20.00 70.00\nTotal');
 const rows=parse_uob_savings(text);expect(rows[1].out_sen).toBe(1000);expect(rows[2].txn_at).toBe('2025-01-01T00:00:00Z');
});
