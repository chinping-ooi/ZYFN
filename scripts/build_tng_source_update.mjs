/** Prepare a guarded incremental import from latest original text, never writes to DB. */
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const load = async (name) => JSON.parse(await readFile(`private/staging/${name}`, 'utf8'));
const snapshot = await load('dashboard_database_audit.json');
const existing = snapshot.zyfn_transactions.filter((r) => [4, 5].includes(r.sub_account_id));
const source = [...await load('transactions_reviewed.json'), ...await load('excluded_rows.json')]
  .filter((r) => [4, 5].includes(r.sub_account_id) && r.evidence.file === 'data.txt')
  .sort((a, b) => a.date.localeCompare(b.date) || a.source_order - b.source_order);
const amount = (v) => Number(v).toFixed(4);
const fp = (r) => [r.sub_account_id, r.date, r.direction, amount(r.amount), amount(r.balance)].join('|');
const buckets = new Map();
for (const r of source) { const key = fp(r), bucket = buckets.get(key) ?? []; bucket.push(r); buckets.set(key, bucket); }
const corrections = [];
for (const r of existing) {
  if (buckets.get(fp(r))?.shift()) continue;
  const reversed = buckets.get(fp({ ...r, direction: r.direction === 'in' ? 'out' : 'in' }));
  if (reversed?.length !== 1) throw Error('An existing TNG transaction is not represented unambiguously in the original source; review required');
  const original = reversed.shift();
  corrections.push({ id: r.id, sub_account_id: r.sub_account_id, date: r.date,
    amount: r.amount, balance: r.balance, old_direction: r.direction,
    direction: original.direction, type: r.type, original_type: original.parser_type, source_record: original.evidence.record });
}
const additions = [...buckets.values()].flat().sort((a, b) => a.date.localeCompare(b.date) || a.source_order - b.source_order);
const counters = new Map(), occurrences = new Map();
for (const r of existing) {
  const day = `${r.sub_account_id}:${r.date}`;
  counters.set(day, Math.max(counters.get(day) ?? 0, Number(r.sort_no)));
}
const types = { Reload: 'transfer', 'DuitNow QR': 'purchase', 'GO+ Daily Earnings': 'interest',
  'Transfer to Wallet': 'transfer', Payment: 'purchase', 'GO+ Cash Out': 'transfer',
  'GO+ Cash In': 'transfer', 'Receive from Wallet': 'transfer', 'Card Charge': 'transfer',
  Refund: 'refund', 'RFID Payment': 'transport', DUITNOW_TRANS: 'transfer', DUITNOW_RECEIVEFROM: 'transfer', CARD_TXN_REV: 'refund' };
for (const r of additions) {
  r.type = r.type ?? types[r.parser_type];
  if (!r.type) throw Error('Unclassified original TNG type');
  const digest = createHash('sha256').update(JSON.stringify([fp(r), r.source_refs ?? []])).digest('hex');
  const n = (occurrences.get(digest) ?? 0) + 1; occurrences.set(digest, n);
  r.import_key = `tng-source:${digest}:${n}`;
  const day = `${r.sub_account_id}:${r.date}`;
  r.sort_no = (counters.get(day) ?? 0) + 1; counters.set(day, r.sort_no);
}
const monthly = (await load('monthly_balance_candidates.json')).filter((r) => [4, 5].includes(r.sub_account_id))
  .filter((r) => {
    const old = snapshot.zyfn_monthly_balances.find((s) => s.sub_account_id === r.sub_account_id && s.month === r.month);
    return !old || amount(old.balance) !== amount(r.balance) || old.balance_date !== r.balance_date || old.status !== r.status;
  });
const q = (v) => v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`;
const cols = 'sub_account_id,date,posted_date,time,sort_no,type,description,detail,direction,amount,balance,bank_ref,import_key';
const values = additions.map((r) => `(${r.sub_account_id},${q(r.date)},${q(r.posted_date)},${q(r.time)},${r.sort_no},${q(r.type)},${q(r.description)},${q(r.detail || (r.type === 'interest' ? 'GO+ daily interest' : 'TNG transfer'))},${q(r.direction)},${amount(r.amount)},${amount(r.balance)},null,${q(r.import_key)})`);
const monthlyValues = monthly.map((r) => {
  const old = snapshot.zyfn_monthly_balances.find((s) => s.sub_account_id === r.sub_account_id && s.month === r.month);
  return `(${r.sub_account_id},${q(r.month)},${q(r.balance_date)},${amount(r.balance)},${q(r.status)},${old ? amount(old.balance) : 'null'},${q(old?.balance_date)},${q(old?.status)})`;
});
const sql = `-- Incremental TNG update from the user-confirmed Downloads/data.txt.
-- ${existing.length-corrections.length} existing transactions matched exactly; ${corrections.length} source-type direction corrections.
-- ${additions.length} genuinely additional source occurrences. No inferred GO+ debits, transfers or FD links.
-- ${monthly.length} new/updated monthly checkpoints; values remain provisional.
-- Run this for the existing database instead of rerunning the full TNG history import.
-- Existing amounts and printed balances stay untouched. Conflicts abort the entire transaction.
begin;
select set_config('zyfn.actor','tng-original-source-update',true);
select set_config('zyfn.reason','Add missing transactions from latest user-confirmed original text',true);
create temporary table tng_source_txns (
  sub_account_id bigint,date date,posted_date date,time timestamptz,sort_no bigint,type text,
  description text,detail text,direction text,amount numeric(20,4),balance numeric(20,4),bank_ref text,import_key text primary key
) on commit drop;
insert into tng_source_txns values
${values.join(',\n')};
create temporary table tng_source_balances (
  sub_account_id bigint,month date,balance_date date,balance numeric(20,4),status text,
  old_balance numeric(20,4),old_date date,old_status text
) on commit drop;
insert into tng_source_balances values
${monthlyValues.join(',\n')};
create temporary table tng_source_corrections(id bigint,sub_account_id bigint,date date,amount numeric(20,4),
  balance numeric(20,4),old_direction text,direction text,type text) on commit drop;
${corrections.length ? `insert into tng_source_corrections values\n${corrections.map((r) => `(${r.id},${r.sub_account_id},${q(r.date)},${amount(r.amount)},${amount(r.balance)},${q(r.old_direction)},${q(r.direction)},${q(r.type)})`).join(',\n')};` : ''}
lock table public.zyfn_transactions,public.zyfn_monthly_balances in share row exclusive mode;
do $$
begin
  if exists(select 1 from tng_source_corrections seed left join public.zyfn_transactions saved on saved.id=seed.id
    where saved.id is null or (saved.sub_account_id,saved.date,saved.amount,saved.balance,saved.type)
      is distinct from (seed.sub_account_id,seed.date,seed.amount,seed.balance,seed.type)
      or saved.direction not in (seed.old_direction,seed.direction))
  then raise exception 'Direction correction target changed; review before applying'; end if;
  if exists(select 1 from tng_source_txns seed join public.zyfn_transactions saved using(sub_account_id,import_key)
    where (saved.date,saved.direction,saved.amount,saved.balance,saved.type,saved.description,saved.detail,saved.sort_no)
    is distinct from (seed.date,seed.direction,seed.amount,seed.balance,seed.type,seed.description,seed.detail,seed.sort_no))
  then raise exception 'Existing source-update transaction differs; review before importing'; end if;
  if exists(select 1 from tng_source_txns seed join public.zyfn_transactions saved
    on saved.sub_account_id=seed.sub_account_id and saved.date=seed.date and saved.direction=seed.direction
    and saved.amount=seed.amount and saved.balance=seed.balance and saved.import_key is distinct from seed.import_key
    where not exists(select 1 from tng_source_txns same_batch where same_batch.import_key=saved.import_key))
  then raise exception 'A new source occurrence already exists through another import; review to avoid duplicates'; end if;
  if exists(select 1 from tng_source_balances seed join public.zyfn_monthly_balances saved using(sub_account_id,month)
    where (saved.balance,saved.balance_date,saved.status) is distinct from (seed.balance,seed.balance_date,seed.status)
      and (saved.balance,saved.balance_date,saved.status) is distinct from (seed.old_balance,seed.old_date,seed.old_status))
  then raise exception 'Monthly balance changed since the read-only audit; review before importing'; end if;
end;
$$;
update public.zyfn_transactions saved set direction=seed.direction
from tng_source_corrections seed where saved.id=seed.id and saved.direction=seed.old_direction;
insert into public.zyfn_transactions(${cols}) select ${cols} from tng_source_txns
on conflict(sub_account_id,import_key) do nothing;
update public.zyfn_monthly_balances saved
set balance=seed.balance,balance_date=seed.balance_date,status=seed.status
from tng_source_balances seed where saved.sub_account_id=seed.sub_account_id and saved.month=seed.month
and (saved.balance,saved.balance_date,saved.status) is distinct from (seed.balance,seed.balance_date,seed.status);
insert into public.zyfn_monthly_balances(sub_account_id,month,balance_date,balance,status)
select sub_account_id,month,balance_date,balance,status from tng_source_balances
on conflict(sub_account_id,month) do nothing;
select sub_account_id,count(*) as supplied_additions from tng_source_txns group by sub_account_id;
commit;
`;
if (!additions.length || !monthly.length) throw Error('No incremental update required; do not generate an empty VALUES list');
await writeFile('private/sql/zyfn_update_tng_from_latest_source.sql', sql);
await writeFile('private/staging/tng_source_update_review.txt', [
  'TNG ORIGINAL SOURCE UPDATE / 最新原文补入核对',
  `Unchanged existing occurrences: ${existing.length-corrections.length}; direction corrections: ${corrections.length}; additional: ${additions.length}; total: ${source.length}`,
  ...corrections.map((r) => `DIRECTION CORRECTION | ${r.date} | account ${r.sub_account_id} | ${r.amount} | ${r.old_direction} -> ${r.direction} | original ${r.original_type} | source record ${r.source_record}`),
  'Date | Account | Direction | Amount (RM) | Printed balance | Description | Detail',
  ...additions.map((r) => `${r.date} | ${r.sub_account_id === 4 ? 'eWallet' : 'GO+'} | ${r.direction} | ${r.amount} | ${r.balance} | ${r.description} | ${r.detail}`),
  '', 'MONTHLY CHECKPOINTS: calendar month-end date, original observation retained in general monthly review',
  ...monthly.map((r) => `${r.month} | account ${r.sub_account_id} | ${r.balance} | ${r.status} | original ${r.observed_date}`),
].join('\n'));
await writeFile('private/staging/tng_source_update.json', JSON.stringify({ additions, monthly, corrections, preserved: existing.length-corrections.length, total: source.length }, null, 2));
console.log(JSON.stringify({ preserved: existing.length-corrections.length, corrections: corrections.length, additional: additions.length, total: source.length,
  byMonth: additions.reduce((m, r) => (m[r.date.slice(0, 7)] = (m[r.date.slice(0, 7)] ?? 0) + 1, m), {}), monthly: monthly.length }));
