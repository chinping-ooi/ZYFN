/** Prepare monthly checkpoints from supplied data only; never connects to a DB. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { standardize_monthly_dates } from './monthly_balance_dates.mjs';

const load = async (name) => JSON.parse(await readFile(`private/staging/${name}`, 'utf8'));
let monthly = await load('monthly_balance_candidates.json');
const earlier = (await load('excluded_rows.json')).filter((r) => [4, 5].includes(r.sub_account_id)
  && r.evidence.file === 'data.txt' && r.date < '2025-11-01')
  .sort((a, b) => a.date.localeCompare(b.date) || a.source_order - b.source_order);
const latest = new Map();
for (const row of earlier) latest.set(`${row.sub_account_id}:${row.date.slice(0, 7)}`, row);
for (const row of latest.values()) monthly.push({ sub_account_id: row.sub_account_id,
  month: `${row.date.slice(0, 7)}-01`, balance_date: row.date, balance: row.balance,
  status: 'provisional', basis: 'last original data.txt balance; month-end completeness not verified' });
monthly = standardize_monthly_dates(monthly);

const names = { 1: 'PBE Savings', 2: 'HLB Savings', 3: 'MBB Savings', 4: 'TNG eWallet', 5: 'TNG GO+' };
const money = (v) => {
  if (!/^-?\d+(?:\.\d{1,4})?$/.test(String(v))) throw Error('Invalid balance');
  const [whole, fraction = ''] = String(v).split('.');
  return `${whole}.${fraction.padEnd(4, '0')}`;
};
const keys = new Set();
for (const row of monthly) {
  const key = `${row.sub_account_id}:${row.month}`;
  if (keys.has(key)) throw Error('Duplicate monthly balance');
  keys.add(key);
  if (!names[row.sub_account_id]) throw Error('Unexpected account');
  if (!/^\d{4}-\d{2}-01$/.test(row.month) || row.month.slice(0, 7) !== row.balance_date.slice(0, 7)) throw Error('Invalid month/date');
  const end = new Date(Date.UTC(Number(row.month.slice(0, 4)), Number(row.month.slice(5, 7)), 0)).toISOString().slice(0, 10);
  if (row.balance_date > end || row.balance_date < row.month) throw Error('Invalid balance date');
  if (!['final', 'provisional'].includes(row.status)) throw Error('Invalid balance status');
  if (row.status === 'final' && (row.balance_date !== end || row.sub_account_id !== 3)) throw Error('Unverified final monthly balance');
  if (row.month === '2026-11-01' && row.status !== 'provisional') throw Error('November is incomplete');
  row.balance = money(row.balance);
}
monthly.sort((a, b) => a.sub_account_id - b.sub_account_id || a.month.localeCompare(b.month));
const values = monthly.map((r) => `(${r.sub_account_id},'${r.month}','${r.balance_date}',${r.balance},'${r.status}')`);
const sql = `-- Monthly balances only: ${monthly.length} supplied checkpoints.
-- Run after the approved table/account creation SQL. No transaction/transfer/FD inserts.
-- Safe after bank-specific imports: identical account/month records are skipped.
-- ${monthly.filter((r) => r.status === 'final').length} verified calendar-month closings; ${monthly.filter((r) => r.status === 'provisional').length} provisional observations.
-- Provisional is not proof of a complete month. November 2026 remains partial.
-- PBE/HLB Excel balances may be inaccurate; preserved for review, not certified.
-- Missing months and credit-card calendar-month balances are NOT invented.
-- balance_date is standardized calendar month-end, including February 28/29.
-- Existing old dates: run sql/zyfn_standardize_monthly_balance_dates.sql first.
begin;
create temporary table monthly_balance_seed (
  sub_account_id bigint not null, month date not null, balance_date date not null,
  balance numeric(20,4) not null, status text not null,
  primary key (sub_account_id,month)
) on commit drop;
insert into monthly_balance_seed values
${values.join(',\n')};
lock table public.zyfn_monthly_balances in share row exclusive mode;
do $$
declare conflict_account bigint; conflict_month date;
begin
  if exists (select 1 from monthly_balance_seed seed
    left join public.zyfn_sub_accounts sub on sub.id=seed.sub_account_id where sub.id is null)
  then raise exception 'Required sub-accounts are missing; run account seeds first'; end if;
  select seed.sub_account_id,seed.month into conflict_account,conflict_month
  from monthly_balance_seed seed join public.zyfn_monthly_balances saved using(sub_account_id,month)
  where (saved.balance_date,saved.balance,saved.status)
    is distinct from (seed.balance_date,seed.balance,seed.status)
  order by seed.sub_account_id,seed.month limit 1;
  if found then
    raise exception 'Monthly balance conflict: sub-account %, month %. Review existing and supplied values; nothing overwritten.',conflict_account,conflict_month;
  end if;
end;
$$;
insert into public.zyfn_monthly_balances(sub_account_id,month,balance_date,balance,status)
select sub_account_id,month,balance_date,balance,status from monthly_balance_seed
on conflict(sub_account_id,month) do nothing;
select sub_account_id,count(*) as supplied_months,
  count(*) filter(where status='final') as verified_months
from monthly_balance_seed group by sub_account_id order by sub_account_id;
commit;
`;
const review = [
  'MONTHLY BALANCE REVIEW / 月度余额核对',
  'Account | Month | Standard month-end date | Original observation date | Balance (RM) | Status | Source basis',
  ...monthly.map((r) => `${names[r.sub_account_id]} | ${r.month.slice(0, 7)} | ${r.balance_date} | ${r.observed_date} | ${r.balance} | ${r.status} | ${r.basis}`),
  '', 'KNOWN GAPS / 已知缺口',
  'PBE, HLB: Excel formula balances are provisional. Verify against original monthly statements before marking final.',
  'PBE May 2026: transaction details missing; the retained monthly summaries do not certify the closing balance.',
  'HLB before Sep 2026: supplied original records do not establish monthly balances.',
  'TNG includes Sep/Oct from the latest user-confirmed Downloads/data.txt; original balances are preserved.',
  'TNG GO+: use actual printed balances, never calculate missing debit counterparts.',
  'All credit cards: statement-cycle closing is not automatically a calendar-month closing. No verified calendar-month balances supplied in staging.',
  'November 2026: partial; all available checkpoints remain provisional.',
  'No live database writes or execution validation performed by this script.',
];
await mkdir('private/sql', { recursive: true });
await writeFile('private/sql/zyfn_insert_monthly_balances.sql', sql);
await writeFile('private/staging/monthly_balance_review.txt', review.join('\n') + '\n');
console.log(JSON.stringify({ total: monthly.length, final: monthly.filter((r) => r.status === 'final').length,
  provisional: monthly.filter((r) => r.status === 'provisional').length,
  accounts: Object.fromEntries(Object.entries(names).map(([id, name]) => [name, monthly.filter((r) => r.sub_account_id === Number(id)).length])) }));
