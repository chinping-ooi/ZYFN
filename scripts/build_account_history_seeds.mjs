/** Build independent data-only imports. No DB connection or transfer matching. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { standardize_monthly_dates } from './monthly_balance_dates.mjs';

const load = async (name) => JSON.parse(await readFile(resolve('private/staging', name), 'utf8'));
const rows = await load('transactions_reviewed.json');
let monthly = await load('monthly_balance_candidates.json');
const held = await load('held_rows.json');
// Earlier original TNG rows were staged and source-checked, but excluded only by date.
const earlierTng = (await load('excluded_rows.json'))
  .filter((r) => [4, 5].includes(r.sub_account_id) && r.evidence.file === 'data.txt' && r.date < '2025-11-01')
  .sort((a, b) => a.date.localeCompare(b.date) || a.source_order - b.source_order);
const counters = new Map();
for (const r of earlierTng) {
  const day = `${r.sub_account_id}:${r.date}`;
  r.sort_no = (counters.get(day) ?? 0) + 1;
  counters.set(day, r.sort_no);
  r.import_key = `history:${day}:${r.sort_no}`;
  const types = { Reload: 'transfer', 'DuitNow QR': 'purchase', 'GO+ Daily Earnings': 'interest',
    'Transfer to Wallet': 'transfer', Payment: 'purchase', 'GO+ Cash Out': 'transfer',
    'GO+ Cash In': 'transfer', 'Receive from Wallet': 'transfer', 'Card Charge': 'transfer' };
  r.type = types[r.parser_type];
  if (!r.type) throw new Error('Unknown original TNG type');
  if (r.parser_type === 'Receive from Wallet' && r.direction !== 'in') throw new Error('Wallet receipt must be incoming');
  const name = r.source_name || 'TNG merchant';
  r.detail = r.type === 'interest' ? 'GO+ daily interest'
    : r.type === 'purchase' ? `Payment to ${name}`
    : /Quick Reload/.test(r.description) ? 'From TNG GO+'
    : r.parser_type === 'GO+ Cash In' ? 'From TNG eWallet'
    : r.parser_type === 'GO+ Cash Out' ? 'To TNG eWallet'
    : r.parser_type === 'Card Charge' ? 'From linked card'
    : `${r.direction === 'in' ? 'From' : 'To'} ${name}`;
}
rows.push(...earlierTng);
// Supplied last-observed balances are checkpoints, not verified calendar-month closings.
const checkpoints = new Map();
for (const r of earlierTng) checkpoints.set(`${r.sub_account_id}:${r.date.slice(0, 7)}`, r);
for (const r of checkpoints.values()) monthly.push({ sub_account_id: r.sub_account_id,
  month: `${r.date.slice(0, 7)}-01`, balance_date: r.date, balance: r.balance, status: 'provisional' });
monthly = standardize_monthly_dates(monthly);
const quote = (v) => v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`;
const money = (v) => {
  if (v === null) return 'null';
  if (!/^-?\d+(?:\.\d{1,4})?$/.test(String(v))) throw new Error('Invalid money');
  return String(v);
};
const groups = { tng: [4, 5], hlb: [2], mbb: [3, 8, 9], pbe: [1, 6, 7] };
const columns = 'sub_account_id,date,posted_date,time,sort_no,type,description,detail,direction,amount,balance,bank_ref,import_key';
const compare = columns.split(',').filter((c) => !['sub_account_id', 'import_key'].includes(c));
const out = resolve('private/sql');
await mkdir(out, { recursive: true });
const counts = {};
for (const [bank, ids] of Object.entries(groups)) {
  const selected = rows.filter((r) => ids.includes(r.sub_account_id))
    .map((r) => ({ ...r, description: bank === 'pbe' && r.raw_detail
      ? `${r.description} | ${r.raw_detail}` : r.description }))
    .sort((a, b) => a.sub_account_id - b.sub_account_id || a.date.localeCompare(b.date) || a.sort_no - b.sort_no);
  const balances = monthly.filter((m) => ids.includes(m.sub_account_id));
  const keys = new Set();
  for (const r of selected) {
    if (keys.has(r.import_key)) throw new Error('Duplicate import key');
    keys.add(r.import_key);
    if (!(Number(r.amount) > 0)) throw new Error('Invalid transaction amount');
  }
  const values = selected.map((r) => `(${r.sub_account_id},${quote(r.date)},${quote(r.posted_date)},${quote(r.time)},${r.sort_no},${quote(r.type)},${quote(r.description)},${quote(r.detail)},${quote(r.direction)},${money(r.amount)},${money(r.balance)},${quote(r.bank_ref)},${quote(r.import_key)})`);
  const balanceValues = balances.map((m) => `(${m.sub_account_id},${quote(m.month)},${quote(m.balance_date)},${money(m.balance)},${quote(m.status)})`);
  const sql = `-- ${bank.toUpperCase()}: data only; ${selected.length} transactions, ${balances.length} monthly balances.
-- Requires sql/zyfn_create_tables_and_seed.sql. Known old Visa last4 values are corrected below.
-- No transfer records, matching, FD links or FD register inserts. No FD seed prerequisite.
-- Scope: ${bank === 'tng' ? 'All supplied TNG history from Apr 22, 2025 through partial Nov 2026' : 'Nov 2025 through partial Nov 2026'}, supplied records only.
-- Source balances are preserved, including provisional Excel formula balances.
-- balance_date is calendar month-end; provisional status does not certify month completeness.
-- For existing old balance dates, run sql/zyfn_standardize_monthly_balance_dates.sql first.
-- PBE includes 6-11 continuation detail on uniquely matched rows; May aggregates remain pending breakdown.
-- TNG uses the latest user-confirmed original text, including Sep/Oct 2026. Inferred counterparts are excluded.
${bank === 'tng' ? '-- Existing database: use zyfn_update_tng_from_latest_source.sql instead of this full import.' : ''}
-- Identical import keys are skipped; differing saved data aborts without overwriting.
-- Do not also run the combined history SQL: PBE descriptions have been enriched here.
begin;
select set_config('zyfn.actor','${bank}-history-import',true);
select set_config('zyfn.reason','Supplied historical data only; transfer matching deferred',true);
create temporary table account_history_txns (
  sub_account_id bigint,date date,posted_date date,time timestamptz,sort_no bigint,
  type text,description text,detail text,direction text,amount numeric(20,4),
  balance numeric(20,4),bank_ref text,import_key text primary key
) on commit drop;
insert into account_history_txns (${columns}) values
${values.join(',\n')};
create temporary table account_history_balances (
  sub_account_id bigint,month date,balance_date date,balance numeric(20,4),status text
) on commit drop;
${balanceValues.length ? `insert into account_history_balances values\n${balanceValues.join(',\n')};` : '-- No monthly balances supplied for this group.'}
lock table public.zyfn_transactions,public.zyfn_monthly_balances in share row exclusive mode;
do $$
begin
  if exists (
    select 1 from (values (1,1,'savings'),(2,2,'savings'),(3,3,'savings'),
      (4,4,'wallet'),(5,4,'go_plus'),(6,6,'card'),(7,7,'card'),(8,8,'card'),(9,9,'card')) e(id,account_id,code)
    left join public.zyfn_sub_accounts s on s.id=e.id
    where e.id in (${ids.join(',')}) and (s.account_id,s.code) is distinct from (e.account_id,e.code)
  ) then raise exception 'Account seed mapping missing or different'; end if;
  ${ids.includes(6) || ids.includes(8) ? `-- Apply only the exact old-to-screenshot correction already approved by the user.
  update public.zyfn_credit_cards set last4='${ids.includes(6) ? '4104' : '1697'}'
    where account_id=${ids.includes(6) ? 6 : 8} and last4='${ids.includes(6) ? '1416' : '1617'}';
  if exists (
    select 1 from (values (6,'4104'),(8,'1697')) e(id,last4)
    left join public.zyfn_credit_cards c on c.account_id=e.id
    where e.id in (${ids.join(',')}) and c.last4 is distinct from e.last4
  ) then raise exception '${bank.toUpperCase()} Visa card seed is missing or last4 is unexpected; expected ${ids.includes(6) ? 'account 6 / 4104' : 'account 8 / 1697'} (only known legacy last4 is corrected automatically)'; end if;` : ''}
  if exists (
    select 1 from account_history_txns seed join public.zyfn_transactions saved
      using (sub_account_id,import_key)
    where (${compare.map((c) => `saved.${c}`).join(',')})
      is distinct from (${compare.map((c) => `seed.${c}`).join(',')})
  ) then raise exception 'Existing transaction differs; review before importing'; end if;
  if exists (
    select 1 from account_history_balances seed join public.zyfn_monthly_balances saved
      using (sub_account_id,month)
    where (saved.balance_date,saved.balance,saved.status)
      is distinct from (seed.balance_date,seed.balance,seed.status)
  ) then raise exception 'Existing monthly balance differs; review before importing'; end if;
end;
$$;
insert into public.zyfn_transactions (${columns})
select ${columns} from account_history_txns
on conflict (sub_account_id,import_key) do nothing;
insert into public.zyfn_monthly_balances (sub_account_id,month,balance_date,balance,status)
select sub_account_id,month,balance_date,balance,status from account_history_balances
on conflict (sub_account_id,month) do nothing;
select sub_account_id,count(*) as supplied_transactions from account_history_txns
group by sub_account_id order by sub_account_id;
commit;
`;
  await writeFile(resolve(out, `zyfn_insert_${bank}_history.sql`), sql, 'utf8');
  counts[bank] = { transactions: selected.length, monthly_balances: balances.length,
    enriched_descriptions: selected.filter((r) => bank === 'pbe' && r.raw_detail).length };
}
const ambiguous = held.filter((r) => r.kind === 'ambiguous_pbe_supplement_overlap');
await writeFile(resolve('private/staging/pbe_supplement_review.txt'), [
  'PBE 6-11: 187 matched overlaps already represented once in main-sheet transactions.',
  '186 rows have nonempty continuation detail, now included in description in the PBE-only SQL.',
  'May 2026 has no detailed breakdown. Three monthly aggregates retained.',
  'Two July 4 RM2000 rows have indistinguishable main-sheet candidates. Both financial rows are retained once; these reference assignments remain unresolved:',
  ...ambiguous.map((x) => `${x.row.date} | ${x.row.direction} | RM ${x.row.amount} | ${x.row.description} | ${x.row.raw_detail} | main rows ${x.candidates.map((r) => r.row).join(', ')}`),
  'Supplement row 180 has a corrupt amount; corresponding primary-sheet transaction remains included.',
].join('\n') + '\n');
console.log(JSON.stringify(counts));
