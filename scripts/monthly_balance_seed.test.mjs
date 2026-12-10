import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { month_end, standardize_monthly_dates } from './monthly_balance_dates.mjs';

test('month-end handles 30/31 days, February and leap years without changing money or status', () => {
  for (const [month, end] of [['2026-01-01','2026-01-31'], ['2026-04-01','2026-04-30'],
    ['2026-02-01','2026-02-28'], ['2024-02-01','2024-02-29'], ['2100-02-01','2100-02-28'],
    ['2000-02-01','2000-02-29']]) assert.equal(month_end(month), end);
  const input = { month: '2026-11-01', balance_date: '2026-11-15', balance: '12.3456', status: 'provisional' };
  const [output] = standardize_monthly_dates([input]);
  assert.deepEqual(output, { ...input, balance_date: '2026-11-30', observed_date: '2026-11-15' });
  assert.equal(input.balance_date, '2026-11-15');
  assert.deepEqual(standardize_monthly_dates([output]), [output]);
});

test('standalone monthly import exactly matches all bank imports, without inventing missing balances', async () => {
  const sql = await readFile('private/sql/zyfn_insert_monthly_balances.sql', 'utf8');
  const parse = (text) => [...text.matchAll(/\((\d+),'(\d{4}-\d{2}-01)','(\d{4}-\d{2}-\d{2})',(-?\d+(?:\.\d+)?),'(final|provisional)'\)/g)]
    .map((m) => `${m[1]}|${m[2]}|${m[3]}|${Number(m[4]).toFixed(4)}|${m[5]}`);
  const expected = [];
  for (const bank of ['tng', 'hlb', 'mbb', 'pbe']) expected.push(...parse(await readFile(`private/sql/zyfn_insert_${bank}_history.sql`, 'utf8')));
  const actual = parse(sql);
  for (const row of actual) {
    const [, month, date] = row.split('|');
    assert.equal(date, month_end(month));
  }
  assert.equal(actual.length, 68);
  assert.equal(new Set(actual.map((r) => r.split('|').slice(0, 2).join('|'))).size, 68);
  assert.deepEqual(actual.toSorted(), expected.toSorted());
  assert.equal(actual.filter((r) => r.endsWith('|final')).length, 12);
  assert(actual.filter((r) => r.includes('|2026-11-01|')).every((r) => r.endsWith('|provisional')));
  assert.equal(actual.filter((r) => /^[45]\|2026-(09|10)-01\|/.test(r)).length, 4);
  assert(!actual.some((r) => /^[6789]\|/.test(r)));
  assert(!/insert into public\.zyfn_(transactions|transfers|fixed_deposits)\b|\bdelete from\b|\btruncate\b|\bupdate public\b/i.test(sql));
  assert(sql.includes('on conflict(sub_account_id,month) do nothing'));
  assert(sql.includes('is distinct from (seed.balance_date,seed.balance,seed.status)'));
});
